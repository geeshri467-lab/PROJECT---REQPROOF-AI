import type { AnalysisRecord, AppSettings, HealthResponse } from '../types';

function resolveBaseUrl(settings: AppSettings): string {
  if (settings.backendMode === 'custom' && settings.customBackendUrl.trim()) {
    return settings.customBackendUrl.trim().replace(/\/+$/, '');
  }
  return '';
}

function getConnectionErrorMessage(settings: AppSettings): string {
  if (settings.backendMode === 'custom') {
    return 'Cannot connect to the ReqProof AI backend server. Make sure FastAPI is running on port 8000.';
  }
  return 'Cannot connect to the ReqProof AI backend server. Please confirm the server is running and try again.';
}

export async function checkBackendHealth(
  settings: AppSettings
): Promise<HealthResponse> {
  const baseUrl = resolveBaseUrl(settings);
  try {
    const response = await fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return {
        status: 'error',
        service: 'ReqProof AI',
        timestamp: new Date().toISOString(),
        message: `Backend returned HTTP ${response.status}.`,
      };
    }
    const data = (await response.json()) as HealthResponse;
    return {
      ...data,
      status: data.status === 'ok' ? 'ok' : 'error',
    };
  } catch {
    return {
      status: 'error',
      service: 'ReqProof AI',
      timestamp: new Date().toISOString(),
      message: getConnectionErrorMessage(settings),
    };
  }
}

export async function analyzeProjectRequest(
  payload: { requestText: string; projectTitle?: string },
  settings: AppSettings
): Promise<AnalysisRecord> {
  const baseUrl = resolveBaseUrl(settings);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(getConnectionErrorMessage(settings));
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new Error(
      'Received an invalid JSON response from the backend server. Please retry the analysis.'
    );
  }

  if (!response.ok) {
    const detail =
      typeof body?.error === 'string'
        ? body.error
        : typeof body?.detail === 'string'
          ? body.detail
          : `Analysis request failed (HTTP ${response.status}).`;
    throw new Error(detail);
  }

  if (
    !body ||
    !Array.isArray(body.confirmedRequirements) ||
    !Array.isArray(body.ambiguousWording) ||
    !Array.isArray(body.missingDecisions) ||
    typeof body.draftBrief !== 'string'
  ) {
    throw new Error(
      'The backend returned an incomplete analysis payload. Please retry.'
    );
  }

  return body as unknown as AnalysisRecord;
}
