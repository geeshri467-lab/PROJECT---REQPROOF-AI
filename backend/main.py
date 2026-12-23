"""Standalone FastAPI backend for ReqProof AI (mirroring server.ts API contract).

Run locally:
  uvicorn backend.main:app --reload --port 8000
"""

from datetime import datetime, timezone
import json
import os
import re
import uuid
from typing import List, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

load_dotenv()

MODEL_ID = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
MIN_REQUEST_CHARS = 20
MIN_REQUEST_WORDS = 4

SYSTEM_INSTRUCTION = """You are ReqProof AI, a senior software requirements analyst whose core rule is: "Every Requirement Needs Evidence."

Analyse ONLY the client's original project request and produce structured JSON with strictly separated categories:
1. confirmedRequirements: ONLY explicitly stated facts, each with an exact verbatim quotation in evidenceQuote copied directly from the original request.
2. ambiguousWording: Subjective or multi-interpretation words/phrases, why they are ambiguous, and why clarification matters.
3. missingDecisions: Important unspecified project decisions framed as open items (never assumed).
4. assumptionsAndSuggestions: Optional AI suggestions clearly labeled as suggestions only, never confirmed requirements.
5. clarificationQuestions: Contextual questions tied directly to real ambiguities or missing decisions, explaining why each matters.
6. deliverablesChecklist: Items with status strictly in ["Confirmed basis", "Pending confirmation", "Suggestion only"].
7. developerNotes: Practical risks, dependencies, and discovery steps before build begins.

Return valid JSON only."""


class AnalyzeRequest(BaseModel):
    requestText: str = Field(..., min_length=1, max_length=10000)
    projectTitle: Optional[str] = Field(default=None, max_length=120)


class ConfirmedRequirement(BaseModel):
    id: str
    description: str
    evidenceQuote: str
    supportingEvidence: str
    evidenceVerified: bool = True


class AmbiguousWording(BaseModel):
    id: str
    originalWording: str
    explanation: str
    whyClarificationNeeded: str


class MissingDecision(BaseModel):
    id: str
    topic: str
    description: str
    status: Literal["Open decision"] = "Open decision"


class AssumptionSuggestion(BaseModel):
    id: str
    suggestion: str
    rationale: str
    classification: Literal["Suggestion only — not confirmed"] = (
        "Suggestion only — not confirmed"
    )


class ClarificationQuestion(BaseModel):
    id: str
    question: str
    whyItMatters: str
    relatedItem: str


class DeliverableItem(BaseModel):
    id: str
    name: str
    description: str
    evidenceOrReason: str
    status: Literal["Confirmed basis", "Pending confirmation", "Suggestion only"]
    reviewed: bool = False


class AnalysisSummaryCounts(BaseModel):
    confirmed: int
    ambiguous: int
    missing: int
    assumptions: int
    questions: int
    deliverables: int


class AnalysisRecord(BaseModel):
    id: str
    projectTitle: str
    originalRequest: str
    createdAt: str
    analysisStatus: Literal["Complete — Requires Client Review"] = (
        "Complete — Requires Client Review"
    )
    modelUsed: str
    overview: str
    confirmedRequirements: List[ConfirmedRequirement]
    ambiguousWording: List[AmbiguousWording]
    missingDecisions: List[MissingDecision]
    assumptionsAndSuggestions: List[AssumptionSuggestion]
    clarificationQuestions: List[ClarificationQuestion]
    deliverablesChecklist: List[DeliverableItem]
    developerNotes: List[str]
    draftBrief: str
    counts: AnalysisSummaryCounts
    verificationWarnings: List[str]


