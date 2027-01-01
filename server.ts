import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Db } from 'mongodb';
import { z } from 'zod';
import {
  MONGO_COLLECTION_MAP,
  addMongoAudit,
  classifyMongoError,
  createMongoAdmin,
  createMongoRecord,
  createMongoSession,
  deleteMongoRecord,
  deleteMongoSession,
  getLastMongoError,
  getMongoDb,
  hasMongoAdmin,
  hashPassword,
  importPortalBackupToMongo,
  isMongoConfigured,
  loadMongoPortalState,
  saveMongoSiteSettings,
  updateMongoRecord,
  verifyMongoAdmin,
  verifyMongoSession,
  verifyPassword,
} from './server/mongo.ts';
import { DEFAULT_PORTAL_STATE } from './src/data/defaultState.ts';
import {
  ALLOWED_CLOUDINARY_SUBFOLDERS,
  DEFAULT_CLOUDINARY_PROJECT_FOLDER,
  isAllowedCloudinarySubfolder,
  resolveCloudinaryFolder,
  sanitizeCloudinaryProjectFolder,
  UPLOAD_LIMITS,
  type CloudinarySubfolder,
} from './src/utils/uploadLimits.ts';
import type {
  ApplicationStatus,
  CitizenApplication,
  DevelopmentWork,
  EmployeeRecord,
  GalleryItem,
  GrievanceRecord,
  GrievanceStatus,
  MemberRecord,
  ModuleStatus,
  NoticeRecord,
  PortalState,
  ProgressTracker,
  SchemeBeneficiary,
  SeoSettings,
  SiteContent,
  TaxAccount,
  TenderRecord,
  VillageStats,
  WardRecord,
} from './src/data/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();
const SUPABASE_STORAGE_BUCKET = (process.env.SUPABASE_STORAGE_BUCKET || '').trim();
const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

type BackendMode = 'mongodb' | 'supabase' | 'preview';
const activeBackend: BackendMode = isMongoConfigured
  ? 'mongodb'
  : isSupabaseConfigured
    ? 'supabase'
    : 'preview';

interface CloudinaryConfig {
  mode: 'unsigned' | 'signed';
  cloudName: string;
  folder: string;
  uploadPreset?: string;
  apiKey?: string;
  apiSecret?: string;
}

function getCloudinaryConfig(): CloudinaryConfig | null {
  const folder = sanitizeCloudinaryProjectFolder(
    process.env.CLOUDINARY_FOLDER || DEFAULT_CLOUDINARY_PROJECT_FOLDER,
    DEFAULT_CLOUDINARY_PROJECT_FOLDER
  );

  const rawCloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const rawUploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (rawCloudName && rawUploadPreset) {
    return {
      mode: 'unsigned',
      cloudName: rawCloudName,
      folder,
      uploadPreset: rawUploadPreset,
    };
  }

  const rawApiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const rawApiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  if (rawCloudName && rawApiKey && rawApiSecret) {
    return {
      mode: 'signed',
      cloudName: rawCloudName,
      folder,
      apiKey: rawApiKey,
      apiSecret: rawApiSecret,
    };
  }

  const rawUrl = (process.env.CLOUDINARY_URL || '').trim();
  if (rawUrl.startsWith('cloudinary://')) {
    try {
      const parsed = new URL(rawUrl);
      const apiKey = decodeURIComponent(parsed.username);
      const apiSecret = decodeURIComponent(parsed.password);
      const cloudName = parsed.hostname;
      if (cloudName && apiKey && apiSecret) {
        return { mode: 'signed', cloudName, folder, apiKey, apiSecret };
      }
    } catch {
      return null;
    }
  }
  return null;
}

const isCloudinaryConfigured = () => Boolean(getCloudinaryConfig());

const supabaseAnon: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  : null;

function createUserSupabaseClient(accessToken: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

// In-memory preview store (used only when Supabase secrets are not yet configured)
let previewState: PortalState = structuredClone(DEFAULT_PORTAL_STATE);

interface PreviewAdminCredential {
  email: string;
  salt: string;
  hash: string;
  displayName: string;
  role: 'admin';
}

let previewAdmin: PreviewAdminCredential | null = null;
const previewSessions = new Map<string, { email: string; displayName: string; role: string; expiresAt: number }>();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function nowFormatted(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function todaySlash(): string {
  return new Date().toLocaleDateString('en-GB');
}

const UPLOADS_ROOT = process.env.VERCEL
  ? path.resolve('/tmp', 'uploads')
  : path.resolve(process.cwd(), 'uploads');
const UPLOAD_IMAGES_DIR = path.resolve(UPLOADS_ROOT, 'images');
const UPLOAD_DOCS_DIR = path.resolve(UPLOADS_ROOT, 'documents');
const SRC_ASSETS_IMAGES_DIR = path.resolve(process.cwd(), 'src', 'assets', 'images');
try {
  fs.mkdirSync(UPLOAD_IMAGES_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DOCS_DIR, { recursive: true });
} catch {
  // Ignore on read-only environments; real image uploads go directly to Cloudinary
}

function isCloudinaryUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('cloudinary.com');
  } catch {
    return false;
  }
}

function mimeFromFilePath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/jpeg';
}

function resolveLocalImagePath(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/images/')) {
    const rel = trimmed.slice('/uploads/images/'.length);
    const resolved = path.resolve(UPLOAD_IMAGES_DIR, rel);
    if (!resolved.startsWith(UPLOAD_IMAGES_DIR + path.sep)) return null;
    return fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : null;
  }
  if (trimmed.startsWith('/src/assets/images/')) {
    const rel = trimmed.slice('/src/assets/images/'.length);
    const resolved = path.resolve(SRC_ASSETS_IMAGES_DIR, rel);
    if (!resolved.startsWith(SRC_ASSETS_IMAGES_DIR + path.sep)) return null;
    return fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : null;
  }
  return null;
}

function listLocalUploadedImages(): { url: string; filePath: string; filename: string }[] {
  if (!fs.existsSync(UPLOAD_IMAGES_DIR)) return [];
  const entries = fs.readdirSync(UPLOAD_IMAGES_DIR, { withFileTypes: true });
  const results: { url: string; filePath: string; filename: string }[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) continue;
    const filePath = path.resolve(UPLOAD_IMAGES_DIR, entry.name);
    if (!filePath.startsWith(UPLOAD_IMAGES_DIR + path.sep)) continue;
    results.push({ url: `/uploads/images/${entry.name}`, filePath, filename: entry.name });
  }
  return results;
}

async function uploadImageToCloudinary(
  buffer: Buffer,
  publicIdBase: string,
  mimeType: string,
  filename: string,
  subfolder: CloudinarySubfolder = 'gallery'
): Promise<{ url: string; publicId: string; folder: string }> {
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    throw new Error('Cloudinary is not configured.');
  }
  const targetFolder = resolveCloudinaryFolder(cfg.folder, subfolder);
  const timestamp = Math.floor(Date.now() / 1000);
  const safePublicId = publicIdBase
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `photo-${timestamp}`;

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename);
  form.append('folder', targetFolder);

  if (cfg.mode === 'unsigned' && cfg.uploadPreset) {
    form.append('upload_preset', cfg.uploadPreset);
    form.append('public_id', safePublicId);
  } else if (cfg.apiKey && cfg.apiSecret) {
    const paramsToSign: Record<string, string> = {
      folder: targetFolder,
      overwrite: 'false',
      public_id: safePublicId,
      timestamp: String(timestamp),
    };
    const signaturePayload =
      Object.keys(paramsToSign)
        .sort()
        .map((key) => `${key}=${paramsToSign[key]}`)
        .join('&') + cfg.apiSecret;
    const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

    form.append('api_key', cfg.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('public_id', safePublicId);
    form.append('overwrite', 'false');
    form.append('signature', signature);
  } else {
    throw new Error('Cloudinary configuration is incomplete.');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: form });
  const payload = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!response.ok || !payload.secure_url) {
    throw new Error(payload.error?.message || 'Cloudinary upload failed.');
  }
  return {
    url: payload.secure_url,
    publicId: payload.public_id || `${targetFolder}/${safePublicId}`,
    folder: targetFolder,
  };
}

async function uploadDocumentToSupabase(
  client: SupabaseClient,
  buffer: Buffer,
  storedName: string,
  mimeType: string
): Promise<{ url: string; storagePath: string }> {
  const storagePath = `documents/${storedName}`;
  const { error } = await client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });
  if (error) {
    throw new Error(
      `Supabase Storage upload failed for bucket "${SUPABASE_STORAGE_BUCKET}": ${error.message}`
    );
  }
  const { data } = client.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(storagePath);
  return { url: data.publicUrl, storagePath };
}

function safeImageUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    // Reject invalid URLs below
  }
  return '/src/assets/images/village_hero_1797666449871.jpg';
}

function safeDocumentUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    // Reject invalid URLs
  }
  return undefined;
}

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const ALLOWED_DOC_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'text/plain': '.txt',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

function addPreviewAudit(action: string, detail: string, actor = 'Gramsevak (Admin)') {
  previewState.auditLogs = [
    {
      id: `log-${Date.now()}`,
      timestamp: nowFormatted(),
      actor,
      action,
      detail,
    },
    ...previewState.auditLogs,
  ].slice(0, 25);
}

async function addSupabaseAudit(
  client: SupabaseClient | undefined,
  action: string,
  detail: string,
  actor = 'Gramsevak (Admin)'
) {
  if (!client) return;
  await client.from('audit_logs').insert({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    timestamp: nowFormatted(),
    actor,
    action,
    detail,
  });
}

type SeedableCollection = 'gallery' | 'works' | 'wards' | 'members' | 'employees';

const SEEDABLE_TABLE_MAP: Record<SeedableCollection, string> = {
  gallery: 'gallery_items',
  works: 'development_works',
  wards: 'wards',
  members: 'members',
  employees: 'employees',
};

function readSeededMap(rawSeo: unknown): Partial<Record<SeedableCollection, boolean>> {
  if (!rawSeo || typeof rawSeo !== 'object') return {};
  const meta = (rawSeo as { __seeded?: unknown }).__seeded;
  if (!meta || typeof meta !== 'object') return {};
  return meta as Partial<Record<SeedableCollection, boolean>>;
}

function stripSeoMeta(rawSeo: unknown, fallback: SeoSettings): SeoSettings {
  if (!rawSeo || typeof rawSeo !== 'object') return fallback;
  const copy = { ...(rawSeo as Record<string, unknown>) };
  delete copy.__seeded;
  return {
    metaTitleMr: String(copy.metaTitleMr || fallback.metaTitleMr),
    metaTitleEn: String(copy.metaTitleEn || fallback.metaTitleEn),
    metaDescription: String(copy.metaDescription || fallback.metaDescription),
  };
}

function mergeWithDefaults<T extends { id: string }>(
  dbRows: T[],
  defaultRows: T[],
  isSeeded: boolean
): T[] {
  if (isSeeded) return dbRows;
  if (dbRows.length === 0) return defaultRows;
  const existingIds = new Set(dbRows.map((row) => row.id));
  const missingDefaults = defaultRows.filter((row) => !existingIds.has(row.id));
  return [...dbRows, ...missingDefaults];
}

