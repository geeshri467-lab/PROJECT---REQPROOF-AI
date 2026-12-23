import { useState } from 'react';
import {
  ArrowRight,
  FilePlus2,
  Trash2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import type { AnalysisRecord } from '../types';

interface DashboardViewProps {
  analyses: AnalysisRecord[];
  reviewerName: string;
  onStartNewAnalysis: () => void;
  onLoadSampleAndAnalyze: () => void;
  onOpenAnalysis: (record: AnalysisRecord) => void;
  onDeleteAnalysis: (id: string) => void;
}

const BANNER_URL =
  '/src/assets/images/reqproof_methodology_banner_1797997024428.jpg';

export function DashboardView({
  analyses,
  reviewerName,
  onStartNewAnalysis,
  onLoadSampleAndAnalyze,
  onOpenAnalysis,
  onDeleteAnalysis,
}: DashboardViewProps) {
  const [bannerError, setBannerError] = useState(false);

  const firstName = reviewerName.split(/\s+/)[0] || 'there';

  const totalConfirmed = analyses.reduce((sum, a) => sum + a.counts.confirmed, 0);
  const totalOpenDecisions = analyses.reduce(
    (sum, a) => sum + a.counts.missing,
    0
  );
  const totalQuestions = analyses.reduce((sum, a) => sum + a.counts.questions, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <section className="grid gap-6 overflow-hidden rounded-xl border border-[#DCE3EC] bg-white lg:grid-cols-12 items-stretch">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#079669]">
              ReqProof AI · Client Intake Workspace
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl lg:text-[2.1rem] lg:leading-[1.18]">
              Welcome back, {firstName}. Every Requirement Needs Evidence.
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#4E5D70]">
              Turn vague client project requests into structured, evidence-based draft
              project briefs before engineering starts. ReqProof AI strictly separates
              quoted facts from ambiguous wording, missing decisions, and optional
              suggestions.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartNewAnalysis}
              className="inline-flex items-center gap-2 rounded-lg bg-[#079669] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#057A55] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4" />
              Start New Analysis
            </button>
            <button
              type="button"
              onClick={onLoadSampleAndAnalyze}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-[#F3F6F9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Try Sample Request
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative min-h-[220px] bg-[#0B1F3A] lg:col-span-5">
          {!bannerError ? (
            <img
              src={BANNER_URL}
              alt="Engineering specification sheets with ruler and fountain pen on a navy desk"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center text-white">
              <FileText className="h-10 w-10 text-[#079669]" />
              <p className="mt-3 font-display text-sm font-semibold">
                Evidence-First Scoping
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Quote · Clarify · Confirm
              </p>
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Workspace summary metrics"
        className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-xl border border-[#DCE3EC] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-[#69788B]">
            Total analyses
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
            {analyses.length}
          </div>
          <div className="mt-1 text-xs text-[#69788B]">Saved in browser</div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#079669]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirmed items
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
            {totalConfirmed}
          </div>
          <div className="mt-1 text-xs text-[#69788B]">
            Backed by exact quotes
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Open decisions
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
            {totalOpenDecisions}
          </div>
          <div className="mt-1 text-xs text-[#69788B]">
            Flagged before coding
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#7C3AED]">
            <HelpCircle className="h-3.5 w-3.5" />
            Client questions
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
            {totalQuestions}
          </div>
          <div className="mt-1 text-xs text-[#69788B]">
            Ready for discovery
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE3EC] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
              Recent analyses
            </h2>
            <p className="text-xs text-[#69788B]">
              Open any analysis to inspect evidence quotes, review deliverables, or edit
              the final project brief.
            </p>
          </div>
          {analyses.length > 0 && (
            <button
              type="button"
              onClick={onStartNewAnalysis}
              className="text-xs font-semibold text-[#079669] transition-colors hover:text-[#057A55] whitespace-nowrap cursor-pointer"
            >
              + New analysis
            </button>
          )}
        </div>

        {analyses.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F6F9] text-[#0B1F3A]">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-[#0B1F3A]">
              No project requests analyzed yet
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[#4E5D70]">
              Paste a client brief or launch the built-in online shopping sample request
              to generate your first evidence-based analysis.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onStartNewAnalysis}
                className="rounded-lg bg-[#079669] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#057A55] cursor-pointer"
              >
                Open Analysis Workspace
              </button>
              <button
                type="button"
                onClick={onLoadSampleAndAnalyze}
                className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-[#F3F6F9] cursor-pointer"
              >
                Load Sample Request
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#69788B]">
                  <th className="px-6 py-3">Project</th>
                  <th className="px-4 py-3 text-right">Confirmed</th>
                  <th className="px-4 py-3 text-right">Ambiguous</th>
                  <th className="px-4 py-3 text-right">Missing</th>
                  <th className="px-4 py-3 text-right">Questions</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {analyses.map((record) => {
                  const formattedDate = new Date(record.createdAt).toLocaleDateString(
                    'en-US',
                    { month: 'short', day: 'numeric', year: 'numeric' }
                  );
                  return (
                    <tr
                      key={record.id}
                      className="transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="px-6 py-3.5 max-w-[280px]">
                        <button
                          type="button"
                          onClick={() => onOpenAnalysis(record)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-medium text-[#0B1F3A] group-hover:text-[#079669] truncate">
                            {record.projectTitle}
                          </div>
                          <div className="text-xs text-[#69788B] truncate max-w-[260px]">
                            {record.originalRequest}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#079669] tabular-nums">
                        {record.counts.confirmed}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#D97706] tabular-nums">
                        {record.counts.ambiguous}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#DC2626] tabular-nums">
                        {record.counts.missing}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#7C3AED] tabular-nums">
                        {record.counts.questions}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#69788B] whitespace-nowrap tabular-nums">
                        {formattedDate}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenAnalysis(record)}
                            className="text-xs font-semibold text-[#079669] hover:text-[#057A55] cursor-pointer"
                          >
                            View results
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAnalysis(record.id)}
                            className="rounded p-1.5 text-[#94A3B8] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                            aria-label={`Delete ${record.projectTitle}`}
                            title="Delete analysis"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-[#DCE3EC] bg-white p-6">
          <div className="font-mono text-xs font-semibold text-[#079669] tabular-nums">
            01
          </div>
          <h3 className="mt-2 font-display text-base font-semibold text-[#0B1F3A]">
            Extract Quoted Evidence
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D70]">
            Every confirmed requirement must carry an exact verbatim quote from the
            original client request. Unverified claims are automatically rejected.
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE3EC] bg-white p-6">
          <div className="font-mono text-xs font-semibold text-[#D97706] tabular-nums">
            02
          </div>
          <h3 className="mt-2 font-display text-base font-semibold text-[#0B1F3A]">
            Separate Risk & Assumptions
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D70]">
            Ambiguous words, missing decisions, and AI suggestions stay in distinct
            categories with contextual client clarification questions.
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE3EC] bg-white p-6">
          <div className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
            03
          </div>
          <h3 className="mt-2 font-display text-base font-semibold text-[#0B1F3A]">
            Edit & Copy Final Brief
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D70]">
            Review the deliverables checklist, refine the 10-section draft brief in
            place, and copy the exact edited formatting to your clipboard.
          </p>
        </div>
      </section>
    </div>
  );
}
