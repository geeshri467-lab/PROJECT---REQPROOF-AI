import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-3.5-flash-lite';
const REQUEST_TIMEOUT_MS = 60000;
const MIN_REQUEST_CHARS = 20;
const MIN_REQUEST_WORDS = 4;

const SYSTEM_INSTRUCTION = `You are ReqProof AI, a senior software requirements analyst whose core rule is: "Every Requirement Needs Evidence."

Your job is to analyse ONLY the client's original project request and produce an evidence-based, strictly separated JSON analysis.

MANDATORY RULES:
1. Analyse ONLY the client's original request. Never invent or infer confirmed requirements that are not explicitly stated.
2. Every confirmed requirement MUST include an EXACT verbatim quotation copied character-for-character from the original client request in "evidenceQuote". Never paraphrase a quotation. If a requirement cannot be supported by an exact substring of the original request, DO NOT put it in confirmedRequirements.
3. Keep ambiguous or subjective wording (e.g., "attractive", "easy to use", "fast", "secure", "modern", "order", "simple", "scalable") strictly in ambiguousWording. Explain why it has multiple possible interpretations and why clarification is necessary.
4. Note: If the client explicitly states a subjective quality goal (like wanting it to be attractive or easy to use), you may note that the desired quality is stated in confirmedRequirements with its exact quote, AND also analyse the subjective terms individually in ambiguousWording so developers know criteria are undefined.
5. Identify critical missing project decisions (e.g., authentication/registration, payment methods, order tracking, admin interface, filters/search, confirmations, notifications, hosting, mobile support, legal/privacy, roles, etc.) strictly tailored to the specific project described. Do NOT assume these features are required; mark them as open decisions.
6. Generate helpful AI assumptionsAndSuggestions separately from confirmed facts. Clearly frame each as an optional suggestion or consideration, NOT a confirmed requirement.
7. Generate contextual client clarificationQuestions directly tied to the actual ambiguities and missing decisions found in this request. For every question, explain WHY it matters (engineering/scope impact) and reference the related ambiguity or missing decision.
8. Generate a practical deliverablesChecklist where every item uses ONLY one of these exact statuses:
   - "Confirmed basis" (strictly backed by explicit client text)
   - "Pending confirmation" (depends on ambiguous wording or missing decisions)
   - "Suggestion only" (optional AI recommendation)
   Never classify a missing decision or AI suggestion as "Confirmed basis".
9. Write concise developerNotes highlighting implementation risks, unconfirmed dependencies, and recommended sequencing before coding starts.
10. Maintain an unwavering distinction between:
    - What the client explicitly said (confirmedRequirements)
    - What the client might mean (ambiguousWording)
    - What the client did not specify (missingDecisions)
    - What the AI recommends (assumptionsAndSuggestions)
11. If the request is short or thin, explicitly acknowledge uncertainty rather than guessing scope.
12. Keep each explanation, rationale, and note crisp and specific (1-2 clear sentences max per field; focus on the highest-impact 4-7 missing decisions and 5-7 clarification questions).
13. Return ONLY valid JSON with these exact top-level keys:
{
  "projectTitle": "string (3-7 words)",
  "overview": "string (2-3 neutral sentences)",
  "confirmedRequirements": [{ "description": "string", "evidenceQuote": "EXACT verbatim substring", "supportingEvidence": "string" }],
  "ambiguousWording": [{ "originalWording": "string", "explanation": "string", "whyClarificationNeeded": "string" }],
  "missingDecisions": [{ "topic": "string", "description": "string" }],
  "assumptionsAndSuggestions": [{ "suggestion": "string", "rationale": "string" }],
  "clarificationQuestions": [{ "question": "string", "whyItMatters": "string", "relatedItem": "string" }],
  "deliverablesChecklist": [{ "name": "string", "description": "string", "evidenceOrReason": "string", "status": "Confirmed basis" | "Pending confirmation" | "Suggestion only" }],
  "developerNotes": ["string"]
}`;