function getDefaultRowsForSupabase(collection: SeedableCollection): Record<string, unknown>[] {
  if (collection === 'gallery') {
    return DEFAULT_PORTAL_STATE.gallery.map((item) => ({
      id: item.id,
      title_mr: item.titleMr,
      title_en: item.titleEn,
      category: item.category,
      image_url: item.imageUrl,
      caption: item.caption,
      event_date: item.eventDate,
    }));
  }
  if (collection === 'works') {
    return DEFAULT_PORTAL_STATE.works.map((work) => ({
      id: work.id,
      title_mr: work.titleMr,
      title_en: work.titleEn,
      category: work.category,
      fund_source: work.fundSource,
      status: work.status,
      detail_line: work.detailLine,
      image_url: work.imageUrl,
      image_alt: work.imageAlt,
    }));
  }
  if (collection === 'wards') {
    return DEFAULT_PORTAL_STATE.wards.map((ward) => ({
      id: ward.id,
      ward_no: ward.wardNo,
      ward_no_mr: ward.wardNoMr,
      area: ward.area,
      member_name: ward.memberName,
      population: ward.population,
      contact: ward.contact,
    }));
  }
  if (collection === 'members') {
    return DEFAULT_PORTAL_STATE.members.map((member) => ({
      id: member.id,
      name: member.name,
      role: member.role,
      role_mr: member.roleMr,
      ward: member.ward,
      contact: member.contact,
      email: member.email,
      has_portrait: Boolean(member.hasPortrait),
    }));
  }
  return DEFAULT_PORTAL_STATE.employees.map((emp) => ({
    id: emp.id,
    name: emp.name,
    designation: emp.designation,
    designation_mr: emp.designationMr,
    mobile: emp.mobile,
    email: emp.email,
  }));
}

async function ensureCollectionSeeded(
  client: SupabaseClient,
  collection: SeedableCollection
): Promise<void> {
  const settingsRes = await client
    .from('site_settings')
    .select('content, stats, seo, last_published_at, has_unpublished_draft')
    .eq('id', 1)
    .maybeSingle();

  const currentSeo = (settingsRes.data?.seo as Record<string, unknown> | undefined) || {};
  const seeded = readSeededMap(currentSeo);
  if (seeded[collection]) return;

  const tableName = SEEDABLE_TABLE_MAP[collection];
  const defaultRows = getDefaultRowsForSupabase(collection);
  if (defaultRows.length > 0) {
    const { error: seedError } = await client
      .from(tableName)
      .upsert(defaultRows, { onConflict: 'id', ignoreDuplicates: true });
    if (seedError) throw seedError;
  }

  const nextSeo = {
    ...DEFAULT_PORTAL_STATE.seo,
    ...currentSeo,
    __seeded: {
      ...seeded,
      [collection]: true,
    },
  };

  const { error: settingsError } = await client.from('site_settings').upsert({
    id: 1,
    content: settingsRes.data?.content || DEFAULT_PORTAL_STATE.content,
    stats: settingsRes.data?.stats || DEFAULT_PORTAL_STATE.stats,
    seo: nextSeo,
    last_published_at: settingsRes.data?.last_published_at || DEFAULT_PORTAL_STATE.lastPublishedAt,
    has_unpublished_draft: Boolean(settingsRes.data?.has_unpublished_draft),
    updated_at: new Date().toISOString(),
  });
  if (settingsError) throw settingsError;
}

// Convert snake_case DB rows to camelCase app objects
async function loadSupabasePortalState(
  client: SupabaseClient,
  includePrivate: boolean
): Promise<PortalState> {
  const [
    settingsRes,
    progressRes,
    galleryRes,
    wardsRes,
    membersRes,
    employeesRes,
    worksRes,
    noticesRes,
    beneficiariesRes,
    tendersRes,
    modulesRes,
    logsRes,
    appsRes,
    grievancesRes,
    taxRes,
  ] = await Promise.all([
    client.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    client.from('progress_trackers').select('*').order('sort_order', { ascending: true }),
    client.from('gallery_items').select('*').order('created_at', { ascending: false }),
    client.from('wards').select('*').order('ward_no', { ascending: true }),
    client.from('members').select('*'),
    client.from('employees').select('*'),
    client.from('development_works').select('*'),
    client.from('notices').select('*').order('created_at', { ascending: false }),
    client.from('scheme_beneficiaries').select('*').order('created_at', { ascending: false }),
    client.from('tenders').select('*').order('created_at', { ascending: false }),
    includePrivate
      ? client.from('cms_modules').select('*')
      : Promise.resolve({ data: null, error: null }),
    includePrivate
      ? client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(25)
      : Promise.resolve({ data: null, error: null }),
    includePrivate
      ? client.from('citizen_applications').select('*').order('created_at', { ascending: false })
      : Promise.resolve({ data: null, error: null }),
    includePrivate
      ? client.from('grievances').select('*').order('created_at', { ascending: false })
      : Promise.resolve({ data: null, error: null }),
    includePrivate
      ? client.from('tax_accounts').select('*').order('house_no', { ascending: true })
      : Promise.resolve({ data: null, error: null }),
  ]);

  const base = DEFAULT_PORTAL_STATE;
  const s = settingsRes.data;
  const seeded = readSeededMap(s?.seo);

  const progressTrackers: ProgressTracker[] = progressRes.data?.length
    ? progressRes.data.map((r) => ({
      id: r.id,
      titleMr: r.title_mr,
      titleEn: r.title_en,
      covered: r.covered,
      total: r.total,
      unitLabel: r.unit_label,
      updatedDate: r.updated_date,
    }))
    : base.progressTrackers;

  const dbGallery: GalleryItem[] = (galleryRes.data || []).map((r) => ({
    id: r.id,
    titleMr: r.title_mr,
    titleEn: r.title_en,
    category: r.category,
    imageUrl: safeImageUrl(r.image_url),
    caption: r.caption,
    eventDate: r.event_date,
  }));
  const gallery: GalleryItem[] = mergeWithDefaults(dbGallery, base.gallery, Boolean(seeded.gallery));

  const dbWards: WardRecord[] = (wardsRes.data || []).map((r) => ({
    id: r.id,
    wardNo: r.ward_no,
    wardNoMr: r.ward_no_mr,
    area: r.area,
    memberName: r.member_name,
    population: r.population,
    contact: r.contact,
  }));
  const wards: WardRecord[] = mergeWithDefaults(dbWards, base.wards, Boolean(seeded.wards));

  const dbMembers: MemberRecord[] = (membersRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role,
    roleMr: r.role_mr,
    ward: r.ward,
    contact: r.contact,
    email: r.email,
    hasPortrait: r.has_portrait,
  }));
  const members: MemberRecord[] = mergeWithDefaults(dbMembers, base.members, Boolean(seeded.members));

  const dbEmployees = (employeesRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    designation: r.designation,
    designationMr: r.designation_mr,
    mobile: r.mobile,
    email: r.email,
  }));
  const employees = mergeWithDefaults(dbEmployees, base.employees, Boolean(seeded.employees));

  const dbWorks: DevelopmentWork[] = (worksRes.data || []).map((r) => ({
    id: r.id,
    titleMr: r.title_mr,
    titleEn: r.title_en,
    category: r.category,
    fundSource: r.fund_source,
    status: r.status,
    detailLine: r.detail_line,
    imageUrl: safeImageUrl(r.image_url),
    imageAlt: r.image_alt,
  }));
  const works: DevelopmentWork[] = mergeWithDefaults(dbWorks, base.works, Boolean(seeded.works));

  const notices: NoticeRecord[] = noticesRes.data?.length
    ? noticesRes.data.map((r) => ({
      id: r.id,
      type: r.type,
      typeMr: r.type_mr,
      titleMr: r.title_mr,
      titleEn: r.title_en,
      date: r.date,
      venueOrRef: r.venue_or_ref,
      actionLabel: r.action_label,
      summary: r.summary,
    }))
    : base.notices;

  const beneficiaries: SchemeBeneficiary[] = beneficiariesRes.data?.length
    ? beneficiariesRes.data.map((r) => ({
      id: r.id,
      schemeName: r.scheme_name,
      beneficiaryName: r.beneficiary_name,
      wardNo: r.ward_no,
      fiscalYear: r.fiscal_year,
      benefitLabel: r.benefit_label,
      status: r.status,
    }))
    : base.beneficiaries;

  const tenders: TenderRecord[] = tendersRes.data?.length
    ? tendersRes.data.map((r) => ({
      id: r.id,
      refNo: r.ref_no,
      titleMr: r.title_mr,
      titleEn: r.title_en,
      fundSource: r.fund_source,
      estimatedCost: r.estimated_cost,
      closingDate: r.closing_date,
      status: r.status,
      summary: r.summary,
    }))
    : base.tenders;

  return {
    content: (s?.content as SiteContent) || base.content,
    stats: (s?.stats as VillageStats) || base.stats,
    seo: stripSeoMeta(s?.seo, base.seo),
    lastPublishedAt: s?.last_published_at || base.lastPublishedAt,
    hasUnpublishedDraft: Boolean(s?.has_unpublished_draft),
    progressTrackers,
    gallery,
    wards,
    members,
    employees,
    works,
    notices,
    declarations: base.declarations,
    beneficiaries,
    tenders,
    taxAccounts: includePrivate
      ? (taxRes.data || []).map((r) => ({
        id: r.id,
        houseNo: r.house_no,
        wardNo: r.ward_no,
        ownerName: r.owner_name,
        propertyType: r.property_type,
        financialYear: r.financial_year,
        propertyTax: r.property_tax,
        waterTax: r.water_tax,
        sanitationCess: r.sanitation_cess,
        arrears: r.arrears,
        rebate: r.rebate,
        status: r.status,
        receiptNo: r.receipt_no || undefined,
        paidDate: r.paid_date || undefined,
      }))
      : [],
    applications: includePrivate
      ? (appsRes.data || []).map((r) => ({
        id: r.id,
        serviceName: r.service_name,
        applicantName: r.applicant_name,
        mobile: r.mobile,
        wardNo: r.ward_no,
        notes: r.notes,
        submittedDate: r.submitted_date,
        status: r.status,
      }))
      : [],
    grievances: includePrivate
      ? (grievancesRes.data || []).map((r) => ({
        id: r.id,
        category: r.category,
        wardNo: r.ward_no,
        citizenName: r.citizen_name,
        mobile: r.mobile,
        description: r.description,
        adminRemark: r.admin_remark,
        submittedDate: r.submitted_date,
        status: r.status,
      }))
      : [],
    modules: includePrivate && modulesRes.data?.length
      ? modulesRes.data.map((r) => ({
        id: r.id,
        title: r.title,
        languages: r.languages,
        status: r.status,
        actionLabel: r.action_label,
        targetTab: r.target_tab,
      }))
      : includePrivate
        ? base.modules
        : [],
    auditLogs: includePrivate && logsRes.data?.length
      ? logsRes.data.map((r) => ({
        id: r.id,
        timestamp: r.timestamp,
        actor: r.actor,
        action: r.action,
        detail: r.detail,
      }))
      : [],
  };
}

function sanitizePublicState(state: PortalState): PortalState {
  // Never expose private citizen phone numbers or raw queues to unauthenticated public reads
  return {
    ...state,
    taxAccounts: [],
    applications: [],
    grievances: [],
    auditLogs: [],
    modules: [],
  };
}

interface AuthedRequest extends Request {
  adminUser?: { email: string; displayName: string; role: string };
  adminClient?: SupabaseClient;
  mongoDb?: Db;
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }

  if (activeBackend === 'mongodb') {
    try {
      const db = await getMongoDb();
      const user = await verifyMongoSession(db, token);
      if (!user) {
        res.status(401).json({ error: 'Invalid or expired session.' });
        return;
      }
      req.adminUser = user;
      req.mongoDb = db;
      next();
      return;
    } catch (err) {
      console.error('MongoDB auth verification error:', err);
      res.status(500).json({ error: 'Authentication check failed.' });
      return;
    }
  }

  if (activeBackend === 'supabase') {
    try {
      const userClient = createUserSupabaseClient(token);
      const { data, error } = await userClient.auth.getUser(token);
      if (error || !data.user) {
        res.status(401).json({ error: 'Invalid or expired session.' });
        return;
      }
      const { data: profile, error: profileErr } = await userClient
        .from('admin_profiles')
        .select('email, display_name, role')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (profileErr || !profile) {
        res.status(403).json({ error: 'Your account is not authorized for CMS access.' });
        return;
      }
      req.adminUser = {
        email: profile.email,
        displayName: profile.display_name,
        role: profile.role,
      };
      req.adminClient = userClient;
      next();
      return;
    } catch (err) {
      console.error('Auth verification error:', err);
      res.status(500).json({ error: 'Authentication check failed.' });
      return;
    }
  }

  const session = previewSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    previewSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.adminUser = {
    email: session.email,
    displayName: session.displayName,
    role: session.role,
  };
  next();
}

