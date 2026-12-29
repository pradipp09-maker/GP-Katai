import {
  AdminUser,
  GrievanceCategory,
  PortalState,
} from '../data/types';

export interface AuthStatusResponse {
  mode: 'supabase' | 'preview';
  previewClaimed: boolean;
}

export interface TrackResult {
  kind: 'application' | 'grievance';
  record: Record<string, string>;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Request failed.');
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const res = await fetch('/api/auth/status');
  return parseJson<AuthStatusResponse>(res);
}

export async function setupPreviewAdmin(
  email: string,
  password: string,
  displayName?: string
): Promise<{ token: string; user: AdminUser; mode: 'preview' }> {
  const res = await fetch('/api/auth/setup-preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName }),
  });
  return parseJson(res);
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; user: AdminUser; mode: 'supabase' | 'preview' }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

export async function fetchPublicPortal(): Promise<{
  mode: 'supabase' | 'preview';
  data: PortalState;
}> {
  const res = await fetch('/api/portal');
  return parseJson(res);
}

export async function trackRequestById(id: string): Promise<TrackResult> {
  const res = await fetch(`/api/track/${encodeURIComponent(id.trim())}`);
  return parseJson<TrackResult>(res);
}

export async function submitCitizenApplication(payload: {
  serviceName: string;
  applicantName: string;
  mobile: string;
  wardNo: string;
  notes: string;
}): Promise<{ application: { id: string; serviceName: string; applicantName: string; wardNo: string; notes: string; submittedDate: string; status: string } }> {
  const res = await fetch('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function submitCitizenGrievance(payload: {
  category: GrievanceCategory;
  wardNo: string;
  citizenName: string;
  mobile: string;
  description: string;
}): Promise<{ grievance: { id: string; category: string; wardNo: string; citizenName: string; description: string; submittedDate: string; status: string } }> {
  const res = await fetch('/api/grievances', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchAdminOverview(token: string): Promise<{
  mode: 'supabase' | 'preview';
  user: AdminUser;
  data: PortalState;
}> {
  const res = await fetch('/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function adminSaveSite(
  token: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; lastPublishedAt: string }> {
  const res = await fetch('/api/admin/site', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function adminCreateRecord<T>(
  token: string,
  collection: string,
  payload: Record<string, unknown>
): Promise<{ record: T }> {
  const res = await fetch(`/api/admin/records/${encodeURIComponent(collection)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function adminPatchRecord(
  token: string,
  collection: string,
  id: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `/api/admin/records/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  return parseJson(res);
}

export async function adminDeleteRecord(
  token: string,
  collection: string,
  id: string
): Promise<{ ok: boolean }> {
  const res = await fetch(
    `/api/admin/records/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return parseJson(res);
}

export async function adminPublishAll(token: string): Promise<{ ok: boolean; lastPublishedAt: string }> {
  const res = await fetch('/api/admin/publish-all', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function adminResetPreview(token: string): Promise<{ ok: boolean; data: PortalState }> {
  const res = await fetch('/api/admin/reset', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function adminUploadFile(
  token: string,
  kind: 'image' | 'document',
  file: File
): Promise<{ url: string; filename: string; mimeType: string; size: number }> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      kind,
      filename: file.name,
      mimeType: file.type || (kind === 'image' ? 'image/jpeg' : 'application/pdf'),
      dataBase64,
    }),
  });
  return parseJson(res);
}
