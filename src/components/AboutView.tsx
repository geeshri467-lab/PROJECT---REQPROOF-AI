import {
  CheckCircle2,
  AlertTriangle,
  CircleSlash2,
  Lightbulb,
  HelpCircle,
  Clock,
} from 'lucide-react';

const WORKFLOW_STEPS = [
  'User opens ReqProof AI and starts an analysis.',
  'User pastes a vague or early-stage client project request.',
  'AI analyses the original text via the backend API.',
  'AI extracts explicitly stated requirements with exact quotes.',
  'AI identifies ambiguous or subjective wording.',
  'AI detects missing project decisions as open items.',
  'AI separates assumptions and suggestions from confirmed facts.',
  'AI generates contextual client clarification questions.',
  'AI builds an automatic deliverables checklist.',
  'AI produces a structured 10-section draft project brief.',
  'User edits and reviews the generated content in place.',
  'User copies the final edited brief to the clipboard.',
];

const ROUND_3_ITEMS = [
  'Iterative client clarification engine',
  'Answering generated questions inside the app',
  'Automatic re-analysis using client answers',
  'Advanced requirement history and traceability',
  'Approval and rejection history',
  'PDF project brief export',
  'Jira integration',
  'Trello integration',
];

export function AboutView() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-medium text-[#079669]">Methodology & Scope</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
          About ReqProof AI
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#4E5D70]">
          <strong>Every Requirement Needs Evidence.</strong> ReqProof AI helps
          clients and engineering teams avoid scope misunderstandings by keeping what
          was actually requested strictly separate from assumptions, open decisions,
          and subjective wording.
        </p>
      </div>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
          Five-category separation rule
        </h2>
        <div className="mt-4 divide-y divide-[#EEF2F6]">
          <div className="flex items-start gap-3 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#079669]" />
            <div>
              <div className="text-sm font-semibold text-[#079669]">
                Confirmed Requirements
              </div>
              <p className="text-xs text-[#4E5D70]">
                Backed by verbatim quotations copied directly from the client’s
                original request. Unverified statements are filtered out on the
                server.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <div>
              <div className="text-sm font-semibold text-[#D97706]">
                Ambiguous Wording
              </div>
              <p className="text-xs text-[#4E5D70]">
                Subjective adjectives and broad verbs like “attractive”, “easy to
                use”, or “order” that lack concrete acceptance criteria.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3">
            <CircleSlash2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <div>
              <div className="text-sm font-semibold text-[#DC2626]">
                Missing Decisions
              </div>
              <p className="text-xs text-[#4E5D70]">
                Important product choices the client has not specified yet, listed
                strictly as open items without assuming an answer.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <div>
              <div className="text-sm font-semibold text-[#2563EB]">
                Assumptions and Suggestions
              </div>
              <p className="text-xs text-[#4E5D70]">
                Optional AI-generated recommendations for consideration — never
                promoted to confirmed requirements.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
            <div>
              <div className="text-sm font-semibold text-[#7C3AED]">
                Client Clarification Questions
              </div>
              <p className="text-xs text-[#4E5D70]">
                Contextual questions tied directly to real ambiguities and missing
                decisions, explaining why each answer changes scope.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
          12-step analysis workflow
        </h2>
        <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {WORKFLOW_STEPS.map((step, idx) => (
            <li
              key={step}
              className="flex items-start gap-2.5 text-sm text-[#4E5D70]"
            >
              <span className="font-mono text-xs font-semibold text-[#079669] tabular-nums pt-0.5">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] p-6">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#69788B]" />
          <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
            Planned for Round 3 (Not yet implemented)
          </h2>
        </div>
        <p className="mt-1.5 text-xs text-[#4E5D70]">
          These capabilities are intentionally outside the current Round 2 release:
        </p>
        <ul className="mt-3 grid gap-2 text-xs text-[#4E5D70] sm:grid-cols-2">
          {ROUND_3_ITEMS.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="text-[#94A3B8]">—</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