// Validation schemas
const ApplicationSchema = z.object({
  serviceName: z.string().trim().min(2).max(160),
  applicantName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().min(7).max(24),
  wardNo: z.string().trim().min(1).max(40),
  notes: z.string().trim().max(600).optional(),
});

const GrievanceSchema = z.object({
  category: z.enum([
    'Water Supply',
    'Roads & Drainage',
    'Streetlights',
    'Sanitation',
    'Tax / Certificate',
    'General',
  ]),
  wardNo: z.string().trim().min(1).max(40),
  citizenName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().min(7).max(24),
  description: z.string().trim().min(10).max(1200),
});

const AuthSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  displayName: z.string().trim().min(2).max(80).optional(),
});

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '10mb' }));
  app.set('trust proxy', 1);
  app.use('/uploads', express.static(UPLOADS_ROOT, { maxAge: '1d', fallthrough: true }));

  // Safe non-secret health check
  app.get('/api/health', async (_req, res) => {
    if (activeBackend === 'mongodb') {
      try {
        await getMongoDb();
        res.json({ mode: 'mongodb', dbOk: true, cloudinaryConfigured: isCloudinaryConfigured() });
      } catch (err) {
        const hint = getLastMongoError() || classifyMongoError(err);
        res.status(503).json({
          mode: 'mongodb',
          dbOk: false,
          code: hint.code,
          reason: hint.message,
          cloudinaryConfigured: isCloudinaryConfigured(),
        });
      }
      return;
    }
    if (activeBackend === 'supabase' && supabaseAnon) {
      const { error } = await supabaseAnon.from('site_settings').select('id').limit(1);
      res.status(error ? 503 : 200).json({
        mode: 'supabase',
        dbOk: !error,
        cloudinaryConfigured: isCloudinaryConfigured(),
      });
      return;
    }
    res.json({ mode: 'preview', dbOk: true, cloudinaryConfigured: isCloudinaryConfigured() });
  });

  // Public auth status endpoint
  app.get('/api/auth/status', async (_req, res) => {
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        const claimed = await hasMongoAdmin(db);
        res.json({ mode: 'mongodb', previewClaimed: claimed });
        return;
      }
      res.json({
        mode: activeBackend,
        previewClaimed: activeBackend === 'supabase' ? false : Boolean(previewAdmin),
      });
    } catch (err) {
      console.error('Auth status error:', err);
      const hint = activeBackend === 'mongodb'
        ? (getLastMongoError() || classifyMongoError(err)).message
        : 'Unable to check authentication status.';
      res.status(500).json({ error: hint });
    }
  });

  // One-time admin setup (MongoDB first run or preview mode when Supabase is not active)
  app.post('/api/auth/setup-preview', async (req, res) => {
    if (activeBackend === 'supabase') {
      res.status(400).json({ error: 'Supabase Auth is active. Create admins inside Supabase.' });
      return;
    }
    const parsed = AuthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and password (minimum 6 characters).' });
      return;
    }
    const displayName = parsed.data.displayName || 'Gramsevak (Admin)';

    if (activeBackend === 'mongodb') {
      try {
        const db = await getMongoDb();
        const alreadyClaimed = await hasMongoAdmin(db);
        if (alreadyClaimed) {
          res.status(409).json({ error: 'Admin account has already been configured. Please sign in.' });
          return;
        }
        const user = await createMongoAdmin(db, parsed.data.email, parsed.data.password, displayName);
        const token = await createMongoSession(db, user);
        await addMongoAudit(db, 'Admin Initialized', `Created admin login for ${user.email}`, user.displayName);
        res.json({ token, user, mode: 'mongodb' });
        return;
      } catch (err) {
        console.error('MongoDB admin setup error:', err);
        res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to create admin login.' });
        return;
      }
    }

    if (previewAdmin) {
      res.status(409).json({ error: 'Admin account has already been configured. Please sign in.' });
      return;
    }
    const { salt, hash } = hashPassword(parsed.data.password);
    previewAdmin = {
      email: parsed.data.email.toLowerCase(),
      salt,
      hash,
      displayName,
      role: 'admin',
    };
    const token = crypto.randomBytes(32).toString('hex');
    previewSessions.set(token, {
      email: previewAdmin.email,
      displayName,
      role: 'admin',
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
    });
    res.json({
      token,
      user: { email: previewAdmin.email, displayName, role: 'admin' },
      mode: 'preview',
    });
  });

  // Admin login
  app.post('/api/auth/login', async (req, res) => {
    const parsed = AuthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    if (activeBackend === 'mongodb') {
      try {
        const db = await getMongoDb();
        const claimed = await hasMongoAdmin(db);
        if (!claimed) {
          res.status(403).json({ error: 'No admin account configured yet. Set up your admin login first.' });
          return;
        }
        const user = await verifyMongoAdmin(db, parsed.data.email, parsed.data.password);
        if (!user) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
        const token = await createMongoSession(db, user);
        res.json({ token, user, mode: 'mongodb' });
        return;
      } catch (err) {
        console.error('MongoDB login failed:', err);
        res.status(500).json({ error: 'Unable to sign in right now.' });
        return;
      }
    }

    if (activeBackend === 'supabase' && supabaseAnon) {
      try {
        const { data, error } = await supabaseAnon.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error || !data.session || !data.user) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
        const userClient = createUserSupabaseClient(data.session.access_token);
        const { data: profile } = await userClient
          .from('admin_profiles')
          .select('email, display_name, role')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (!profile) {
          res.status(403).json({ error: 'This user is not registered in admin_profiles.' });
          return;
        }
        res.json({
          token: data.session.access_token,
          user: {
            email: profile.email,
            displayName: profile.display_name,
            role: profile.role,
          },
          mode: 'supabase',
        });
        return;
      } catch (err) {
        console.error('Supabase login failed:', err);
        res.status(500).json({ error: 'Unable to sign in right now.' });
        return;
      }
    }

    if (!previewAdmin) {
      res.status(403).json({ error: 'No admin password claimed yet. Set up your admin login first.' });
      return;
    }
    const emailMatch = parsed.data.email.toLowerCase() === previewAdmin.email;
    const passMatch = verifyPassword(parsed.data.password, previewAdmin.salt, previewAdmin.hash);
    if (!emailMatch || !passMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    previewSessions.set(token, {
      email: previewAdmin.email,
      displayName: previewAdmin.displayName,
      role: previewAdmin.role,
      expiresAt: Date.now() + 8 * 60 * 60 * 1000,
    });
    res.json({
      token,
      user: {
        email: previewAdmin.email,
        displayName: previewAdmin.displayName,
        role: previewAdmin.role,
      },
      mode: 'preview',
    });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      if (activeBackend === 'mongodb') {
        try {
          const db = await getMongoDb();
          await deleteMongoSession(db, token);
        } catch {
          // Ignore logout cleanup failure
        }
      } else {
        previewSessions.delete(token);
      }
    }
    res.json({ ok: true });
  });

  // Public portal payload (sanitized, no private phone queues)
  app.get('/api/portal', async (_req, res) => {
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        const data = await loadMongoPortalState(db, false, safeImageUrl);
        res.json({ mode: 'mongodb', data: sanitizePublicState(data) });
        return;
      }
      if (activeBackend === 'supabase' && supabaseAnon) {
        const data = await loadSupabasePortalState(supabaseAnon, false);
        res.json({ mode: 'supabase', data });
        return;
      }
      res.json({ mode: 'preview', data: sanitizePublicState(previewState) });
    } catch (err) {
      console.error('Error loading public portal:', err);
      res.status(500).json({ error: 'Failed to load portal data.' });
    }
  });

  // Public tax dues lookup by House/Namuna 8 No. or Owner Name
  app.get('/api/tax-lookup', async (req, res) => {
    const rawQuery = String(req.query.q || '').trim().slice(0, 80);
    if (!rawQuery || rawQuery.length < 2) {
      res.status(400).json({ error: 'Enter at least 2 characters (House No. or Owner Name).' });
      return;
    }
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        const pattern = new RegExp(escapeRegex(rawQuery), 'i');
        const docs = await db
          .collection<TaxAccount & { _id?: string; createdAt?: number }>('tax_accounts')
          .find({
            $or: [{ houseNo: { $regex: pattern } }, { ownerName: { $regex: pattern } }],
          })
          .limit(30)
          .toArray();
        const results: TaxAccount[] = docs.map((d) => {
          const { _id: _omitId, createdAt: _omitCreated, ...rest } = d;
          return rest;
        });
        res.json({ results });
        return;
      }
      if (activeBackend === 'supabase' && supabaseAnon) {
        // Strip PostgREST filter syntax delimiters and require non-empty sanitized search
        const sanitized = rawQuery.replace(/[%_,().*]/g, '').trim();
        if (sanitized.length < 2) {
          res.json({ results: [] });
          return;
        }
        const { data, error } = await supabaseAnon.rpc('lookup_tax_accounts', {
          search_term: sanitized,
        });
        if (error) throw error;
        type TaxAccountRow = {
          id: string;
          house_no: string;
          ward_no: string;
          owner_name: string;
          property_type: string;
          financial_year: string;
          property_tax: number;
          water_tax: number;
          sanitation_cess: number;
          arrears: number;
          rebate: number;
          status: 'Paid' | 'Due';
          receipt_no: string | null;
          paid_date: string | null;
        };
        const results: TaxAccount[] = ((data || []) as TaxAccountRow[]).map((r) => ({
          id: r.id,
          houseNo: r.house_no,
          wardNo: r.ward_no,
          ownerName: r.owner_name,
          propertyType: r.property_type,
          financialYear: r.financial_year,
          propertyTax: r.property_tax,
          waterTax: r.water_tax,
          sanitationCess: r.sanitation_cess,
          arrears: r.arrears,
          rebate: r.rebate,
          status: r.status,
          receiptNo: r.receipt_no || undefined,
          paidDate: r.paid_date || undefined,
        }));
        res.json({ results });
        return;
      }
      const lower = rawQuery.toLowerCase();
      const results = previewState.taxAccounts.filter(
        (t) =>
          t.houseNo.toLowerCase().includes(lower) ||
          t.ownerName.toLowerCase().includes(lower)
      );
      res.json({ results });
    } catch (err) {
      console.error('Tax lookup error:', err);
      res.status(500).json({ error: 'Unable to query tax records right now.' });
    }
  });

  // Public status tracking by exact tracking ID (masks personal phone number)
  app.get('/api/track/:id', async (req, res) => {
    const id = String(req.params.id || '').trim().toUpperCase();
    if (!id || id.length < 4 || id.length > 32) {
      res.status(400).json({ error: 'Invalid tracking ID.' });
      return;
    }
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        const idPattern = new RegExp(`^${escapeRegex(id)}$`, 'i');
        if (id.startsWith('GRV-')) {
          const grv = await db
            .collection<GrievanceRecord & { _id?: string; createdAt?: number }>('grievances')
            .findOne({ _id: { $regex: idPattern } } as never);
          if (!grv) {
            res.status(404).json({ error: 'Grievance ID not found.' });
            return;
          }
          const { mobile: _masked, _id: _omitId, createdAt: _omitCreated, ...safeGrv } = grv;
          res.json({ kind: 'grievance', record: safeGrv });
          return;
        }
        const appRec = await db
          .collection<CitizenApplication & { _id?: string; createdAt?: number }>('applications')
          .findOne({ _id: { $regex: idPattern } } as never);
        if (!appRec) {
          res.status(404).json({ error: 'Application ID not found.' });
          return;
        }
        const { mobile: _masked, _id: _omitId, createdAt: _omitCreated, ...safeApp } = appRec;
        res.json({ kind: 'application', record: safeApp });
        return;
      }
      if (activeBackend === 'supabase' && supabaseAnon) {
        const { data, error } = await supabaseAnon.rpc('track_citizen_request', {
          tracking_id: id,
        });
        if (error) throw error;
        if (!data) {
          res.status(404).json({
            error: id.startsWith('GRV-') ? 'Grievance ID not found.' : 'Application ID not found.',
          });
          return;
        }
        res.json(data);
        return;
      }
      if (id.startsWith('GRV-')) {
        const grv = previewState.grievances.find((g) => g.id.toUpperCase() === id);
        if (!grv) {
          res.status(404).json({ error: 'Grievance ID not found.' });
          return;
        }
        const { mobile: _masked, ...safeGrv } = grv;
        res.json({ kind: 'grievance', record: safeGrv });
        return;
      }
      const appRec = previewState.applications.find((a) => a.id.toUpperCase() === id);
      if (!appRec) {
        res.status(404).json({ error: 'Application ID not found.' });
        return;
      }
      const { mobile: _masked, ...safeApp } = appRec;
      res.json({ kind: 'application', record: safeApp });
    } catch (err) {
      console.error('Track lookup error:', err);
      res.status(500).json({ error: 'Unable to check status right now.' });
    }
  });

  // Public citizen certificate submission
  app.post('/api/applications', async (req, res) => {
    const parsed = ApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required application fields.' });
      return;
    }
    const newApp: CitizenApplication = {
      id: `KGP-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      serviceName: parsed.data.serviceName,
      applicantName: parsed.data.applicantName,
      mobile: parsed.data.mobile,
      wardNo: parsed.data.wardNo,
      notes: parsed.data.notes || 'Online portal request submitted.',
      submittedDate: todaySlash(),
      status: 'Submitted',
    };
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        await createMongoRecord(db, 'applications', newApp);
        await addMongoAudit(db, 'New Citizen Request', `${newApp.id} — ${newApp.serviceName}`, 'Public Portal');
      } else if (activeBackend === 'supabase' && supabaseAnon) {
        const { error } = await supabaseAnon.from('citizen_applications').insert({
          id: newApp.id,
          service_name: newApp.serviceName,
          applicant_name: newApp.applicantName,
          mobile: newApp.mobile,
          ward_no: newApp.wardNo,
          notes: newApp.notes,
          submitted_date: newApp.submittedDate,
          status: 'Submitted',
        });
        if (error) throw error;
      } else {
        previewState.applications = [newApp, ...previewState.applications];
        addPreviewAudit('New Citizen Request', `${newApp.id} — ${newApp.serviceName}`, 'Public Portal');
      }
      const { mobile: _m, ...safeRecord } = newApp;
      res.status(201).json({ application: safeRecord });
    } catch (err) {
      console.error('Application submission error:', err);
      res.status(500).json({ error: 'Unable to submit application right now.' });
    }
  });

  // Public citizen grievance / feedback submission
  app.post('/api/grievances', async (req, res) => {
    const parsed = GrievanceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide your name, phone, ward, and at least 10 characters describing the issue.' });
      return;
    }
    const newGrv: GrievanceRecord = {
      id: `GRV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      category: parsed.data.category,
      wardNo: parsed.data.wardNo,
      citizenName: parsed.data.citizenName,
      mobile: parsed.data.mobile,
      description: parsed.data.description,
      adminRemark: '',
      submittedDate: todaySlash(),
      status: 'Submitted',
    };
    try {
      if (activeBackend === 'mongodb') {
        const db = await getMongoDb();
        await createMongoRecord(db, 'grievances', newGrv);
        await addMongoAudit(db, 'New Grievance Logged', `${newGrv.id} (${newGrv.category})`, 'Public Portal');
      } else if (activeBackend === 'supabase' && supabaseAnon) {
        const { error } = await supabaseAnon.from('grievances').insert({
          id: newGrv.id,
          category: newGrv.category,
          ward_no: newGrv.wardNo,
          citizen_name: newGrv.citizenName,
          mobile: newGrv.mobile,
          description: newGrv.description,
          admin_remark: '',
          submitted_date: newGrv.submittedDate,
          status: 'Submitted',
        });
        if (error) throw error;
      } else {
        previewState.grievances = [newGrv, ...previewState.grievances];
        addPreviewAudit('New Grievance Logged', `${newGrv.id} (${newGrv.category})`, 'Public Portal');
      }
      const { mobile: _m, ...safeRecord } = newGrv;
      res.status(201).json({ grievance: safeRecord });
    } catch (err) {
      console.error('Grievance submission error:', err);
      res.status(500).json({ error: 'Unable to submit grievance right now.' });
    }
  });

  // =========================================================================
  // Protected Admin CMS Endpoints (Bearer JWT + role verification required)
  // =========================================================================
  app.get('/api/admin/overview', requireAdmin, async (req: AuthedRequest, res) => {
    try {
      if (activeBackend === 'mongodb' && req.mongoDb) {
        const data = await loadMongoPortalState(req.mongoDb, true, safeImageUrl);
        res.json({ mode: 'mongodb', user: req.adminUser, data });
        return;
      }
      if (activeBackend === 'supabase' && req.adminClient) {
        const data = await loadSupabasePortalState(req.adminClient, true);
        res.json({ mode: 'supabase', user: req.adminUser, data });
        return;
      }
      res.json({ mode: 'preview', user: req.adminUser, data: previewState });
    } catch (err) {
      console.error('Admin overview error:', err);
      res.status(500).json({ error: 'Failed to load admin overview.' });
    }
  });

  app.put('/api/admin/site', requireAdmin, async (req: AuthedRequest, res) => {
    const { content, stats, seo, hasUnpublishedDraft, actionLabel, detail } = req.body as {
      content?: SiteContent;
      stats?: VillageStats;
      seo?: SeoSettings;
      hasUnpublishedDraft?: boolean;
      actionLabel?: string;
      detail?: string;
    };
    const publishedAt = hasUnpublishedDraft ? undefined : nowFormatted();
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    try {
      if (activeBackend === 'mongodb' && req.mongoDb) {
        const lastPublishedAt = await saveMongoSiteSettings(req.mongoDb, {
          content,
          stats,
          seo,
          hasUnpublishedDraft,
          lastPublishedAt: publishedAt,
        });
        await addMongoAudit(
          req.mongoDb,
          actionLabel || 'Updated Site Settings',
          detail || 'Saved portal configuration.',
          actor
        );
        res.json({ ok: true, lastPublishedAt });
        return;
      }
      if (activeBackend === 'supabase' && req.adminClient) {
        const current = await req.adminClient.from('site_settings').select('*').eq('id', 1).maybeSingle();
        const existingSeeded = readSeededMap(current.data?.seo);
        const baseSeo = seo || stripSeoMeta(current.data?.seo, DEFAULT_PORTAL_STATE.seo);
        const nextSeo =
          Object.keys(existingSeeded).length > 0
            ? { ...baseSeo, __seeded: existingSeeded }
            : baseSeo;
        const nextRow = {
          id: 1,
          content: content || current.data?.content || DEFAULT_PORTAL_STATE.content,
          stats: stats || current.data?.stats || DEFAULT_PORTAL_STATE.stats,
          seo: nextSeo,
          last_published_at: publishedAt || current.data?.last_published_at || nowFormatted(),
          has_unpublished_draft: Boolean(hasUnpublishedDraft),
          updated_at: new Date().toISOString(),
        };
        const { error } = await req.adminClient.from('site_settings').upsert(nextRow);
        if (error) throw error;
        await addSupabaseAudit(req.adminClient, actionLabel || 'Updated Site Settings', detail || 'Saved portal configuration.', actor);
        res.json({ ok: true, lastPublishedAt: nextRow.last_published_at });
        return;
      }

      if (content) previewState.content = content;
      if (stats) previewState.stats = stats;
      if (seo) previewState.seo = seo;
      if (typeof hasUnpublishedDraft === 'boolean') previewState.hasUnpublishedDraft = hasUnpublishedDraft;
      if (publishedAt) previewState.lastPublishedAt = publishedAt;
      addPreviewAudit(actionLabel || 'Updated Site Settings', detail || 'Saved portal configuration.', actor);
      res.json({ ok: true, lastPublishedAt: previewState.lastPublishedAt });
    } catch (err) {
      console.error('Admin site update error:', err);
      res.status(500).json({ error: 'Failed to save site settings.' });
    }
  });

  // Protected Admin storage status check (booleans & counts only — never secrets)
  app.get('/api/admin/storage/status', requireAdmin, async (req: AuthedRequest, res) => {
    try {
      const localFiles = listLocalUploadedImages();
      let galleryUrls: string[] = [];
      let workUrls: string[] = [];

      if (activeBackend === 'mongodb' && req.mongoDb) {
        const portal = await loadMongoPortalState(req.mongoDb, false, safeImageUrl);
        galleryUrls = portal.gallery.map((g) => g.imageUrl);
        workUrls = portal.works.map((w) => w.imageUrl);
      } else if (activeBackend === 'supabase' && req.adminClient) {
        const portal = await loadSupabasePortalState(req.adminClient, false);
        galleryUrls = portal.gallery.map((g) => g.imageUrl);
        workUrls = portal.works.map((w) => w.imageUrl);
      } else {
        galleryUrls = previewState.gallery.map((g) => g.imageUrl);
        workUrls = previewState.works.map((w) => w.imageUrl);
      }

      const dbLocalUrls = new Set<string>();
      for (const url of [...galleryUrls, ...workUrls]) {
        if (!isCloudinaryUrl(url) && resolveLocalImagePath(url)) {
          dbLocalUrls.add(url);
        }
      }

      const cfg = getCloudinaryConfig();
      res.json({
        cloudinaryConfigured: Boolean(cfg),
        cloudinaryMode: cfg?.mode || 'none',
        cloudinaryProjectFolder: cfg?.folder || null,
        cloudinarySubfolders: ALLOWED_CLOUDINARY_SUBFOLDERS,
        mongoDbConfigured: activeBackend === 'mongodb',
        supabaseDbConfigured: activeBackend === 'supabase',
        supabaseStorageConfigured: Boolean(activeBackend === 'supabase' && SUPABASE_STORAGE_BUCKET),
        supabaseBucket: SUPABASE_STORAGE_BUCKET,
        localUploadCount: localFiles.length,
        unmigratedDbCount: dbLocalUrls.size,
      });
    } catch (err) {
      console.error('Storage status error:', err);
      res.status(500).json({ error: 'Unable to check storage status.' });
    }
  });

  // Protected one-click migration: upload all existing local images to Cloudinary & update DB URLs
  app.post('/api/admin/storage/migrate-images', requireAdmin, async (req: AuthedRequest, res) => {
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';
    if (!isCloudinaryConfigured()) {
      res.status(400).json({
        error:
          'Cloudinary credentials are not set yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, and CLOUDINARY_FOLDER in environment secrets.',
      });
      return;
    }

    try {
      if (activeBackend === 'supabase' && req.adminClient) {
        await ensureCollectionSeeded(req.adminClient, 'gallery');
        await ensureCollectionSeeded(req.adminClient, 'works');
      }

      const mongoPortal =
        activeBackend === 'mongodb' && req.mongoDb
          ? await loadMongoPortalState(req.mongoDb, false, (u) => u)
          : null;

      const galleryItems =
        activeBackend === 'mongodb' && mongoPortal
          ? mongoPortal.gallery.map((g) => ({ id: g.id, image_url: g.imageUrl }))
          : activeBackend === 'supabase' && req.adminClient
            ? (await req.adminClient.from('gallery_items').select('id, image_url')).data || []
            : previewState.gallery.map((g) => ({ id: g.id, image_url: g.imageUrl }));

      const workItems =
        activeBackend === 'mongodb' && mongoPortal
          ? mongoPortal.works.map((w) => ({ id: w.id, image_url: w.imageUrl }))
          : activeBackend === 'supabase' && req.adminClient
            ? (await req.adminClient.from('development_works').select('id, image_url')).data || []
            : previewState.works.map((w) => ({ id: w.id, image_url: w.imageUrl }));

      // Route gallery images into <project>/gallery and work images into <project>/development-works
      const candidates = new Map<
        string,
        { oldUrl: string; subfolder: CloudinarySubfolder; filePath: string; filename: string }
      >();
      let skippedCount = 0;

      const addCandidate = (url: string, subfolder: CloudinarySubfolder) => {
        const resolved = resolveLocalImagePath(url);
        if (!resolved) return;
        const key = `${subfolder}:${url}`;
        if (!candidates.has(key)) {
          candidates.set(key, {
            oldUrl: url,
            subfolder,
            filePath: resolved,
            filename: path.basename(resolved),
          });
        }
      };

      const referencedLocalUrls = new Set<string>();
      for (const row of galleryItems) {
        const url = String(row.image_url || '').trim();
        if (!url || isCloudinaryUrl(url)) {
          skippedCount += 1;
          continue;
        }
        referencedLocalUrls.add(url);
        addCandidate(url, 'gallery');
      }
      for (const row of workItems) {
        const url = String(row.image_url || '').trim();
        if (!url || isCloudinaryUrl(url)) {
          skippedCount += 1;
          continue;
        }
        referencedLocalUrls.add(url);
        addCandidate(url, 'development-works');
      }
      for (const file of listLocalUploadedImages()) {
        if (!referencedLocalUrls.has(file.url)) {
          addCandidate(file.url, 'gallery');
        }
      }

      const galleryUrlMapping = new Map<string, string>();
      const workUrlMapping = new Map<string, string>();
      const failed: { url: string; reason: string }[] = [];

      for (const info of candidates.values()) {
        try {
          const buffer = await fs.promises.readFile(info.filePath);
          const mimeType = mimeFromFilePath(info.filePath);
          const baseName = path
            .basename(info.filename, path.extname(info.filename))
            .replace(/[^a-zA-Z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) || 'photo';
          const shortHash = crypto
            .createHash('sha1')
            .update(`${info.subfolder}:${info.oldUrl}`)
            .digest('hex')
            .slice(0, 8);
          const uploaded = await uploadImageToCloudinary(
            buffer,
            `${baseName}-${shortHash}`,
            mimeType,
            info.filename,
            info.subfolder
          );
          if (info.subfolder === 'development-works') {
            workUrlMapping.set(info.oldUrl, uploaded.url);
          } else {
            galleryUrlMapping.set(info.oldUrl, uploaded.url);
          }
        } catch (err) {
          failed.push({
            url: info.oldUrl,
            reason: err instanceof Error ? err.message : 'Upload failed.',
          });
        }
      }

      const uploadedCount = galleryUrlMapping.size + workUrlMapping.size;
      const cfg = getCloudinaryConfig();
      const galleryFolderPath = cfg ? resolveCloudinaryFolder(cfg.folder, 'gallery') : 'gallery';
      const worksFolderPath = cfg
        ? resolveCloudinaryFolder(cfg.folder, 'development-works')
        : 'development-works';

      let updatedGalleryCount = 0;
      let updatedWorksCount = 0;

      if (activeBackend === 'mongodb' && req.mongoDb) {
        for (const item of galleryItems) {
          const nextUrl = galleryUrlMapping.get(String(item.image_url || '').trim());
          if (!nextUrl) continue;
          await updateMongoRecord(req.mongoDb, 'gallery', String(item.id), { imageUrl: nextUrl });
          updatedGalleryCount += 1;
        }
        for (const work of workItems) {
          const nextUrl = workUrlMapping.get(String(work.image_url || '').trim());
          if (!nextUrl) continue;
          await updateMongoRecord(req.mongoDb, 'works', String(work.id), { imageUrl: nextUrl });
          updatedWorksCount += 1;
        }
        await addMongoAudit(
          req.mongoDb,
          'Migrated Images to Cloudinary',
          `Uploaded ${uploadedCount} image(s); updated ${updatedGalleryCount} gallery (${galleryFolderPath}) and ${updatedWorksCount} work item(s) (${worksFolderPath}).`,
          actor
        );
      } else if (activeBackend === 'supabase' && req.adminClient) {
        for (const item of galleryItems) {
          const nextUrl = galleryUrlMapping.get(String(item.image_url || '').trim());
          if (!nextUrl) continue;
          const { error } = await req.adminClient
            .from('gallery_items')
            .update({ image_url: nextUrl })
            .eq('id', item.id);
          if (error) {
            failed.push({ url: String(item.image_url), reason: error.message });
          } else {
            updatedGalleryCount += 1;
          }
        }

        for (const work of workItems) {
          const nextUrl = workUrlMapping.get(String(work.image_url || '').trim());
          if (!nextUrl) continue;
          const { error } = await req.adminClient
            .from('development_works')
            .update({ image_url: nextUrl })
            .eq('id', work.id);
          if (error) {
            failed.push({ url: String(work.image_url), reason: error.message });
          } else {
            updatedWorksCount += 1;
          }
        }

        await addSupabaseAudit(
          req.adminClient,
          'Migrated Images to Cloudinary',
          `Uploaded ${uploadedCount} image(s); updated ${updatedGalleryCount} gallery (${galleryFolderPath}) and ${updatedWorksCount} work item(s) (${worksFolderPath}).`,
          actor
        );
      } else {
        previewState.gallery = previewState.gallery.map((g) => {
          const nextUrl = galleryUrlMapping.get(g.imageUrl);
          if (!nextUrl) return g;
          updatedGalleryCount += 1;
          return { ...g, imageUrl: nextUrl };
        });
        previewState.works = previewState.works.map((w) => {
          const nextUrl = workUrlMapping.get(w.imageUrl);
          if (!nextUrl) return w;
          updatedWorksCount += 1;
          return { ...w, imageUrl: nextUrl };
        });
        addPreviewAudit(
          'Migrated Images to Cloudinary',
          `Uploaded ${uploadedCount} image(s); updated ${updatedGalleryCount} gallery (${galleryFolderPath}) and ${updatedWorksCount} work item(s) (${worksFolderPath}).`,
          actor
        );
      }

      res.json({
        uploadedCount,
        updatedGalleryCount,
        updatedWorksCount,
        skippedCount,
        folders: { gallery: galleryFolderPath, works: worksFolderPath },
        failed,
      });
    } catch (err) {
      console.error('Image migration error:', err);
      res.status(500).json({ error: 'Failed to migrate images to Cloudinary.' });
    }
  });

  // Protected Admin file upload: Cloudinary for images, Supabase Storage for documents/text
  app.post('/api/admin/upload', requireAdmin, async (req: AuthedRequest, res) => {
    const { kind, filename, mimeType, dataBase64, folder } = (req.body || {}) as {
      kind?: string;
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
      folder?: unknown;
    };
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    if (kind !== 'image' && kind !== 'document') {
      res.status(400).json({ error: 'Upload kind must be "image" or "document".' });
      return;
    }

    // Strict allow-list validation for per-project Cloudinary image subfolders
    let imageSubfolder: CloudinarySubfolder = 'gallery';
    if (kind === 'image' && folder !== undefined && folder !== '') {
      if (!isAllowedCloudinarySubfolder(folder)) {
        res.status(400).json({
          error: `Invalid image folder. Allowed folders: ${ALLOWED_CLOUDINARY_SUBFOLDERS.join(', ')}.`,
        });
        return;
      }
      imageSubfolder = folder;
    }

    if (!dataBase64 || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'No file data received.' });
      return;
    }

    const normalizedMime = String(mimeType || '').toLowerCase().trim();
    const allowedMap = kind === 'image' ? ALLOWED_IMAGE_MIME : ALLOWED_DOC_MIME;
    const origName = String(filename || (kind === 'image' ? 'photo.jpg' : 'document.pdf')).trim();
    const origExt = path.extname(origName).toLowerCase();
    const ext = allowedMap[normalizedMime] || (Object.values(allowedMap).includes(origExt) ? origExt : '');
    if (!ext) {
      res.status(400).json({
        error:
          kind === 'image'
            ? 'Unsupported image type. Use JPG, PNG, WebP, or GIF.'
            : 'Unsupported document type. Use PDF, DOC, DOCX, TXT, JPG, or PNG.',
      });
      return;
    }

    const buffer = Buffer.from(dataBase64, 'base64');
    const limitSpec = UPLOAD_LIMITS[kind];
    if (!buffer.length || buffer.length > limitSpec.maxBytes) {
      res.status(400).json({
        error:
          kind === 'image'
            ? `Image must be between 1 byte and ${limitSpec.maxMb} MB.`
            : `Document must be between 1 byte and ${limitSpec.maxMb} MB.`,
      });
      return;
    }

    const baseName = path
      .basename(origName, path.extname(origName))
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || (kind === 'image' ? 'photo' : 'document');
    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName}${ext}`;
    const safeMime =
      normalizedMime && allowedMap[normalizedMime]
        ? normalizedMime
        : kind === 'image'
          ? mimeFromFilePath(`file${ext}`)
          : 'application/octet-stream';

    try {
      let url = '';
      let provider: 'cloudinary' | 'supabase' | 'local' = 'local';
      let resolvedFolder: string | undefined;

      if (kind === 'image' && isCloudinaryConfigured()) {
        const uploaded = await uploadImageToCloudinary(
          buffer,
          `${baseName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          safeMime,
          origName,
          imageSubfolder
        );
        url = uploaded.url;
        resolvedFolder = uploaded.folder;
        provider = 'cloudinary';
      } else if (
        kind === 'document' &&
        activeBackend === 'supabase' &&
        req.adminClient &&
        SUPABASE_STORAGE_BUCKET
      ) {
        try {
          const uploaded = await uploadDocumentToSupabase(
            req.adminClient,
            buffer,
            storedName,
            safeMime
          );
          url = uploaded.url;
          provider = 'supabase';
        } catch (storageErr) {
          console.warn('Supabase Storage unavailable, using local fallback:', storageErr);
          const fullPath = path.resolve(UPLOAD_DOCS_DIR, storedName);
          if (!fullPath.startsWith(UPLOAD_DOCS_DIR + path.sep)) {
            res.status(400).json({ error: 'Invalid upload destination.' });
            return;
          }
          await fs.promises.writeFile(fullPath, buffer);
          url = `/uploads/documents/${storedName}`;
          provider = 'local';
        }
      } else {
        const targetDir = kind === 'image' ? UPLOAD_IMAGES_DIR : UPLOAD_DOCS_DIR;
        const subDir = kind === 'image' ? 'images' : 'documents';
        const fullPath = path.resolve(targetDir, storedName);
        if (!fullPath.startsWith(targetDir + path.sep)) {
          res.status(400).json({ error: 'Invalid upload destination.' });
          return;
        }
        await fs.promises.writeFile(fullPath, buffer);
        url = `/uploads/${subDir}/${storedName}`;
        provider = 'local';
      }

      const auditDetail = resolvedFolder
        ? `${origName} (${provider}: ${resolvedFolder})`
        : `${origName} (${provider})`;

      if (activeBackend === 'mongodb' && req.mongoDb) {
        await addMongoAudit(
          req.mongoDb,
          kind === 'image' ? 'Uploaded Image' : 'Uploaded Document',
          auditDetail,
          actor
        );
      } else if (activeBackend === 'supabase' && req.adminClient) {
        await addSupabaseAudit(
          req.adminClient,
          kind === 'image' ? 'Uploaded Image' : 'Uploaded Document',
          auditDetail,
          actor
        );
      } else {
        addPreviewAudit(
          kind === 'image' ? 'Uploaded Image' : 'Uploaded Document',
          auditDetail,
          actor
        );
      }
      res.status(201).json({
        url,
        provider,
        ...(resolvedFolder ? { folder: resolvedFolder } : {}),
        filename: origName,
        mimeType: safeMime,
        size: buffer.length,
      });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save uploaded file.',
      });
    }
  });

  // Protected JSON backup export (for migrating between Supabase, MongoDB Atlas, and preview)
  app.get('/api/admin/export-data', requireAdmin, async (req: AuthedRequest, res) => {
    try {
      const data =
        activeBackend === 'mongodb' && req.mongoDb
          ? await loadMongoPortalState(req.mongoDb, true, safeImageUrl)
          : activeBackend === 'supabase' && req.adminClient
            ? await loadSupabasePortalState(req.adminClient, true)
            : previewState;
      res.setHeader('Content-Disposition', 'attachment; filename="katai-gp-backup.json"');
      res.json({
        exportedAt: new Date().toISOString(),
        mode: activeBackend,
        data,
      });
    } catch (err) {
      console.error('Export backup error:', err);
      res.status(500).json({ error: 'Failed to export backup.' });
    }
  });

  // Protected JSON backup import (restores records into MongoDB Atlas or preview store)
  app.post('/api/admin/import-data', requireAdmin, async (req: AuthedRequest, res) => {
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';
    if (activeBackend === 'supabase') {
      res.status(400).json({
        error:
          'Import is reserved for MongoDB Atlas or preview mode. Connect MONGODB_URI first, then import your exported backup JSON.',
      });
      return;
    }

    const rawBody = req.body as { data?: Partial<PortalState> } | Partial<PortalState> | null;
    const rawData =
      rawBody && typeof rawBody === 'object' && 'data' in rawBody && rawBody.data && typeof rawBody.data === 'object'
        ? rawBody.data
        : (rawBody as Partial<PortalState> | null);

    if (!rawData || typeof rawData !== 'object') {
      res.status(400).json({ error: 'Invalid backup JSON file.' });
      return;
    }

    const hasBadKey = (obj: unknown): boolean => {
      if (!obj || typeof obj !== 'object') return false;
      if (Array.isArray(obj)) return obj.some(hasBadKey);
      return Object.entries(obj as Record<string, unknown>).some(
        ([k, v]) => k.startsWith('$') || k === '__proto__' || k === 'constructor' || k === 'prototype' || hasBadKey(v)
      );
    };
    if (hasBadKey(rawData)) {
      res.status(400).json({ error: 'Backup JSON contains disallowed keys.' });
      return;
    }

    const sanitizeRecordList = <T extends { id: string }>(list: unknown): T[] | undefined => {
      if (!Array.isArray(list)) return undefined;
      return list.filter(
        (item): item is T =>
          Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string' && (item as { id: string }).id.trim())
      );
    };

    const sanitizedBackup: Partial<PortalState> = {
      content: rawData.content && typeof rawData.content === 'object' ? rawData.content : undefined,
      stats: rawData.stats && typeof rawData.stats === 'object' ? rawData.stats : undefined,
      seo: rawData.seo && typeof rawData.seo === 'object' ? stripSeoMeta(rawData.seo, DEFAULT_PORTAL_STATE.seo) : undefined,
      lastPublishedAt: typeof rawData.lastPublishedAt === 'string' ? rawData.lastPublishedAt : undefined,
      hasUnpublishedDraft: typeof rawData.hasUnpublishedDraft === 'boolean' ? rawData.hasUnpublishedDraft : false,
      gallery: sanitizeRecordList<GalleryItem>(rawData.gallery)?.map((g) => ({
        ...g,
        imageUrl: safeImageUrl(String(g.imageUrl || '')),
      })),
      works: sanitizeRecordList<DevelopmentWork>(rawData.works)?.map((w) => ({
        ...w,
        imageUrl: safeImageUrl(String(w.imageUrl || '')),
      })),
      wards: sanitizeRecordList<WardRecord>(rawData.wards),
      members: sanitizeRecordList<MemberRecord>(rawData.members),
      employees: sanitizeRecordList<EmployeeRecord>(rawData.employees),
      notices: sanitizeRecordList<NoticeRecord>(rawData.notices)?.map((n) => ({
        ...n,
        documentUrl: safeDocumentUrl(n.documentUrl),
      })),
      progressTrackers: sanitizeRecordList<ProgressTracker>(rawData.progressTrackers),
      beneficiaries: sanitizeRecordList<SchemeBeneficiary>(rawData.beneficiaries),
      tenders: sanitizeRecordList<TenderRecord>(rawData.tenders),
      taxAccounts: sanitizeRecordList<TaxAccount>(rawData.taxAccounts),
      applications: sanitizeRecordList<CitizenApplication>(rawData.applications),
      grievances: sanitizeRecordList<GrievanceRecord>(rawData.grievances),
      modules: sanitizeRecordList(rawData.modules),
    };

    try {
      if (activeBackend === 'mongodb' && req.mongoDb) {
        const counts = await importPortalBackupToMongo(req.mongoDb, sanitizedBackup);
        await addMongoAudit(
          req.mongoDb,
          'Imported Portal Backup',
          `Imported backup (${Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(', ')})`,
          actor
        );
        res.json({ ok: true, mode: 'mongodb', counts });
        return;
      }

      if (sanitizedBackup.content) previewState.content = sanitizedBackup.content;
      if (sanitizedBackup.stats) previewState.stats = sanitizedBackup.stats;
      if (sanitizedBackup.seo) previewState.seo = sanitizedBackup.seo;
      if (sanitizedBackup.gallery) previewState.gallery = sanitizedBackup.gallery;
      if (sanitizedBackup.works) previewState.works = sanitizedBackup.works;
      if (sanitizedBackup.wards) previewState.wards = sanitizedBackup.wards;
      if (sanitizedBackup.members) previewState.members = sanitizedBackup.members;
      if (sanitizedBackup.employees) previewState.employees = sanitizedBackup.employees;
      if (sanitizedBackup.notices) previewState.notices = sanitizedBackup.notices;
      if (sanitizedBackup.progressTrackers) previewState.progressTrackers = sanitizedBackup.progressTrackers;
      if (sanitizedBackup.beneficiaries) previewState.beneficiaries = sanitizedBackup.beneficiaries;
      if (sanitizedBackup.tenders) previewState.tenders = sanitizedBackup.tenders;
      if (sanitizedBackup.taxAccounts) previewState.taxAccounts = sanitizedBackup.taxAccounts;
      if (sanitizedBackup.applications) previewState.applications = sanitizedBackup.applications;
      if (sanitizedBackup.grievances) previewState.grievances = sanitizedBackup.grievances;
      if (sanitizedBackup.modules) previewState.modules = sanitizedBackup.modules;
      addPreviewAudit('Imported Portal Backup', 'Restored records from JSON backup.', actor);
      res.json({
        ok: true,
        mode: 'preview',
        counts: {
          gallery: previewState.gallery.length,
          works: previewState.works.length,
          wards: previewState.wards.length,
          members: previewState.members.length,
          notices: previewState.notices.length,
        },
      });
    } catch (err) {
      console.error('Import backup error:', err);
      res.status(500).json({ error: 'Failed to import backup JSON.' });
    }
  });

  app.post('/api/admin/records/:collection', requireAdmin, async (req: AuthedRequest, res) => {
    const collection = req.params.collection;
    const body = req.body || {};
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    try {
      if (activeBackend === 'supabase' && req.adminClient && collection in SEEDABLE_TABLE_MAP) {
        await ensureCollectionSeeded(req.adminClient, collection as SeedableCollection);
      }
      if (collection === 'wards') {
        const rec: WardRecord = {
          id: body.id || `w-${Date.now()}`,
          wardNo: String(body.wardNo || '').trim(),
          wardNoMr: String(body.wardNoMr || body.wardNo || '').trim(),
          area: String(body.area || '').trim(),
          memberName: String(body.memberName || 'Pending').trim(),
          population: String(body.population || '—').trim(),
          contact: String(body.contact || '—').trim(),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'wards', rec);
          await addMongoAudit(req.mongoDb, 'Added Ward', rec.wardNo, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('wards').insert({
            id: rec.id,
            ward_no: rec.wardNo,
            ward_no_mr: rec.wardNoMr,
            area: rec.area,
            member_name: rec.memberName,
            population: rec.population,
            contact: rec.contact,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Ward', rec.wardNo, actor);
        } else {
          previewState.wards = [...previewState.wards, rec];
          addPreviewAudit('Added Ward', rec.wardNo, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'members') {
        const rec: MemberRecord = {
          id: body.id || `m-${Date.now()}`,
          name: String(body.name || '').trim(),
          role: body.role || 'Member',
          roleMr: String(body.roleMr || 'सदस्य'),
          ward: String(body.ward || 'Ward 01'),
          contact: String(body.contact || '—'),
          email: String(body.email || 'member.katai@mahagp.in'),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'members', rec);
          await addMongoAudit(req.mongoDb, 'Added Member', rec.name, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('members').insert({
            id: rec.id,
            name: rec.name,
            role: rec.role,
            role_mr: rec.roleMr,
            ward: rec.ward,
            contact: rec.contact,
            email: rec.email,
            has_portrait: false,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Member', rec.name, actor);
        } else {
          previewState.members = [...previewState.members, rec];
          addPreviewAudit('Added Member', rec.name, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'employees') {
        const rec: EmployeeRecord = {
          id: body.id || `e-${Date.now()}`,
          name: String(body.name || '').trim(),
          designation: String(body.designation || 'Staff').trim(),
          designationMr: String(body.designationMr || body.designation || 'कर्मचारी').trim(),
          mobile: String(body.mobile || '—').trim(),
          email: String(body.email || '—').trim(),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'employees', rec);
          await addMongoAudit(req.mongoDb, 'Added Staff', rec.name, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('employees').insert({
            id: rec.id,
            name: rec.name,
            designation: rec.designation,
            designation_mr: rec.designationMr,
            mobile: rec.mobile,
            email: rec.email,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Staff', rec.name, actor);
        } else {
          previewState.employees = [...previewState.employees, rec];
          addPreviewAudit('Added Staff', rec.name, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'notices') {
        const docUrl = safeDocumentUrl(body.documentUrl);
        const docName = docUrl && body.documentName ? String(body.documentName).trim().slice(0, 140) : undefined;
        const rec: NoticeRecord = {
          id: body.id || `n-${Date.now()}`,
          type: body.type || 'General',
          typeMr: String(body.typeMr || 'सर्वसाधारण'),
          titleMr: String(body.titleMr || '').trim(),
          titleEn: String(body.titleEn || '').trim(),
          date: String(body.date || todaySlash()),
          venueOrRef: String(body.venueOrRef || 'Katai Gram Panchayat'),
          actionLabel: docUrl || body.actionLabel === 'PDF' ? 'PDF' : 'Details',
          summary: String(body.summary || ''),
          ...(docUrl ? { documentUrl: docUrl, documentName: docName } : {}),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'notices', rec);
          await addMongoAudit(req.mongoDb, 'Published Notice', rec.titleEn, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('notices').insert({
            id: rec.id,
            type: rec.type,
            type_mr: rec.typeMr,
            title_mr: rec.titleMr,
            title_en: rec.titleEn,
            date: rec.date,
            venue_or_ref: rec.venueOrRef,
            action_label: rec.actionLabel,
            summary: rec.summary,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Published Notice', rec.titleEn, actor);
        } else {
          previewState.notices = [rec, ...previewState.notices];
          addPreviewAudit('Published Notice', rec.titleEn, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'gallery') {
        const rec: GalleryItem = {
          id: body.id || `gal-${Date.now()}`,
          titleMr: String(body.titleMr || body.titleEn || '').trim(),
          titleEn: String(body.titleEn || '').trim(),
          category: body.category || 'GP Office',
          imageUrl: safeImageUrl(String(body.imageUrl || '')),
          caption: String(body.caption || '').trim(),
          eventDate: String(body.eventDate || todaySlash()),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'gallery', rec);
          await addMongoAudit(req.mongoDb, 'Added Gallery Photo', rec.titleEn, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('gallery_items').insert({
            id: rec.id,
            title_mr: rec.titleMr,
            title_en: rec.titleEn,
            category: rec.category,
            image_url: rec.imageUrl,
            caption: rec.caption,
            event_date: rec.eventDate,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Gallery Photo', rec.titleEn, actor);
        } else {
          previewState.gallery = [rec, ...previewState.gallery];
          addPreviewAudit('Added Gallery Photo', rec.titleEn, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'beneficiaries') {
        const rec: SchemeBeneficiary = {
          id: body.id || `ben-${Date.now()}`,
          schemeName: String(body.schemeName || '').trim(),
          beneficiaryName: String(body.beneficiaryName || '').trim(),
          wardNo: String(body.wardNo || 'Ward 01'),
          fiscalYear: String(body.fiscalYear || previewState.content.financialYear),
          benefitLabel: String(body.benefitLabel || '').trim(),
          status: body.status || 'Approved',
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'beneficiaries', rec);
          await addMongoAudit(req.mongoDb, 'Added Beneficiary', `${rec.schemeName} — ${rec.beneficiaryName}`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('scheme_beneficiaries').insert({
            id: rec.id,
            scheme_name: rec.schemeName,
            beneficiary_name: rec.beneficiaryName,
            ward_no: rec.wardNo,
            fiscal_year: rec.fiscalYear,
            benefit_label: rec.benefitLabel,
            status: rec.status,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Beneficiary', `${rec.schemeName} — ${rec.beneficiaryName}`, actor);
        } else {
          previewState.beneficiaries = [rec, ...previewState.beneficiaries];
          addPreviewAudit('Added Beneficiary', `${rec.schemeName} — ${rec.beneficiaryName}`, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'tenders') {
        const rec: TenderRecord = {
          id: body.id || `ten-${Date.now()}`,
          refNo: String(body.refNo || '').trim(),
          titleMr: String(body.titleMr || body.titleEn || '').trim(),
          titleEn: String(body.titleEn || '').trim(),
          fundSource: String(body.fundSource || '15th FC').trim(),
          estimatedCost: String(body.estimatedCost || '').trim(),
          closingDate: String(body.closingDate || todaySlash()),
          status: body.status || 'Open',
          summary: String(body.summary || '').trim(),
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'tenders', rec);
          await addMongoAudit(req.mongoDb, 'Published Tender', `${rec.refNo} — ${rec.titleEn}`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('tenders').insert({
            id: rec.id,
            ref_no: rec.refNo,
            title_mr: rec.titleMr,
            title_en: rec.titleEn,
            fund_source: rec.fundSource,
            estimated_cost: rec.estimatedCost,
            closing_date: rec.closingDate,
            status: rec.status,
            summary: rec.summary,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Published Tender', `${rec.refNo} — ${rec.titleEn}`, actor);
        } else {
          previewState.tenders = [rec, ...previewState.tenders];
          addPreviewAudit('Published Tender', `${rec.refNo} — ${rec.titleEn}`, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      if (collection === 'taxAccounts') {
        const rec: TaxAccount = {
          id: body.id || `tax-${Date.now()}`,
          houseNo: String(body.houseNo || '').trim().toUpperCase(),
          wardNo: String(body.wardNo || 'Ward 01'),
          ownerName: String(body.ownerName || '').trim(),
          propertyType: String(body.propertyType || 'Residential RCC'),
          financialYear: String(body.financialYear || previewState.content.financialYear),
          propertyTax: Number(body.propertyTax) || 0,
          waterTax: Number(body.waterTax) || 0,
          sanitationCess: Number(body.sanitationCess) || 150,
          arrears: Number(body.arrears) || 0,
          rebate: Number(body.rebate) || 0,
          status: body.status === 'Paid' ? 'Paid' : 'Due',
          receiptNo: body.status === 'Paid' ? String(body.receiptNo || `RCP-2026-${Math.floor(100 + Math.random() * 899)}`) : undefined,
          paidDate: body.status === 'Paid' ? String(body.paidDate || todaySlash()) : undefined,
        };
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await createMongoRecord(req.mongoDb, 'tax_accounts', rec);
          await addMongoAudit(req.mongoDb, 'Added Tax Account', rec.houseNo, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient.from('tax_accounts').insert({
            id: rec.id,
            house_no: rec.houseNo,
            ward_no: rec.wardNo,
            owner_name: rec.ownerName,
            property_type: rec.propertyType,
            financial_year: rec.financialYear,
            property_tax: rec.propertyTax,
            water_tax: rec.waterTax,
            sanitation_cess: rec.sanitationCess,
            arrears: rec.arrears,
            rebate: rec.rebate,
            status: rec.status,
            receipt_no: rec.receiptNo || null,
            paid_date: rec.paidDate || null,
          });
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Added Tax Account', rec.houseNo, actor);
        } else {
          previewState.taxAccounts = [rec, ...previewState.taxAccounts];
          addPreviewAudit('Added Tax Account', rec.houseNo, actor);
        }
        res.status(201).json({ record: rec });
        return;
      }

      res.status(400).json({ error: 'Unknown collection.' });
    } catch (err) {
      console.error('Admin insert error:', err);
      res.status(500).json({ error: 'Failed to add record.' });
    }
  });

  app.patch('/api/admin/records/:collection/:id', requireAdmin, async (req: AuthedRequest, res) => {
    const { collection, id } = req.params;
    const body = req.body || {};
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    try {
      if (activeBackend === 'supabase' && req.adminClient && collection in SEEDABLE_TABLE_MAP) {
        await ensureCollectionSeeded(req.adminClient, collection as SeedableCollection);
      }
      if (collection === 'wards') {
        const wardNo = String(body.wardNo || '').trim();
        const wardNoMr = String(body.wardNoMr || wardNo).trim();
        const area = String(body.area || '').trim();
        const memberName = String(body.memberName || 'Pending').trim();
        const population = String(body.population || '—').trim();
        const contact = String(body.contact || '—').trim();
        if (!wardNo || !area) {
          res.status(400).json({ error: 'Ward number and area are required.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'wards', id, {
            wardNo,
            wardNoMr,
            area,
            memberName,
            population,
            contact,
          });
          await addMongoAudit(req.mongoDb, 'Updated Ward', wardNo, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('wards')
            .update({
              ward_no: wardNo,
              ward_no_mr: wardNoMr,
              area,
              member_name: memberName,
              population,
              contact,
            })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Ward', wardNo, actor);
        } else {
          previewState.wards = previewState.wards.map((w) =>
            w.id === id ? { ...w, wardNo, wardNoMr, area, memberName, population, contact } : w
          );
          addPreviewAudit('Updated Ward', wardNo, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'members') {
        const name = String(body.name || '').trim();
        const role = (body.role || 'Member') as MemberRecord['role'];
        const roleMr =
          role === 'Sarpanch' ? 'सरपंच' : role === 'Deputy Sarpanch' ? 'उपसरपंच' : 'सदस्य';
        const ward = String(body.ward || 'Ward 01').trim();
        const contact = String(body.contact || '—').trim();
        if (!name) {
          res.status(400).json({ error: 'Member name is required.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'members', id, { name, role, roleMr, ward, contact });
          await addMongoAudit(req.mongoDb, 'Updated Member', name, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('members')
            .update({ name, role, role_mr: roleMr, ward, contact })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Member', name, actor);
        } else {
          previewState.members = previewState.members.map((m) =>
            m.id === id ? { ...m, name, role, roleMr, ward, contact } : m
          );
          addPreviewAudit('Updated Member', name, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'employees') {
        const name = String(body.name || '').trim();
        const designation = String(body.designation || '').trim();
        const designationMr = String(body.designationMr || designation).trim();
        const mobile = String(body.mobile || '—').trim();
        const email = String(body.email || '—').trim();
        if (!name || !designation) {
          res.status(400).json({ error: 'Name and designation are required.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'employees', id, {
            name,
            designation,
            designationMr,
            mobile,
            email,
          });
          await addMongoAudit(req.mongoDb, 'Updated Staff', name, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('employees')
            .update({ name, designation, designation_mr: designationMr, mobile, email })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Staff', name, actor);
        } else {
          previewState.employees = previewState.employees.map((e) =>
            e.id === id ? { ...e, name, designation, designationMr, mobile, email } : e
          );
          addPreviewAudit('Updated Staff', name, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'notices') {
        const type = (body.type || 'General') as NoticeRecord['type'];
        const typeMr =
          type === 'Gram Sabha' ? 'ग्रामसभा' : type === 'Tender' ? 'निविदा' : 'सर्वसाधारण';
        const titleEn = String(body.titleEn || '').trim();
        const titleMr = String(body.titleMr || titleEn).trim();
        const date = String(body.date || todaySlash()).trim();
        const venueOrRef = String(body.venueOrRef || 'Katai Gram Panchayat').trim();
        const summary = String(body.summary || '').trim();
        const docUrl = safeDocumentUrl(body.documentUrl);
        const docName = docUrl && body.documentName ? String(body.documentName).trim().slice(0, 140) : undefined;
        const actionLabel: NoticeRecord['actionLabel'] =
          docUrl || type === 'Gram Sabha' ? 'PDF' : 'Details';
        if (!titleEn && !titleMr) {
          res.status(400).json({ error: 'Notice title is required.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'notices', id, {
            type,
            typeMr,
            titleEn: titleEn || titleMr,
            titleMr: titleMr || titleEn,
            date,
            venueOrRef,
            actionLabel,
            summary,
            ...(docUrl ? { documentUrl: docUrl, documentName: docName } : {}),
          });
          await addMongoAudit(req.mongoDb, 'Updated Notice', titleEn || titleMr, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('notices')
            .update({
              type,
              type_mr: typeMr,
              title_en: titleEn || titleMr,
              title_mr: titleMr || titleEn,
              date,
              venue_or_ref: venueOrRef,
              action_label: actionLabel,
              summary,
            })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Notice', titleEn || titleMr, actor);
        } else {
          previewState.notices = previewState.notices.map((n) =>
            n.id === id
              ? {
                ...n,
                type,
                typeMr,
                titleEn: titleEn || titleMr,
                titleMr: titleMr || titleEn,
                date,
                venueOrRef,
                actionLabel,
                summary,
                documentUrl: docUrl,
                documentName: docName,
              }
              : n
          );
          addPreviewAudit('Updated Notice', titleEn || titleMr, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'gallery') {
        const titleEn = String(body.titleEn || '').trim();
        const titleMr = String(body.titleMr || titleEn).trim();
        const category = String(body.category || 'Gram Sabha') as GalleryItem['category'];
        const imageUrl = safeImageUrl(String(body.imageUrl || '').trim());
        const caption = String(body.caption || '').trim();
        if (!titleEn || !imageUrl) {
          res.status(400).json({ error: 'Valid photo title and image URL are required.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'gallery', id, {
            titleEn,
            titleMr,
            category,
            imageUrl,
            caption,
          });
          await addMongoAudit(req.mongoDb, 'Updated Photo', titleEn, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('gallery_items')
            .update({
              title_en: titleEn,
              title_mr: titleMr,
              category,
              image_url: imageUrl,
              caption,
            })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Photo', titleEn, actor);
        } else {
          previewState.gallery = previewState.gallery.map((g) =>
            g.id === id ? { ...g, titleEn, titleMr, category, imageUrl, caption } : g
          );
          addPreviewAudit('Updated Photo', titleEn, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'progress') {
        const covered = Math.max(0, Number(body.covered) || 0);
        const total = Math.max(1, Number(body.total) || 1);
        const updatedDate = String(body.updatedDate || todaySlash());
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'progress_trackers', id, {
            covered,
            total,
            updatedDate,
          });
          await addMongoAudit(req.mongoDb, 'Updated Progress Tracker', `${id}: ${covered}/${total}`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('progress_trackers')
            .update({ covered, total, updated_date: updatedDate })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Progress Tracker', `${id}: ${covered}/${total}`, actor);
        } else {
          previewState.progressTrackers = previewState.progressTrackers.map((p) =>
            p.id === id ? { ...p, covered, total, updatedDate } : p
          );
          addPreviewAudit('Updated Progress Tracker', `${id}: ${covered}/${total}`, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'works') {
        const status = String(body.status || 'In Progress');
        const detailLine = String(body.detailLine || '');
        const hasImageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim().length > 0;
        const sanitizedImageUrl = hasImageUrl ? safeImageUrl(String(body.imageUrl)) : undefined;

        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'works', id, {
            status,
            detailLine,
            ...(sanitizedImageUrl ? { imageUrl: sanitizedImageUrl } : {}),
          });
          await addMongoAudit(req.mongoDb, 'Updated Work', `${id}: ${status}`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('development_works')
            .update({
              status,
              detail_line: detailLine,
              ...(sanitizedImageUrl ? { image_url: sanitizedImageUrl } : {}),
            })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Updated Work', `${id}: ${status}`, actor);
        } else {
          previewState.works = previewState.works.map((w) =>
            w.id === id
              ? {
                  ...w,
                  status,
                  detailLine,
                  ...(sanitizedImageUrl ? { imageUrl: sanitizedImageUrl } : {}),
                }
              : w
          );
          addPreviewAudit('Updated Work', `${id}: ${status}`, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'modules') {
        const allowedModules: ModuleStatus[] = ['Published', 'Needs Official Data', 'Draft'];
        const status = body.status as ModuleStatus;
        if (!allowedModules.includes(status)) {
          res.status(400).json({ error: 'Invalid module status.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'modules', id, { status });
          await addMongoAudit(req.mongoDb, 'Status Changed', `Module ${id} marked ${status}.`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('cms_modules')
            .update({ status })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Status Changed', `Module ${id} marked ${status}.`, actor);
        } else {
          previewState.modules = previewState.modules.map((m) =>
            m.id === id ? { ...m, status } : m
          );
          addPreviewAudit('Status Changed', `Module ${id} marked ${status}.`, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'applications') {
        const allowedApps: ApplicationStatus[] = ['Submitted', 'Under Review', 'Approved', 'Ready for Pickup'];
        const status = body.status as ApplicationStatus;
        if (!allowedApps.includes(status)) {
          res.status(400).json({ error: 'Invalid application status.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'applications', id, { status });
          await addMongoAudit(req.mongoDb, 'Application Updated', `${id} marked ${status}.`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('citizen_applications')
            .update({ status })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Application Updated', `${id} marked ${status}.`, actor);
        } else {
          previewState.applications = previewState.applications.map((a) =>
            a.id === id ? { ...a, status } : a
          );
          addPreviewAudit('Application Updated', `${id} marked ${status}.`, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'grievances') {
        const allowedGrv: GrievanceStatus[] = ['Submitted', 'In Progress', 'Resolved'];
        const status = body.status as GrievanceStatus;
        if (!allowedGrv.includes(status)) {
          res.status(400).json({ error: 'Invalid grievance status.' });
          return;
        }
        const adminRemark = String(body.adminRemark ?? '').slice(0, 600);
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'grievances', id, { status, adminRemark });
          await addMongoAudit(req.mongoDb, 'Grievance Updated', `${id} marked ${status}.`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('grievances')
            .update({ status, admin_remark: adminRemark })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Grievance Updated', `${id} marked ${status}.`, actor);
        } else {
          previewState.grievances = previewState.grievances.map((g) =>
            g.id === id ? { ...g, status, adminRemark } : g
          );
          addPreviewAudit('Grievance Updated', `${id} marked ${status}.`, actor);
        }
        res.json({ ok: true });
        return;
      }

      if (collection === 'taxAccounts') {
        const status = body.status === 'Paid' ? 'Paid' : 'Due';
        const receiptNo = status === 'Paid' ? `RCP-2026-${Math.floor(100 + Math.random() * 899)}` : null;
        const paidDate = status === 'Paid' ? todaySlash() : null;
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'tax_accounts', id, {
            status,
            receiptNo: receiptNo || undefined,
            paidDate: paidDate || undefined,
          });
          await addMongoAudit(req.mongoDb, 'Tax Status Updated', `${id} marked ${status}.`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('tax_accounts')
            .update({ status, receipt_no: receiptNo, paid_date: paidDate })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Tax Status Updated', `${id} marked ${status}.`, actor);
        } else {
          previewState.taxAccounts = previewState.taxAccounts.map((t) =>
            t.id === id
              ? { ...t, status, receiptNo: receiptNo || undefined, paidDate: paidDate || undefined }
              : t
          );
          addPreviewAudit('Tax Status Updated', `${id} marked ${status}.`, actor);
        }
        res.json({ ok: true, receiptNo, paidDate });
        return;
      }

      if (collection === 'tenders') {
        const allowedTenders: TenderRecord['status'][] = ['Open', 'Under Evaluation', 'Awarded', 'Closed'];
        const status = body.status as TenderRecord['status'];
        if (!allowedTenders.includes(status)) {
          res.status(400).json({ error: 'Invalid tender status.' });
          return;
        }
        if (activeBackend === 'mongodb' && req.mongoDb) {
          await updateMongoRecord(req.mongoDb, 'tenders', id, { status });
          await addMongoAudit(req.mongoDb, 'Tender Updated', `${id} marked ${status}.`, actor);
        } else if (activeBackend === 'supabase' && req.adminClient) {
          const { error } = await req.adminClient
            .from('tenders')
            .update({ status })
            .eq('id', id);
          if (error) throw error;
          await addSupabaseAudit(req.adminClient, 'Tender Updated', `${id} marked ${status}.`, actor);
        } else {
          previewState.tenders = previewState.tenders.map((t) =>
            t.id === id ? { ...t, status } : t
          );
          addPreviewAudit('Tender Updated', `${id} marked ${status}.`, actor);
        }
        res.json({ ok: true });
        return;
      }

      res.status(400).json({ error: 'Unsupported collection update.' });
    } catch (err) {
      console.error('Admin patch error:', err);
      res.status(500).json({ error: 'Failed to update record.' });
    }
  });

  app.delete('/api/admin/records/:collection/:id', requireAdmin, async (req: AuthedRequest, res) => {
    const { collection, id } = req.params;
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';
    const tableMap: Record<string, string> = {
      wards: 'wards',
      members: 'members',
      employees: 'employees',
      notices: 'notices',
      gallery: 'gallery_items',
      beneficiaries: 'scheme_beneficiaries',
      tenders: 'tenders',
      taxAccounts: 'tax_accounts',
    };
    const tableName = tableMap[collection];
    if (!tableName) {
      res.status(400).json({ error: 'Unsupported collection delete.' });
      return;
    }
    try {
      if (activeBackend === 'mongodb' && req.mongoDb) {
        const mongoCol = MONGO_COLLECTION_MAP[collection];
        if (!mongoCol) {
          res.status(400).json({ error: 'Unsupported collection delete.' });
          return;
        }
        await deleteMongoRecord(req.mongoDb, mongoCol, id);
        await addMongoAudit(req.mongoDb, 'Deleted Record', `${collection}:${id}`, actor);
      } else if (activeBackend === 'supabase' && req.adminClient) {
        if (collection in SEEDABLE_TABLE_MAP) {
          await ensureCollectionSeeded(req.adminClient, collection as SeedableCollection);
        }
        const { error } = await req.adminClient.from(tableName).delete().eq('id', id);
        if (error) throw error;
        await addSupabaseAudit(req.adminClient, 'Deleted Record', `${collection}:${id}`, actor);
      } else {
        if (collection === 'wards') previewState.wards = previewState.wards.filter((x) => x.id !== id);
        if (collection === 'members') previewState.members = previewState.members.filter((x) => x.id !== id);
        if (collection === 'employees')
          previewState.employees = previewState.employees.filter((x) => x.id !== id);
        if (collection === 'notices') previewState.notices = previewState.notices.filter((x) => x.id !== id);
        if (collection === 'gallery') previewState.gallery = previewState.gallery.filter((x) => x.id !== id);
        if (collection === 'beneficiaries')
          previewState.beneficiaries = previewState.beneficiaries.filter((x) => x.id !== id);
        if (collection === 'tenders') previewState.tenders = previewState.tenders.filter((x) => x.id !== id);
        if (collection === 'taxAccounts')
          previewState.taxAccounts = previewState.taxAccounts.filter((x) => x.id !== id);
        addPreviewAudit('Deleted Record', `${collection}:${id}`, actor);
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Admin delete error:', err);
      res.status(500).json({ error: 'Failed to delete record.' });
    }
  });

  app.post('/api/admin/publish-all', requireAdmin, async (req: AuthedRequest, res) => {
    const now = nowFormatted();
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';
    try {
      if (activeBackend === 'mongodb' && req.mongoDb) {
        await saveMongoSiteSettings(req.mongoDb, {
          lastPublishedAt: now,
          hasUnpublishedDraft: false,
        });
        await req.mongoDb.collection('modules').updateMany({}, { $set: { status: 'Published' } });
        await addMongoAudit(req.mongoDb, 'Published All', 'Published all CMS portal modules live.', actor);
      } else if (activeBackend === 'supabase' && req.adminClient) {
        await req.adminClient
          .from('site_settings')
          .update({ last_published_at: now, has_unpublished_draft: false })
          .eq('id', 1);
        await req.adminClient.from('cms_modules').update({ status: 'Published' }).neq('id', '');
        await addSupabaseAudit(req.adminClient, 'Published All', 'Published all CMS portal modules live.', actor);
      } else {
        previewState.lastPublishedAt = now;
        previewState.hasUnpublishedDraft = false;
        previewState.modules = previewState.modules.map((m) => ({ ...m, status: 'Published' }));
        addPreviewAudit('Published All', 'Published all CMS portal modules live.', actor);
      }
      res.json({ ok: true, lastPublishedAt: now });
    } catch (err) {
      console.error('Publish all error:', err);
      res.status(500).json({ error: 'Failed to publish changes.' });
    }
  });

  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    if (activeBackend !== 'preview') {
      res.status(403).json({
        error: `Reset is disabled when connected to a live ${activeBackend === 'mongodb' ? 'MongoDB Atlas' : 'Supabase'} database.`,
      });
      return;
    }
    previewState = structuredClone(DEFAULT_PORTAL_STATE);
    res.json({ ok: true, data: previewState });
  });

  // Return JSON 404 for unknown API routes instead of SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  // Mount Vite middleware in dev, or serve static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          maxAge: '1d',
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Katai GP portal running on http://127.0.0.1:${PORT} (backend mode: ${activeBackend})`
    );
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
