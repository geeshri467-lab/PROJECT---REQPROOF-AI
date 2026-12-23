import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  FileText,
  Eraser,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { SAMPLE_REQUEST } from '../types';

interface AnalyzeViewProps {
  requestText: string;
  projectTitle: string;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onChangeRequestText: (value: string) => void;
  onChangeProjectTitle: (value: string) => void;
  onSubmitAnalysis: (overrideText?: string, overrideTitle?: string) => void;
  onClearInput: () => void;
}

const MIN_CHARS = 20;
const MIN_WORDS = 4;
const MAX_CHARS = 10000;

const LOADING_STEPS = [
  'Reading original client request',
  'Extracting verbatim evidence for confirmed requirements',
  'Flagging ambiguous wording and open missing decisions',
  'Generating contextual questions and draft project brief',
];

export function AnalyzeView({
  requestText,
  projectTitle,
  isAnalyzing,
  errorMessage,
  onChangeRequestText,
  onChangeProjectTitle,
  onSubmitAnalysis,
  onClearInput,
}: AnalyzeViewProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingStep(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStep((prev) =>
        prev < LOADING_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 2200);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const trimmed = requestText.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const charCount = requestText.length;

  const handleAnalyzeClick = () => {
    if (!trimmed) {
      setValidationError(
        'Please enter a client project request before running the analysis.'
      );
      return;
    }
    if (trimmed.length < MIN_CHARS || wordCount < MIN_WORDS) {
      setValidationError(
        `This input is too short or vague to analyze. Enter at least ${MIN_CHARS} characters and ${MIN_WORDS} words describing what the project should do.`
      );
      return;
    }
    if (charCount > MAX_CHARS) {
      setValidationError(
        `Please keep the project request under ${MAX_CHARS.toLocaleString()} characters.`
      );
      return;
    }
    setValidationError(null);
    onSubmitAnalysis();
  };

  const handleLoadSample = () => {
    setValidationError(null);
    onChangeProjectTitle('Online Clothing Store');
    onChangeRequestText(SAMPLE_REQUEST);
  };

  const handleClear = () => {
    setValidationError(null);
    onClearInput();
  };

  const activeError = validationError || errorMessage;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#079669]">
          Step 1 of 3 · Project Request Intake
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
          Turn Your Ideas Into Clear Requirements
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-[#4E5D70]">
          Describe your project in your own words. Our AI will identify confirmed
          requirements, unclear details, missing decisions and assumptions.
        </p>
      </div>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6 sm:p-8">
        <div className="space-y-5">
          <div>
            <label
              htmlFor="project-title"
              className="block text-sm font-medium text-[#0B1F3A]"
            >
              Project title{' '}
              <span className="font-normal text-[#69788B]">(optional)</span>
            </label>
            <input
              id="project-title"
              type="text"
              value={projectTitle}
              disabled={isAnalyzing}
              onChange={(e) => onChangeProjectTitle(e.target.value)}
              placeholder="e.g., Online Clothing Store"
              maxLength={120}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] placeholder:text-[#94A3B8] transition-colors focus:border-[#079669] focus:outline-none focus:ring-2 focus:ring-[#079669]/20 disabled:bg-[#F8FAFC] disabled:text-[#69788B]"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="project-request"
                className="block text-sm font-medium text-[#0B1F3A]"
              >
                Original client project request
              </label>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#079669] transition-colors hover:text-[#057A55] disabled:opacity-50 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Load Sample Request
              </button>
            </div>

            <textarea
              id="project-request"
              rows={9}
              value={requestText}
              disabled={isAnalyzing}
              onChange={(e) => {
                onChangeRequestText(e.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              placeholder="Example: I want an online shopping website where users can view clothes and order them. It should be attractive and easy to use."
              className="mt-1.5 w-full resize-y rounded-lg border border-[#CBD5E1] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#0B1F3A] placeholder:text-[#94A3B8] transition-colors focus:border-[#079669] focus:outline-none focus:ring-2 focus:ring-[#079669]/20 disabled:bg-[#F8FAFC] disabled:text-[#69788B]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#69788B]">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span
                  className={
                    charCount > MAX_CHARS ? 'text-[#DC2626] font-semibold' : ''
                  }
                >
                  {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}{' '}
                  characters
                </span>
                <span aria-hidden="true">·</span>
                <span>{wordCount} words</span>
              </div>
              <span>
                Evidence rule: only exact words entered here can support confirmed
                requirements.
              </span>
            </div>
          </div>

          {activeError && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <span>{activeError}</span>
              </div>
              {errorMessage && !isAnalyzing && (
                <button
                  type="button"
                  onClick={handleAnalyzeClick}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Analysis
                </button>
              )}
            </div>
          )}

          {isAnalyzing && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-[#DCE3EC] bg-[#F8FAFC] p-5"
            >
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-[#079669] shrink-0" />
                <div>
                  <div className="font-display text-sm font-semibold text-[#0B1F3A]">
                    Analyzing project request with ReqProof AI
                  </div>
                  <div className="text-xs text-[#4E5D70]">
                    This typically takes a few seconds while the AI verifies every
                    evidence quotation.
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3.5">
                {LOADING_STEPS.map((label, idx) => {
                  const done = idx < loadingStep;
                  const current = idx === loadingStep;
                  return (
                    <li
                      key={label}
                      className={`flex items-center gap-2 text-xs ${
                        done
                          ? 'text-[#079669] font-medium'
                          : current
                            ? 'text-[#0B1F3A] font-medium'
                            : 'text-[#94A3B8]'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          done
                            ? 'text-[#079669]'
                            : current
                              ? 'text-[#0B1F3A]'
                              : 'text-[#CBD5E1]'
                        }`}
                      />
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            <button
              type="button"
              disabled={isAnalyzing || (!requestText && !projectTitle)}
              onClick={handleClear}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#4E5D70] transition-colors hover:bg-[#F3F6F9] hover:text-[#0B1F3A] disabled:opacity-40 cursor-pointer"
            >
              <Eraser className="h-4 w-4" />
              Clear
            </button>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleAnalyzeClick}
              className="inline-flex items-center gap-2 rounded-lg bg-[#079669] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#057A55] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing...
                </>
              ) : (
                <>
                  Analyse Requirements
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 text-xs text-[#4E5D70] sm:grid-cols-3">
        <div className="rounded-lg border border-[#DCE3EC] bg-white p-4">
          <div className="font-semibold text-[#0B1F3A]">
            Strictly grounded quotes
          </div>
          <p className="mt-1 leading-relaxed">
            Every confirmed requirement is server-verified against your exact input
            text before being shown.
          </p>
        </div>
        <div className="rounded-lg border border-[#DCE3EC] bg-white p-4">
          <div className="font-semibold text-[#0B1F3A]">
            Five clear categories
          </div>
          <p className="mt-1 leading-relaxed">
            Confirmed facts, ambiguous wording, missing decisions, AI suggestions,
            and client questions stay separated.
          </p>
        </div>
        <div className="rounded-lg border border-[#DCE3EC] bg-white p-4">
          <div className="font-semibold text-[#0B1F3A]">
            Editable final brief
          </div>
          <p className="mt-1 leading-relaxed">
            Review deliverables, adjust the generated 10-section brief, and copy the
            edited output in one click.
          </p>
        </div>
      </section>
    </div>
  );
}
