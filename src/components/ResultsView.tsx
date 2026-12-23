import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  CircleSlash2,
  Lightbulb,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  RotateCcw,
  FilePlus2,
  ClipboardCheck,
  FileText,
  Quote,
} from 'lucide-react';
import type { AnalysisRecord, DeliverableStatus } from '../types';

interface ResultsViewProps {
  analysis: AnalysisRecord | null;
  onStartNewAnalysis: () => void;
  onToggleDeliverableReviewed: (analysisId: string, deliverableId: string) => void;
  onUpdateDraftBrief: (analysisId: string, nextBrief: string) => void;
  onResetDraftBrief: (analysisId: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

type CategoryKey =
  | 'confirmed'
  | 'ambiguous'
  | 'missing'
  | 'assumptions'
  | 'questions';

type SubTab = 'all' | 'checklist' | 'brief';

const DELIVERABLE_STATUS_STYLE: Record<
  DeliverableStatus,
  { text: string; bg: string; border: string }
> = {
  'Confirmed basis': {
    text: 'text-[#047857]',
    bg: 'bg-[#ECFDF5]',
    border: 'border-[#A7F3D0]',
  },
  'Pending confirmation': {
    text: 'text-[#B45309]',
    bg: 'bg-[#FFFBEB]',
    border: 'border-[#FDE68A]',
  },
  'Suggestion only': {
    text: 'text-[#1D4ED8]',
    bg: 'bg-[#EFF6FF]',
    border: 'border-[#BFDBFE]',
  },
};

export function ResultsView({
  analysis,
  onStartNewAnalysis,
  onToggleDeliverableReviewed,
  onUpdateDraftBrief,
  onResetDraftBrief,
  onNotify,
}: ResultsViewProps) {
  const [expanded, setExpanded] = useState<Record<CategoryKey, boolean>>({
    confirmed: true,
    ambiguous: true,
    missing: true,
    assumptions: true,
    questions: true,
  });
  const [activeTab, setActiveTab] = useState<SubTab>('all');
  const [copied, setCopied] = useState(false);

  if (!analysis) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-xl border border-[#DCE3EC] bg-white px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F6F9] text-[#0B1F3A]">
          <FileText className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-[#0B1F3A]">
          No analysis selected yet
        </h1>
        <p className="mt-2 max-w-md text-sm text-[#4E5D70]">
          Submit a client project request in the New Analysis workspace to view
          evidenced requirements, open decisions, deliverables, and an editable draft
          brief.
        </p>
        <button
          type="button"
          onClick={onStartNewAnalysis}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#079669] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#057A55] cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4" />
          Start New Analysis
        </button>
      </div>
    );
  }

  const toggleSection = (key: CategoryKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllSections = (open: boolean) => {
    setExpanded({
      confirmed: open,
      ambiguous: open,
      missing: open,
      assumptions: open,
      questions: open,
    });
  };

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(analysis.draftBrief);
      setCopied(true);
      onNotify('Final project brief copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = analysis.draftBrief;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
        setCopied(true);
        onNotify('Final project brief copied to clipboard.', 'success');
        setTimeout(() => setCopied(false), 2500);
      } catch {
        onNotify(
          'Could not access clipboard. Select the brief text and copy manually.',
          'error'
        );
      }
    }
  };

  const reviewedCount = analysis.deliverablesChecklist.filter(
    (d) => d.reviewed
  ).length;
  const formattedDate = new Date(analysis.createdAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const statTiles = [
    {
      label: 'Confirmed',
      value: analysis.counts.confirmed,
      color: 'text-[#079669]',
      sub: 'With verbatim quotes',
    },
    {
      label: 'Ambiguous',
      value: analysis.counts.ambiguous,
      color: 'text-[#D97706]',
      sub: 'Unclear wording',
    },
    {
      label: 'Missing decisions',
      value: analysis.counts.missing,
      color: 'text-[#DC2626]',
      sub: 'Open items',
    },
    {
      label: 'Assumptions',
      value: analysis.counts.assumptions,
      color: 'text-[#2563EB]',
      sub: 'Suggestions only',
    },
    {
      label: 'Questions',
      value: analysis.counts.questions,
      color: 'text-[#7C3AED]',
      sub: 'For client review',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-xl border border-[#DCE3EC] bg-white">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] px-6 py-5">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#69788B]">
              <span className="font-semibold text-[#079669]">
                {analysis.analysisStatus}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formattedDate}</span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A]">
              {analysis.projectTitle}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5D70]">
              {analysis.overview}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-2 rounded-lg bg-[#079669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#057A55] whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Brief Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Brief
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onStartNewAnalysis}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#0B1F3A] transition-colors hover:bg-[#F3F6F9] whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New Analysis
            </button>
          </div>
        </div>

        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#69788B]">
            <Quote className="h-3.5 w-3.5" />
            Original client request
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[#0B1F3A]">
            “{analysis.originalRequest}”
          </p>
        </div>

        <div className="grid grid-cols-2 divide-y divide-[#E2E8F0] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          {statTiles.map((tile) => (
            <div key={tile.label} className="px-5 py-4">
              <div className={`text-xs font-medium ${tile.color}`}>
                {tile.label}
              </div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                {tile.value}
              </div>
              <div className="text-[11px] text-[#69788B]">{tile.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {analysis.verificationWarnings.length > 0 && (
        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
          <div className="font-semibold">
            Evidence verification filter applied
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            {analysis.verificationWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE3EC] pb-3">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-[#E2E8F0]/70 p-1"
          role="tablist"
          aria-label="Analysis sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-[#4E5D70] hover:text-[#0B1F3A]'
            }`}
          >
            All Results & Brief
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checklist'}
            onClick={() => setActiveTab('checklist')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'checklist'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-[#4E5D70] hover:text-[#0B1F3A]'
            }`}
          >
            Deliverables Checklist ({analysis.deliverablesChecklist.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'brief'}
            onClick={() => setActiveTab('brief')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'brief'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-[#4E5D70] hover:text-[#0B1F3A]'
            }`}
          >
            Editable Draft Brief
          </button>
        </div>

        {activeTab === 'all' && (
          <div className="flex items-center gap-3 text-xs font-medium text-[#4E5D70]">
            <button
              type="button"
              onClick={() => setAllSections(true)}
              className="hover:text-[#0B1F3A] cursor-pointer"
            >
              Expand all
            </button>
            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>
            <button
              type="button"
              onClick={() => setAllSections(false)}
              className="hover:text-[#0B1F3A] cursor-pointer"
            >
              Collapse all
            </button>
          </div>
        )}
      </div>

      {activeTab === 'all' && (
        <div className="space-y-5">
          {/* Category 1: Confirmed Requirements (Green) */}
          <section className="overflow-hidden rounded-xl border border-[#A7F3D0] bg-white">
            <button
              type="button"
              onClick={() => toggleSection('confirmed')}
              className="flex w-full items-center justify-between gap-4 bg-[#ECFDF5] px-6 py-4 text-left transition-colors hover:bg-[#D1FAE5]/60 cursor-pointer"
              aria-expanded={expanded.confirmed}
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#079669]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#065F46]">
                    1. Confirmed Requirements
                  </h2>
                  <p className="text-xs text-[#047857]">
                    Explicitly stated in the original client request with verbatim
                    evidence quotes
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-[#065F46] tabular-nums">
                  {analysis.counts.confirmed}{' '}
                  {analysis.counts.confirmed === 1 ? 'item' : 'items'}
                </span>
                {expanded.confirmed ? (
                  <ChevronUp className="h-4 w-4 text-[#065F46]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#065F46]" />
                )}
              </div>
            </button>

            {expanded.confirmed && (
              <div className="divide-y divide-[#E2E8F0]">
                {analysis.confirmedRequirements.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[#4E5D70]">
                    No explicitly evidenced requirements could be verified verbatim
                    from the original request.
                  </p>
                ) : (
                  analysis.confirmedRequirements.map((item, idx) => (
                    <div key={item.id} className="px-6 py-5">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#079669] tabular-nums">
                          {idx + 1}.
                        </span>
                        <h3 className="text-[15px] font-medium text-[#0B1F3A]">
                          {item.description}
                        </h3>
                      </div>
                      <div className="mt-2.5 ml-5 rounded-lg border border-[#D1FAE5] bg-[#F0FDF4] px-4 py-2.5">
                        <div className="text-[11px] font-semibold text-[#047857]">
                          Exact evidence quotation
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[#064E3B]">
                          “{item.evidenceQuote}”
                        </p>
                      </div>
                      <p className="mt-2 ml-5 text-xs text-[#4E5D70]">
                        {item.supportingEvidence}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* Category 2: Ambiguous Wording (Orange) */}
          <section className="overflow-hidden rounded-xl border border-[#FDE68A] bg-white">
            <button
              type="button"
              onClick={() => toggleSection('ambiguous')}
              className="flex w-full items-center justify-between gap-4 bg-[#FFFBEB] px-6 py-4 text-left transition-colors hover:bg-[#FEF3C7]/70 cursor-pointer"
              aria-expanded={expanded.ambiguous}
            >
              <div className="flex items-center gap-3 min-w-0">
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#92400E]">
                    2. Ambiguous Wording
                  </h2>
                  <p className="text-xs text-[#B45309]">
                    Terms with multiple interpretations that need clear acceptance
                    criteria
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-[#92400E] tabular-nums">
                  {analysis.counts.ambiguous}{' '}
                  {analysis.counts.ambiguous === 1 ? 'item' : 'items'}
                </span>
                {expanded.ambiguous ? (
                  <ChevronUp className="h-4 w-4 text-[#92400E]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#92400E]" />
                )}
              </div>
            </button>

            {expanded.ambiguous && (
              <div className="divide-y divide-[#E2E8F0]">
                {analysis.ambiguousWording.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[#4E5D70]">
                    No ambiguous wording was detected in this request.
                  </p>
                ) : (
                  analysis.ambiguousWording.map((item) => (
                    <div key={item.id} className="px-6 py-5">
                      <div className="font-mono text-sm font-semibold text-[#B45309]">
                        “{item.originalWording}”
                      </div>
                      <p className="mt-1.5 text-sm text-[#0B1F3A]">
                        {item.explanation}
                      </p>
                      <p className="mt-1.5 text-xs text-[#4E5D70]">
                        <span className="font-semibold text-[#92400E]">
                          Why clarification is needed:
                        </span>{' '}
                        {item.whyClarificationNeeded}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* Category 3: Missing Decisions (Red) */}
          <section className="overflow-hidden rounded-xl border border-[#FECACA] bg-white">
            <button
              type="button"
              onClick={() => toggleSection('missing')}
              className="flex w-full items-center justify-between gap-4 bg-[#FEF2F2] px-6 py-4 text-left transition-colors hover:bg-[#FEE2E2]/70 cursor-pointer"
              aria-expanded={expanded.missing}
            >
              <div className="flex items-center gap-3 min-w-0">
                <CircleSlash2 className="h-5 w-5 shrink-0 text-[#DC2626]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#991B1B]">
                    3. Missing Decisions
                  </h2>
                  <p className="text-xs text-[#B91C1C]">
                    Open items not specified by the client — do not assume these are
                    required
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-[#991B1B] tabular-nums">
                  {analysis.counts.missing}{' '}
                  {analysis.counts.missing === 1 ? 'item' : 'items'}
                </span>
                {expanded.missing ? (
                  <ChevronUp className="h-4 w-4 text-[#991B1B]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#991B1B]" />
                )}
              </div>
            </button>

            {expanded.missing && (
              <div className="divide-y divide-[#E2E8F0]">
                {analysis.missingDecisions.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[#4E5D70]">
                    No missing decisions flagged.
                  </p>
                ) : (
                  analysis.missingDecisions.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-3 px-6 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15px] font-medium text-[#0B1F3A]">
                          {item.topic}
                        </h3>
                        <p className="mt-1 text-sm text-[#4E5D70]">
                          {item.description}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
                        Open decision
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* Category 4: Assumptions & Suggestions (Blue) */}
          <section className="overflow-hidden rounded-xl border border-[#BFDBFE] bg-white">
            <button
              type="button"
              onClick={() => toggleSection('assumptions')}
              className="flex w-full items-center justify-between gap-4 bg-[#EFF6FF] px-6 py-4 text-left transition-colors hover:bg-[#DBEAFE]/70 cursor-pointer"
              aria-expanded={expanded.assumptions}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Lightbulb className="h-5 w-5 shrink-0 text-[#2563EB]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1E40AF]">
                    4. Assumptions and Suggestions
                  </h2>
                  <p className="text-xs text-[#1D4ED8]">
                    AI-generated recommendations for consideration — NOT confirmed
                    requirements
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-[#1E40AF] tabular-nums">
                  {analysis.counts.assumptions}{' '}
                  {analysis.counts.assumptions === 1 ? 'item' : 'items'}
                </span>
                {expanded.assumptions ? (
                  <ChevronUp className="h-4 w-4 text-[#1E40AF]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#1E40AF]" />
                )}
              </div>
            </button>

            {expanded.assumptions && (
              <div className="divide-y divide-[#E2E8F0]">
                {analysis.assumptionsAndSuggestions.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[#4E5D70]">
                    No optional assumptions or suggestions proposed.
                  </p>
                ) : (
                  analysis.assumptionsAndSuggestions.map((item) => (
                    <div key={item.id} className="px-6 py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-[15px] font-medium text-[#0B1F3A]">
                          {item.suggestion}
                        </h3>
                        <span className="text-[11px] font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                          Suggestion only
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#4E5D70]">
                        {item.rationale}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* Category 5: Client Clarification Questions (Purple) */}
          <section className="overflow-hidden rounded-xl border border-[#DDD6FE] bg-white">
            <button
              type="button"
              onClick={() => toggleSection('questions')}
              className="flex w-full items-center justify-between gap-4 bg-[#F5F3FF] px-6 py-4 text-left transition-colors hover:bg-[#EDE9FE]/70 cursor-pointer"
              aria-expanded={expanded.questions}
            >
              <div className="flex items-center gap-3 min-w-0">
                <HelpCircle className="h-5 w-5 shrink-0 text-[#7C3AED]" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#5B21B6]">
                    5. Client Clarification Questions
                  </h2>
                  <p className="text-xs text-[#6D28D9]">
                    Contextual questions tied directly to ambiguities and missing
                    decisions above
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-[#5B21B6] tabular-nums">
                  {analysis.counts.questions}{' '}
                  {analysis.counts.questions === 1 ? 'item' : 'items'}
                </span>
                {expanded.questions ? (
                  <ChevronUp className="h-4 w-4 text-[#5B21B6]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5B21B6]" />
                )}
              </div>
            </button>

            {expanded.questions && (
              <div className="divide-y divide-[#E2E8F0]">
                {analysis.clarificationQuestions.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-[#4E5D70]">
                    No clarification questions generated.
                  </p>
                ) : (
                  analysis.clarificationQuestions.map((item, idx) => (
                    <div key={item.id} className="px-6 py-5">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#7C3AED] tabular-nums">
                          Q{idx + 1}
                        </span>
                        <h3 className="text-[15px] font-medium text-[#0B1F3A]">
                          {item.question}
                        </h3>
                      </div>
                      <p className="mt-1.5 ml-7 text-sm text-[#4E5D70]">
                        <span className="font-semibold text-[#5B21B6]">
                          Why it matters:
                        </span>{' '}
                        {item.whyItMatters}
                      </p>
                      <p className="mt-1 ml-7 text-xs text-[#69788B]">
                        Related to: {item.relatedItem}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {(activeTab === 'all' || activeTab === 'checklist') && (
        <section className="overflow-hidden rounded-xl border border-[#DCE3EC] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
            <div className="flex items-center gap-3">
              <ClipboardCheck className="h-5 w-5 text-[#0B1F3A] shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                  Deliverables Checklist
                </h2>
                <p className="text-xs text-[#69788B]">
                  Mark items reviewed as you check scope. Reviewing never promotes a
                  pending or suggested item to confirmed.
                </p>
              </div>
            </div>
            <div className="font-mono text-xs font-medium text-[#4E5D70] tabular-nums">
              {reviewedCount} / {analysis.deliverablesChecklist.length} reviewed
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#69788B]">
                  <th className="w-20 px-6 py-3">Review</th>
                  <th className="px-4 py-3">Deliverable</th>
                  <th className="px-4 py-3">Evidence / Reason</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {analysis.deliverablesChecklist.map((item) => {
                  const style = DELIVERABLE_STATUS_STYLE[item.status];
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        item.reviewed ? 'bg-[#F8FAFC]' : 'hover:bg-[#F8FAFC]/70'
                      }`}
                    >
                      <td className="px-6 py-4 align-top">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-[#4E5D70]">
                          <input
                            type="checkbox"
                            checked={item.reviewed}
                            onChange={() =>
                              onToggleDeliverableReviewed(analysis.id, item.id)
                            }
                            className="h-4 w-4 rounded border-[#CBD5E1] text-[#079669] focus:ring-[#079669] cursor-pointer"
                            aria-label={`Mark ${item.name} as reviewed`}
                          />
                        </label>
                      </td>
                      <td className="px-4 py-4 align-top max-w-[260px]">
                        <div
                          className={`font-medium ${
                            item.reviewed
                              ? 'text-[#69788B] line-through'
                              : 'text-[#0B1F3A]'
                          }`}
                        >
                          {item.name}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#4E5D70]">
                          {item.description}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top text-xs leading-relaxed text-[#4E5D70] max-w-[280px]">
                        {item.evidenceOrReason}
                      </td>
                      <td className="px-6 py-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${style.bg} ${style.border} ${style.text}`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(activeTab === 'all' || activeTab === 'brief') && (
        <section className="overflow-hidden rounded-xl border border-[#DCE3EC] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                Editable Draft Project Brief
              </h2>
              <p className="text-xs text-[#69788B]">
                Edit, refine, or remove lines below. All edits persist automatically
                and are included when you copy the final brief.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onResetDraftBrief(analysis.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#4E5D70] transition-colors hover:bg-[#F3F6F9] hover:text-[#0B1F3A] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Brief
              </button>
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#079669] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#057A55] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Brief
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-6">
            <label htmlFor="draft-brief-editor" className="sr-only">
              Editable Draft Project Brief
            </label>
            <textarea
              id="draft-brief-editor"
              value={analysis.draftBrief}
              onChange={(e) => onUpdateDraftBrief(analysis.id, e.target.value)}
              rows={24}
              spellCheck
              className="w-full resize-y rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-4 font-mono text-[13px] leading-relaxed text-[#0B1F3A] transition-colors focus:border-[#079669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#079669]/20"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#69788B]">
              <span className="font-mono tabular-nums">
                {analysis.draftBrief.length.toLocaleString()} characters
              </span>
              <span>
                Includes all 10 structured brief sections · Auto-saved locally
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
