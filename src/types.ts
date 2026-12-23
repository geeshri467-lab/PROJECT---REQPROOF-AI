export type ViewId =
  | 'dashboard'
  | 'analyze'
  | 'results'
  | 'about'
  | 'settings';

export type DeliverableStatus =
  | 'Confirmed basis'
  | 'Pending confirmation'
  | 'Suggestion only';

export interface ConfirmedRequirement {
  id: string;
  description: string;
  evidenceQuote: string;
  supportingEvidence: string;
  evidenceVerified: boolean;
}

export interface AmbiguousWording {
  id: string;
  originalWording: string;
  explanation: string;
  whyClarificationNeeded: string;
}

export interface MissingDecision {
  id: string;
  topic: string;
  description: string;
  status: 'Open decision';
}

export interface AssumptionSuggestion {
  id: string;
  suggestion: string;
  rationale: string;
  classification: 'Suggestion only — not confirmed';
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  whyItMatters: string;
  relatedItem: string;
}

export interface DeliverableItem {
  id: string;
  name: string;
  description: string;
  evidenceOrReason: string;
  status: DeliverableStatus;
  reviewed: boolean;
}

export interface AnalysisSummaryCounts {
  confirmed: number;
  ambiguous: number;
  missing: number;
  assumptions: number;
  questions: number;
  deliverables: number;
}

export interface AnalysisRecord {
  id: string;
  projectTitle: string;
  originalRequest: string;
  createdAt: string;
  analysisStatus: 'Complete — Requires Client Review';
  modelUsed: string;
  overview: string;
  confirmedRequirements: ConfirmedRequirement[];
  ambiguousWording: AmbiguousWording[];
  missingDecisions: MissingDecision[];
  assumptionsAndSuggestions: AssumptionSuggestion[];
  clarificationQuestions: ClarificationQuestion[];
  deliverablesChecklist: DeliverableItem[];
  developerNotes: string[];
  draftBrief: string;
  counts: AnalysisSummaryCounts;
  verificationWarnings: string[];
}

export interface HealthResponse {
  status: 'ok' | 'error';
  service: string;
  model?: string;
  apiConfigured?: boolean;
  timestamp: string;
  message?: string;
}

export interface AppSettings {
  backendMode: 'integrated' | 'custom';
  customBackendUrl: string;
  workspaceName: string;
  reviewerName: string;
}

export const SAMPLE_REQUEST =
  'I want an online shopping website where users can view clothes and order them. It should be attractive and easy to use.';

export const DEFAULT_SETTINGS: AppSettings = {
  backendMode: 'integrated',
  customBackendUrl: 'http://localhost:8000',
  workspaceName: 'Client Intake Workspace',
  reviewerName: 'Elena Vance',
};