app = FastAPI(title="ReqProof AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _normalize(value: str) -> str:
    value = value.lower().replace("\u2018", "'").replace("\u2019", "'")
    value = value.replace("\u201c", '"').replace("\u201d", '"')
    return re.sub(r"\s+", " ", value).strip()


def _strip_quotes(value: str) -> str:
    return value.strip().strip("\"'“”‘’").strip()


def _quote_exists(quote: str, source: str) -> bool:
    clean = _normalize(_strip_quotes(quote))
    return bool(clean) and clean in _normalize(source)


def _build_draft_brief(record: dict) -> str:
    confirmed_lines = "\n".join(
        f'{i + 1}. {c.description}\n   Evidence: "{c.evidenceQuote}"\n   Basis: {c.supportingEvidence}'
        for i, c in enumerate(record["confirmedRequirements"])
    ) or "No explicitly evidenced requirements could be verified."

    ambiguous_lines = "\n".join(
        f'{i + 1}. "{a.originalWording}"\n   Ambiguity: {a.explanation}\n   Clarification needed: {a.whyClarificationNeeded}'
        for i, a in enumerate(record["ambiguousWording"])
    ) or "No ambiguous terms flagged."

    missing_lines = "\n".join(
        f"{i + 1}. {m.topic} [Open decision]\n   {m.description}"
        for i, m in enumerate(record["missingDecisions"])
    ) or "No missing decisions flagged."

    assumption_lines = "\n".join(
        f"{i + 1}. {s.suggestion} [Suggestion only — not confirmed]\n   Rationale: {s.rationale}"
        for i, s in enumerate(record["assumptionsAndSuggestions"])
    ) or "No suggestions proposed."

    question_lines = "\n".join(
        f"{i + 1}. {q.question}\n   Why it matters: {q.whyItMatters}\n   Related to: {q.relatedItem}"
        for i, q in enumerate(record["clarificationQuestions"])
    ) or "No clarification questions generated."

    deliverable_lines = "\n".join(
        f"{i + 1}. [ ] {d.name} — {d.status}\n   {d.description}\n   Evidence / Reason: {d.evidenceOrReason}"
        for i, d in enumerate(record["deliverablesChecklist"])
    ) or "No deliverables listed."

    pending = [
        f'- Clarify wording: "{a.originalWording}"'
        for a in record["ambiguousWording"]
    ] + [f"- Decide scope: {m.topic}" for m in record["missingDecisions"]]
    pending_lines = "\n".join(pending) or "- All items reviewed."

    dev_notes = "\n".join(
        f"{i + 1}. {n}" for i, n in enumerate(record["developerNotes"])
    ) or "1. Resolve open decisions with the client before estimating."

    return (
        f"DRAFT PROJECT BRIEF — {record['projectTitle'].upper()}\n"
        f"Prepared with ReqProof AI\n"
        f"Status: Draft — Requires Client Review\n\n"
        f"1. PROJECT OVERVIEW\n{record['overview']}\n\n"
        f"2. ORIGINAL CLIENT REQUEST\n\"{record['originalRequest']}\"\n\n"
        f"3. CONFIRMED REQUIREMENTS\n{confirmed_lines}\n\n"
        f"4. AMBIGUOUS REQUIREMENTS\n{ambiguous_lines}\n\n"
        f"5. MISSING DECISIONS\n{missing_lines}\n\n"
        f"6. ASSUMPTIONS AND SUGGESTIONS\n{assumption_lines}\n\n"
        f"7. CLIENT CLARIFICATION QUESTIONS\n{question_lines}\n\n"
        f"8. DELIVERABLES CHECKLIST\n{deliverable_lines}\n\n"
        f"9. PENDING ITEMS\n{pending_lines}\n\n"
        f"10. NOTES FOR DEVELOPERS\n{dev_notes}\n\n"
        f"— End of Draft Brief · Every Requirement Needs Evidence —"
    )


@app.get("/api/health")
def health():
    api_key = os.getenv("GEMINI_API_KEY", "")
    return {
        "status": "ok",
        "service": "ReqProof AI",
        "model": MODEL_ID,
        "apiConfigured": bool(api_key and api_key != "MY_GEMINI_API_KEY"),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/analyze", response_model=AnalysisRecord)
def analyze(payload: AnalyzeRequest):
    request_text = payload.requestText.strip()
    if not request_text:
        raise HTTPException(status_code=400, detail="Project request is required.")

    if len(request_text) < MIN_REQUEST_CHARS or len(request_text.split()) < MIN_REQUEST_WORDS:
        raise HTTPException(
            status_code=400,
            detail=f"Please provide at least {MIN_REQUEST_CHARS} characters and {MIN_REQUEST_WORDS} words.",
        )

    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured in the backend environment.",
        )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=MODEL_ID,
            contents=f'ORIGINAL CLIENT REQUEST:\n"""{request_text}"""',
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
            ),
        )
        raw_text = (response.text or "").strip()
        if raw_text.startswith("```"):
            raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text, flags=re.IGNORECASE)
            raw_text = re.sub(r"\s*```$", "", raw_text).strip()
        parsed = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail="The AI engine returned invalid JSON. Please retry.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"AI analysis request failed: {exc}",
        ) from exc

    warnings: List[str] = []
    confirmed: List[ConfirmedRequirement] = []
    for idx, item in enumerate(parsed.get("confirmedRequirements", [])):
        quote = _strip_quotes(item.get("evidenceQuote", ""))
        desc = (item.get("description") or "").strip()
        if not desc or not _quote_exists(quote, request_text):
            warnings.append(
                f'Removed unverified requirement "{desc}" (quote not found verbatim).'
            )
            continue
        confirmed.append(
            ConfirmedRequirement(
                id=f"conf-{idx + 1}",
                description=desc,
                evidenceQuote=quote,
                supportingEvidence=(
                    item.get("supportingEvidence") or "Explicitly stated by client."
                ).strip(),
                evidenceVerified=True,
            )
        )

    ambiguous = [
        AmbiguousWording(
            id=f"amb-{i + 1}",
            originalWording=_strip_quotes(x.get("originalWording", "")),
            explanation=(x.get("explanation") or "").strip(),
            whyClarificationNeeded=(x.get("whyClarificationNeeded") or "").strip(),
        )
        for i, x in enumerate(parsed.get("ambiguousWording", []))
        if x.get("originalWording")
    ]

    missing = [
        MissingDecision(
            id=f"miss-{i + 1}",
            topic=(x.get("topic") or "").strip(),
            description=(x.get("description") or "").strip(),
        )
        for i, x in enumerate(parsed.get("missingDecisions", []))
        if x.get("topic")
    ]

    assumptions = [
        AssumptionSuggestion(
            id=f"assump-{i + 1}",
            suggestion=(x.get("suggestion") or "").strip(),
            rationale=(x.get("rationale") or "").strip(),
        )
        for i, x in enumerate(parsed.get("assumptionsAndSuggestions", []))
        if x.get("suggestion")
    ]

    questions = [
        ClarificationQuestion(
            id=f"q-{i + 1}",
            question=(x.get("question") or "").strip(),
            whyItMatters=(x.get("whyItMatters") or "").strip(),
            relatedItem=(x.get("relatedItem") or "Scope clarification").strip(),
        )
        for i, x in enumerate(parsed.get("clarificationQuestions", []))
        if x.get("question")
    ]

    allowed_statuses = {"Confirmed basis", "Pending confirmation", "Suggestion only"}
    deliverables = [
        DeliverableItem(
            id=f"del-{i + 1}",
            name=(x.get("name") or "").strip(),
            description=(x.get("description") or "").strip(),
            evidenceOrReason=(x.get("evidenceOrReason") or "").strip(),
            status=x.get("status")
            if x.get("status") in allowed_statuses
            else "Pending confirmation",
        )
        for i, x in enumerate(parsed.get("deliverablesChecklist", []))
        if x.get("name")
    ]

    dev_notes = [
        n.strip()
        for n in parsed.get("developerNotes", [])
        if isinstance(n, str) and n.strip()
    ]

    title = (
        (payload.projectTitle or "").strip()
        or (parsed.get("projectTitle") or "").strip()
        or "Client Project Request"
    )
    overview = (parsed.get("overview") or "").strip() or (
        "Draft requirements analysis generated strictly from the client request."
    )

    draft_data = {
        "projectTitle": title,
        "originalRequest": request_text,
        "overview": overview,
        "confirmedRequirements": confirmed,
        "ambiguousWording": ambiguous,
        "missingDecisions": missing,
        "assumptionsAndSuggestions": assumptions,
        "clarificationQuestions": questions,
        "deliverablesChecklist": deliverables,
        "developerNotes": dev_notes,
    }

    return AnalysisRecord(
        id=str(uuid.uuid4()),
        projectTitle=title,
        originalRequest=request_text,
        createdAt=datetime.now(timezone.utc).isoformat(),
        modelUsed=MODEL_ID,
        overview=overview,
        confirmedRequirements=confirmed,
        ambiguousWording=ambiguous,
        missingDecisions=missing,
        assumptionsAndSuggestions=assumptions,
        clarificationQuestions=questions,
        deliverablesChecklist=deliverables,
        developerNotes=dev_notes,
        draftBrief=_build_draft_brief(draft_data),
        counts=AnalysisSummaryCounts(
            confirmed=len(confirmed),
            ambiguous=len(ambiguous),
            missing=len(missing),
            assumptions=len(assumptions),
            questions=len(questions),
            deliverables=len(deliverables),
        ),
        verificationWarnings=warnings,
    )
