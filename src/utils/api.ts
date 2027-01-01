import {
  AdminUser,
  GrievanceCategory,
  PortalState,
} from '../data/types';
import type { CloudinarySubfolder } from './uploadLimits';

export type BackendMode = 'mongodb' | 'supabase' | 'preview';

export interface AuthStatusResponse {
  mode: BackendMode;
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
): Promise<{ token: string; user: AdminUser; mode: BackendMode }> {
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
): Promise<{ token: string; user: AdminUser; mode: BackendMode }> {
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
  mode: BackendMode;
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
  mode: BackendMode;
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

export interface StorageStatusResponse {
  cloudinaryConfigured: boolean;
  cloudinaryMode?: 'unsigned' | 'signed' | 'none';
  cloudinaryProjectFolder?: string | null;
  cloudinarySubfolders?: readonly string[];
  mongoDbConfigured?: boolean;
  supabaseDbConfigured?: boolean;
  supabaseStorageConfigured: boolean;
  supabaseBucket: string;
  localUploadCount: number;
  unmigratedDbCount: number;
}

export interface MigrationResult {
  uploadedCount: number;
  updatedGalleryCount: number;
  updatedWorksCount: number;
  skippedCount: number;
  folders?: { gallery: string; works: string };
  failed: { url: string; reason: string }[];
}

export async function fetchAdminStorageStatus(token: string): Promise<StorageStatusResponse> {
  const res = await fetch('/api/admin/storage/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function migrateImagesToCloudinary(token: string): Promise<MigrationResult> {
  const res = await fetch('/api/admin/storage/migrate-images', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function exportPortalBackup(
  token: string
): Promise<{ exportedAt: string; mode: BackendMode; data: PortalState }> {
  const res = await fetch('/api/admin/export-data', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function importPortalBackup(
  token: string,
  payload: unknown
): Promise<{ ok: boolean; mode: BackendMode; counts: Record<string, number> }> {
  const res = await fetch('/api/admin/import-data', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function adminUploadFile(
  token: string,
  kind: 'image' | 'document',
  file: File,
  folder?: CloudinarySubfolder
): Promise<{
  url: string;
  provider?: 'cloudinary' | 'supabase' | 'local';
  folder?: string;
  filename: string;
  mimeType: string;
  size: number;
}> {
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
      ...(kind === 'image' && folder ? { folder } : {}),
    }),
  });
  return parseJson(res);
}