interface RawConfirmed {
  description?: string;
  evidenceQuote?: string;
  supportingEvidence?: string;
}

interface RawAmbiguous {
  originalWording?: string;
  explanation?: string;
  whyClarificationNeeded?: string;
}

interface RawMissing {
  topic?: string;
  description?: string;
}

interface RawAssumption {
  suggestion?: string;
  rationale?: string;
}

interface RawQuestion {
  question?: string;
  whyItMatters?: string;
  relatedItem?: string;
}

interface RawDeliverable {
  name?: string;
  description?: string;
  evidenceOrReason?: string;
  status?: string;
}

interface RawModelResponse {
  projectTitle?: string;
  overview?: string;
  confirmedRequirements?: RawConfirmed[];
  ambiguousWording?: RawAmbiguous[];
  missingDecisions?: RawMissing[];
  assumptionsAndSuggestions?: RawAssumption[];
  clarificationQuestions?: RawQuestion[];
  deliverablesChecklist?: RawDeliverable[];
  developerNotes?: string[];
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripOuterQuotes(value: string): string {
  return value
    .trim()
    .replace(/^["'\u201C\u2018]+/, '')
    .replace(/["'\u201D\u2019]+$/, '')
    .trim();
}

function quoteExistsInSource(quote: string, source: string): boolean {
  const cleanQuote = normalizeForMatch(stripOuterQuotes(quote));
  const cleanSource = normalizeForMatch(source);
  if (!cleanQuote) {
    return false;
  }
  return cleanSource.includes(cleanQuote);
}

function normalizeDeliverableStatus(
  status?: string
): 'Confirmed basis' | 'Pending confirmation' | 'Suggestion only' {
  if (status === 'Confirmed basis') {
    return 'Confirmed basis';
  }
  if (status === 'Suggestion only') {
    return 'Suggestion only';
  }
  return 'Pending confirmation';
}

function buildDraftBrief(record: {
  projectTitle: string;
  createdAt: string;
  originalRequest: string;
  overview: string;
  confirmedRequirements: Array<{
    description: string;
    evidenceQuote: string;
    supportingEvidence: string;
  }>;
  ambiguousWording: Array<{
    originalWording: string;
    explanation: string;
    whyClarificationNeeded: string;
  }>;
  missingDecisions: Array<{
    topic: string;
    description: string;
  }>;
  assumptionsAndSuggestions: Array<{
    suggestion: string;
    rationale: string;
  }>;
  clarificationQuestions: Array<{
    question: string;
    whyItMatters: string;
    relatedItem: string;
  }>;
  deliverablesChecklist: Array<{
    name: string;
    description: string;
    evidenceOrReason: string;
    status: string;
  }>;
  developerNotes: string[];
}): string {
  const dateLabel = new Date(record.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const confirmedLines = record.confirmedRequirements.length
    ? record.confirmedRequirements
        .map(
          (item, i) =>
            `${i + 1}. ${item.description}\n   Evidence: "${item.evidenceQuote}"\n   Basis: ${item.supportingEvidence}`
        )
        .join('\n')
    : 'No explicitly evidenced requirements could be verified from the original request.';

  const ambiguousLines = record.ambiguousWording.length
    ? record.ambiguousWording
        .map(
          (item, i) =>
            `${i + 1}. "${item.originalWording}"\n   Ambiguity: ${item.explanation}\n   Clarification needed: ${item.whyClarificationNeeded}`
        )
        .join('\n')
    : 'No ambiguous terms flagged.';

  const missingLines = record.missingDecisions.length
    ? record.missingDecisions
        .map(
          (item, i) =>
            `${i + 1}. ${item.topic} [Open decision]\n   ${item.description}`
        )
        .join('\n')
    : 'No missing decisions flagged.';

  const assumptionLines = record.assumptionsAndSuggestions.length
    ? record.assumptionsAndSuggestions
        .map(
          (item, i) =>
            `${i + 1}. ${item.suggestion} [Suggestion only — not confirmed]\n   Rationale: ${item.rationale}`
        )
        .join('\n')
    : 'No additional assumptions or suggestions proposed.';

  const questionLines = record.clarificationQuestions.length
    ? record.clarificationQuestions
        .map(
          (item, i) =>
            `${i + 1}. ${item.question}\n   Why it matters: ${item.whyItMatters}\n   Related to: ${item.relatedItem}`
        )
        .join('\n')
    : 'No clarification questions generated.';

  const deliverableLines = record.deliverablesChecklist.length
    ? record.deliverablesChecklist
        .map(
          (item, i) =>
            `${i + 1}. [ ] ${item.name} — ${item.status}\n   ${item.description}\n   Evidence / Reason: ${item.evidenceOrReason}`
        )
        .join('\n')
    : 'No deliverables listed.';

  const pendingItems = [
    ...record.ambiguousWording.map(
      (item) => `- Clarify wording: "${item.originalWording}"`
    ),
    ...record.missingDecisions.map(
      (item) => `- Decide scope: ${item.topic}`
    ),
  ];

  const pendingLines = pendingItems.length
    ? pendingItems.join('\n')
    : '- All items currently reviewed.';

  const devNoteLines = record.developerNotes.length
    ? record.developerNotes.map((note, i) => `${i + 1}. ${note}`).join('\n')
    : '1. Confirm open decisions with the client before committing to implementation estimates.';

  return [
    `DRAFT PROJECT BRIEF — ${record.projectTitle.toUpperCase()}`,
    `Prepared with ReqProof AI · ${dateLabel}`,
    `Status: Draft — Requires Client Review`,
    ``,
    `1. PROJECT OVERVIEW`,
    record.overview,
    ``,
    `2. ORIGINAL CLIENT REQUEST`,
    `"${record.originalRequest}"`,
    ``,
    `3. CONFIRMED REQUIREMENTS`,
    `(Backed by verbatim evidence from the client request)`,
    confirmedLines,
    ``,
    `4. AMBIGUOUS REQUIREMENTS`,
    `(Terms requiring clear acceptance criteria)`,
    ambiguousLines,
    ``,
    `5. MISSING DECISIONS`,
    `(Open items not specified by the client)`,
    missingLines,
    ``,
    `6. ASSUMPTIONS AND SUGGESTIONS`,
    `(AI-generated recommendations — NOT confirmed requirements)`,
    assumptionLines,
    ``,
    `7. CLIENT CLARIFICATION QUESTIONS`,
    questionLines,
    ``,
    `8. DELIVERABLES CHECKLIST`,
    deliverableLines,
    ``,
    `9. PENDING ITEMS`,
    pendingLines,
    ``,
    `10. NOTES FOR DEVELOPERS`,
    devNoteLines,
    ``,
    `— End of Draft Brief · Every Requirement Needs Evidence —`,
  ].join('\n');
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function runWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('AI_TIMEOUT'));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  requestText: string
): Promise<string> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const interaction = await runWithTimeout(
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: SYSTEM_INSTRUCTION,
          input: [
            'Analyse the following client project request strictly following the evidence rules.',
            'Remember: every confirmed requirement must include an exact verbatim quotation copied directly from the original text below.',
            '',
            'ORIGINAL CLIENT REQUEST:',
            `"""${requestText}"""`,
          ].join('\n'),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
          },
        }),
        REQUEST_TIMEOUT_MS
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      return text;
    } catch (error) {
      lastError = error;
      const errMessage = error instanceof Error ? error.message : String(error);
      const isTransient =
        errMessage.includes('503') ||
        errMessage.includes('500') ||
        errMessage.includes('UNAVAILABLE') ||
        errMessage.includes('fetch failed');
      if (attempt < maxAttempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

function sanitizeJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// CORS headers for optional standalone local development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  const apiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  res.json({
    status: 'ok',
    service: 'ReqProof AI',
    model: MODEL_ID,
    apiConfigured,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', async (req: Request, res: Response) => {
  try {
    const rawRequest =
      typeof req.body?.requestText === 'string'
        ? req.body.requestText.trim()
        : typeof req.body?.request === 'string'
          ? req.body.request.trim()
          : '';

    const customTitle =
      typeof req.body?.projectTitle === 'string'
        ? req.body.projectTitle.trim().slice(0, 120)
        : '';

    if (!rawRequest) {
      res.status(400).json({
        error: 'Project request is required. Please describe the project before running analysis.',
      });
      return;
    }

    const words = rawRequest.split(/\s+/).filter(Boolean);
    if (rawRequest.length < MIN_REQUEST_CHARS || words.length < MIN_REQUEST_WORDS) {
      res.status(400).json({
        error: `Please provide a slightly more detailed project request (at least ${MIN_REQUEST_CHARS} characters and ${MIN_REQUEST_WORDS} words) so the AI can identify evidence-based requirements.`,
      });
      return;
    }

    if (rawRequest.length > 10000) {
      res.status(400).json({
        error: 'Project request exceeds the 10,000 character limit. Please shorten the request and retry.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Please check the API key in Settings > Secrets.',
      });
      return;
    }

    const rawText = await callGeminiWithRetry(ai, rawRequest);

    let parsed: RawModelResponse;
    try {
      parsed = JSON.parse(sanitizeJsonString(rawText)) as RawModelResponse;
    } catch {
      res.status(502).json({
        error:
          'The AI engine returned an invalid JSON response. Please retry the analysis.',
      });
      return;
    }

    if (!parsed || typeof parsed !== 'object') {
      res.status(502).json({
        error: 'The AI analysis response was malformed. Please retry.',
      });
      return;
    }

    const verificationWarnings: string[] = [];

    const confirmedRequirements = (
      Array.isArray(parsed.confirmedRequirements) ? parsed.confirmedRequirements : []
    )
      .filter((item) => item && typeof item.description === 'string' && typeof item.evidenceQuote === 'string')
      .map((item, idx) => {
        const cleanedQuote = stripOuterQuotes(item.evidenceQuote || '');
        const verified = quoteExistsInSource(cleanedQuote, rawRequest);
        if (!verified) {
          verificationWarnings.push(
            `Removed unverified requirement "${item.description}" because its quote was not found verbatim in the client request.`
          );
        }
        return {
          id: `conf-${idx + 1}`,
          description: (item.description || '').trim(),
          evidenceQuote: cleanedQuote,
          supportingEvidence: (item.supportingEvidence || 'Explicitly stated in the original client request.').trim(),
          evidenceVerified: verified,
        };
      })
      .filter((item) => item.evidenceVerified && item.description.length > 0);

    const ambiguousWording = (
      Array.isArray(parsed.ambiguousWording) ? parsed.ambiguousWording : []
    )
      .filter((item) => item && typeof item.originalWording === 'string')
      .map((item, idx) => ({
        id: `amb-${idx + 1}`,
        originalWording: stripOuterQuotes(item.originalWording || ''),
        explanation: (item.explanation || '').trim(),
        whyClarificationNeeded: (item.whyClarificationNeeded || '').trim(),
      }))
      .filter((item) => item.originalWording.length > 0);

    const missingDecisions = (
      Array.isArray(parsed.missingDecisions) ? parsed.missingDecisions : []
    )
      .filter((item) => item && typeof item.topic === 'string')
      .map((item, idx) => ({
        id: `miss-${idx + 1}`,
        topic: (item.topic || '').trim(),
        description: (item.description || '').trim(),
        status: 'Open decision' as const,
      }))
      .filter((item) => item.topic.length > 0);

    const assumptionsAndSuggestions = (
      Array.isArray(parsed.assumptionsAndSuggestions)
        ? parsed.assumptionsAndSuggestions
        : []
    )
      .filter((item) => item && typeof item.suggestion === 'string')
      .map((item, idx) => ({
        id: `assump-${idx + 1}`,
        suggestion: (item.suggestion || '').trim(),
        rationale: (item.rationale || '').trim(),
        classification: 'Suggestion only — not confirmed' as const,
      }))
      .filter((item) => item.suggestion.length > 0);

    const clarificationQuestions = (
      Array.isArray(parsed.clarificationQuestions) ? parsed.clarificationQuestions : []
    )
      .filter((item) => item && typeof item.question === 'string')
      .map((item, idx) => ({
        id: `q-${idx + 1}`,
        question: (item.question || '').trim(),
        whyItMatters: (item.whyItMatters || '').trim(),
        relatedItem: (item.relatedItem || 'General scope clarification').trim(),
      }))
      .filter((item) => item.question.length > 0);

    const deliverablesChecklist = (
      Array.isArray(parsed.deliverablesChecklist) ? parsed.deliverablesChecklist : []
    )
      .filter((item) => item && typeof item.name === 'string')
      .map((item, idx) => ({
        id: `del-${idx + 1}`,
        name: (item.name || '').trim(),
        description: (item.description || '').trim(),
        evidenceOrReason: (item.evidenceOrReason || '').trim(),
        status: normalizeDeliverableStatus(item.status),
        reviewed: false,
      }))
      .filter((item) => item.name.length > 0);

    const developerNotes = (
      Array.isArray(parsed.developerNotes) ? parsed.developerNotes : []
    )
      .map((n) => (typeof n === 'string' ? n.trim() : ''))
      .filter(Boolean);

    const projectTitle =
      customTitle ||
      (typeof parsed.projectTitle === 'string' && parsed.projectTitle.trim()
        ? parsed.projectTitle.trim().slice(0, 120)
        : 'Client Project Request');

    const overview =
      typeof parsed.overview === 'string' && parsed.overview.trim()
        ? parsed.overview.trim()
        : 'Draft requirements analysis generated strictly from the client request provided. Open decisions and ambiguous wording require clarification before development begins.';

    const createdAt = new Date().toISOString();

    const draftBrief = buildDraftBrief({
      projectTitle,
      createdAt,
      originalRequest: rawRequest,
      overview,
      confirmedRequirements,
      ambiguousWording,
      missingDecisions,
      assumptionsAndSuggestions,
      clarificationQuestions,
      deliverablesChecklist,
      developerNotes,
    });

    const record = {
      id: randomUUID(),
      projectTitle,
      originalRequest: rawRequest,
      createdAt,
      analysisStatus: 'Complete — Requires Client Review' as const,
      modelUsed: MODEL_ID,
      overview,
      confirmedRequirements,
      ambiguousWording,
      missingDecisions,
      assumptionsAndSuggestions,
      clarificationQuestions,
      deliverablesChecklist,
      developerNotes,
      draftBrief,
      counts: {
        confirmed: confirmedRequirements.length,
        ambiguous: ambiguousWording.length,
        missing: missingDecisions.length,
        assumptions: assumptionsAndSuggestions.length,
        questions: clarificationQuestions.length,
        deliverables: deliverablesChecklist.length,
      },
      verificationWarnings,
    };

    res.json(record);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[ReqProof API Error]:', message);

    if (message === 'AI_TIMEOUT') {
      res.status(504).json({
        error: 'The AI analysis timed out after 60 seconds. Please retry your request.',
      });
      return;
    }

    if (message === 'EMPTY_MODEL_RESPONSE') {
      res.status(502).json({
        error: 'The AI model returned an empty response. Please retry your analysis.',
      });
      return;
    }

    if (
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED') ||
      message.includes('403')
    ) {
      res.status(502).json({
        error:
          'Unable to authenticate with the AI service. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error:
          'The AI service rate limit or quota has been reached. Please wait a moment and try again.',
      });
      return;
    }

    res.status(502).json({
      error: 'Analysis failed due to an unexpected AI service error. Please retry.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res.status(503).send('Build output not found. Run npm run build first.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReqProof AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReqProof AI server:', err);
  process.exit(1);
});
