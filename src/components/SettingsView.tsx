import { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Save,
} from 'lucide-react';
import type { AppSettings, HealthResponse } from '../types';
import { checkBackendHealth } from '../services/api';

interface SettingsViewProps {
  settings: AppSettings;
  analysisCount: number;
  onSaveSettings: (next: AppSettings) => void;
  onClearAllAnalyses: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function SettingsView({
  settings,
  analysisCount,
  onSaveSettings,
  onClearAllAnalyses,
  onNotify,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = () => {
    const cleaned: AppSettings = {
      ...draft,
      workspaceName: draft.workspaceName.trim() || 'Client Intake Workspace',
      reviewerName: draft.reviewerName.trim() || 'Elena Vance',
      customBackendUrl:
        draft.customBackendUrl.trim() || 'http://localhost:8000',
    };
    onSaveSettings(cleaned);
    setDraft(cleaned);
    onNotify('Workspace settings saved.', 'success');
  };

  const handleTestConnection = async () => {
    setChecking(true);
    const result = await checkBackendHealth(draft);
    setHealth(result);
    setChecking(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-medium text-[#079669]">Workspace Preferences</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#4E5D70]">
          Configure your workspace profile, backend API target, and saved local
          analyses.
        </p>
      </div>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
          Profile & workspace
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="workspace-name"
              className="block text-xs font-medium text-[#0B1F3A]"
            >
              Workspace name
            </label>
            <input
              id="workspace-name"
              type="text"
              value={draft.workspaceName}
              onChange={(e) =>
                setDraft({ ...draft, workspaceName: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1F3A] focus:border-[#079669] focus:outline-none focus:ring-2 focus:ring-[#079669]/20"
            />
          </div>
          <div>
            <label
              htmlFor="reviewer-name"
              className="block text-xs font-medium text-[#0B1F3A]"
            >
              Reviewer name
            </label>
            <input
              id="reviewer-name"
              type="text"
              value={draft.reviewerName}
              onChange={(e) =>
                setDraft({ ...draft, reviewerName: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0B1F3A] focus:border-[#079669] focus:outline-none focus:ring-2 focus:ring-[#079669]/20"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
            Backend API connection
          </h2>
          <p className="mt-1 text-xs text-[#69788B]">
            API keys remain strictly server-side in environment variables and are
            never stored in the browser.
          </p>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 rounded-lg border border-[#DCE3EC] p-3.5 cursor-pointer hover:bg-[#F8FAFC]">
            <input
              type="radio"
              name="backendMode"
              checked={draft.backendMode === 'integrated'}
              onChange={() => setDraft({ ...draft, backendMode: 'integrated' })}
              className="mt-0.5 text-[#079669] focus:ring-[#079669]"
            />
            <div>
              <div className="text-sm font-medium text-[#0B1F3A]">
                Integrated Backend (Default)
              </div>
              <div className="text-xs text-[#4E5D70]">
                Uses the built-in Express server at <code className="font-mono">/api</code>{' '}
                running on the same origin with structured Gemini analysis.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-[#DCE3EC] p-3.5 cursor-pointer hover:bg-[#F8FAFC]">
            <input
              type="radio"
              name="backendMode"
              checked={draft.backendMode === 'custom'}
              onChange={() => setDraft({ ...draft, backendMode: 'custom' })}
              className="mt-0.5 text-[#079669] focus:ring-[#079669]"
            />
            <div className="w-full">
              <div className="text-sm font-medium text-[#0B1F3A]">
                Custom FastAPI Backend URL
              </div>
              <div className="text-xs text-[#4E5D70]">
                Connect to the standalone Python FastAPI server (
                <code className="font-mono">backend/main.py</code>).
              </div>
              {draft.backendMode === 'custom' && (
                <input
                  type="url"
                  value={draft.customBackendUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, customBackendUrl: e.target.value })
                  }
                  placeholder="http://localhost:8000"
                  className="mt-2.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-xs text-[#0B1F3A] focus:border-[#079669] focus:outline-none focus:ring-2 focus:ring-[#079669]/20"
                />
              )}
            </div>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={checking}
            onClick={handleTestConnection}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] transition-colors hover:bg-[#F3F6F9] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`}
            />
            Check /api/health
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-[#079669] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#057A55] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Settings
          </button>
        </div>

        {health && (
          <div
            className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
              health.status === 'ok'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
            }`}
          >
            {health.status === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#079669]" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            )}
            <div>
              {health.status === 'ok' ? (
                <>
                  <div className="font-semibold">
                    Connected to {health.service} backend
                  </div>
                  <div className="mt-0.5">
                    Model: {health.model || 'Configured'} · API key:{' '}
                    {health.apiConfigured ? 'Configured on server' : 'Not detected'}
                  </div>
                </>
              ) : (
                <div className="font-medium">
                  {health.message || 'Backend connection failed.'}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#DCE3EC] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
              Saved analyses
            </h2>
            <p className="mt-0.5 text-xs text-[#69788B]">
              {analysisCount} saved{' '}
              {analysisCount === 1 ? 'analysis' : 'analyses'} stored locally in this
              browser.
            </p>
          </div>
          {!confirmClear ? (
            <button
              type="button"
              disabled={analysisCount === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium text-[#4E5D70] hover:bg-[#F3F6F9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllAnalyses();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
