/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { AnalysisRecord, AppSettings, ViewId } from './types';
import { DEFAULT_SETTINGS, SAMPLE_REQUEST } from './types';
import { analyzeProjectRequest } from './services/api';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { AnalyzeView } from './components/AnalyzeView';
import { ResultsView } from './components/ResultsView';
import { AboutView } from './components/AboutView';
import { SettingsView } from './components/SettingsView';

const STORAGE_KEYS = {
  analyses: 'reqproof_ai_analyses_v1',
  originalBriefs: 'reqproof_ai_original_briefs_v1',
  settings: 'reqproof_ai_settings_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [analyses, setAnalyses] = useState<AnalysisRecord[]>(() =>
    readStorage<AnalysisRecord[]>(STORAGE_KEYS.analyses, [])
  );
  const [originalBriefs, setOriginalBriefs] = useState<Record<string, string>>(
    () => readStorage<Record<string, string>>(STORAGE_KEYS.originalBriefs, {})
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(
    () => {
      const saved = readStorage<AnalysisRecord[]>(STORAGE_KEYS.analyses, []);
      return saved[0]?.id ?? null;
    }
  );

  const [requestText, setRequestText] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.analyses, JSON.stringify(analyses));
    } catch {
      // Ignore storage quota errors
    }
  }, [analyses]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.originalBriefs,
        JSON.stringify(originalBriefs)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [originalBriefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  };

  const activeAnalysis =
    analyses.find((a) => a.id === selectedAnalysisId) ?? analyses[0] ?? null;

  const handleSubmitAnalysis = async (
    overrideText?: string,
    overrideTitle?: string
  ) => {
    const textToSend = (overrideText ?? requestText).trim();
    const titleToSend = (overrideTitle ?? projectTitle).trim();
    if (!textToSend) {
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setActiveView('analyze');

    try {
      const result = await analyzeProjectRequest(
        {
          requestText: textToSend,
          projectTitle: titleToSend || undefined,
        },
        settings
      );
      setAnalyses((prev) => [result, ...prev]);
      setOriginalBriefs((prev) => ({
        ...prev,
        [result.id]: result.draftBrief,
      }));
      setSelectedAnalysisId(result.id);
      setActiveView('results');
      showToast(
        `Analysis complete — ${result.counts.confirmed} confirmed items verified with quotes.`,
        'success'
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected error while analyzing project request.';
      setAnalysisError(message);
      showToast(message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSampleAndAnalyze = () => {
    setProjectTitle('Online Clothing Store');
    setRequestText(SAMPLE_REQUEST);
    setAnalysisError(null);
    setActiveView('analyze');
  };

  const handleOpenAnalysis = (record: AnalysisRecord) => {
    setSelectedAnalysisId(record.id);
    setActiveView('results');
  };

  const handleDeleteAnalysis = (id: string) => {
    setAnalyses((prev) => prev.filter((item) => item.id !== id));
    setOriginalBriefs((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (selectedAnalysisId === id) {
      const remaining = analyses.filter((item) => item.id !== id);
      setSelectedAnalysisId(remaining[0]?.id ?? null);
    }
    showToast('Analysis deleted.', 'success');
  };

  const handleClearAllAnalyses = () => {
    setAnalyses([]);
    setOriginalBriefs({});
    setSelectedAnalysisId(null);
    showToast('All local analyses cleared.', 'success');
  };

  const handleToggleDeliverableReviewed = (
    analysisId: string,
    deliverableId: string
  ) => {
    setAnalyses((prev) =>
      prev.map((record) => {
        if (record.id !== analysisId) {
          return record;
        }
        return {
          ...record,
          deliverablesChecklist: record.deliverablesChecklist.map((item) =>
            item.id === deliverableId
              ? { ...item, reviewed: !item.reviewed }
              : item
          ),
        };
      })
    );
  };

  const handleUpdateDraftBrief = (analysisId: string, nextBrief: string) => {
    setAnalyses((prev) =>
      prev.map((record) =>
        record.id === analysisId ? { ...record, draftBrief: nextBrief } : record
      )
    );
  };

  const handleResetDraftBrief = (analysisId: string) => {
    const initial = originalBriefs[analysisId];
    if (!initial) {
      showToast('Original generated draft not found for this record.', 'error');
      return;
    }
    setAnalyses((prev) =>
      prev.map((record) =>
        record.id === analysisId ? { ...record, draftBrief: initial } : record
      )
    );
    showToast('Draft brief restored to initial generated text.', 'success');
  };

  const handleClearInput = () => {
    setRequestText('');
    setProjectTitle('');
    setAnalysisError(null);
  };

  return (
    <div className="flex min-h-screen bg-[#F3F6F9] text-[#0B1F3A]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        hasActiveAnalysis={Boolean(activeAnalysis)}
        totalAnalyses={analyses.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeView={activeView}
          workspaceName={settings.workspaceName}
          reviewerName={settings.reviewerName}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onStartNewAnalysis={() => {
            setAnalysisError(null);
            setActiveView('analyze');
          }}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeView === 'dashboard' && (
            <DashboardView
              analyses={analyses}
              reviewerName={settings.reviewerName}
              onStartNewAnalysis={() => {
                setAnalysisError(null);
                setActiveView('analyze');
              }}
              onLoadSampleAndAnalyze={handleLoadSampleAndAnalyze}
              onOpenAnalysis={handleOpenAnalysis}
              onDeleteAnalysis={handleDeleteAnalysis}
            />
          )}

          {activeView === 'analyze' && (
            <AnalyzeView
              requestText={requestText}
              projectTitle={projectTitle}
              isAnalyzing={isAnalyzing}
              errorMessage={analysisError}
              onChangeRequestText={setRequestText}
              onChangeProjectTitle={setProjectTitle}
              onSubmitAnalysis={handleSubmitAnalysis}
              onClearInput={handleClearInput}
            />
          )}

          {activeView === 'results' && (
            <ResultsView
              analysis={activeAnalysis}
              onStartNewAnalysis={() => {
                setAnalysisError(null);
                setActiveView('analyze');
              }}
              onToggleDeliverableReviewed={handleToggleDeliverableReviewed}
              onUpdateDraftBrief={handleUpdateDraftBrief}
              onResetDraftBrief={handleResetDraftBrief}
              onNotify={showToast}
            />
          )}

          {activeView === 'about' && <AboutView />}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              analysisCount={analyses.length}
              onSaveSettings={setSettings}
              onClearAllAnalyses={handleClearAllAnalyses}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            toast.tone === 'success'
              ? 'border-[#A7F3D0] bg-white text-[#065F46]'
              : 'border-[#FECACA] bg-white text-[#991B1B]'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#079669]" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          )}
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded p-0.5 text-[#94A3B8] hover:text-[#0B1F3A] cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
