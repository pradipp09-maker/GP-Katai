import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { DEFAULT_PORTAL_STATE } from './src/data/defaultState.ts';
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
const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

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

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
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

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const UPLOAD_IMAGES_DIR = path.join(UPLOADS_ROOT, 'images');
const UPLOAD_DOCS_DIR = path.join(UPLOADS_ROOT, 'documents');
fs.mkdirSync(UPLOAD_IMAGES_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DOCS_DIR, { recursive: true });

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

  const gallery: GalleryItem[] = galleryRes.data?.length
    ? galleryRes.data.map((r) => ({
      id: r.id,
      titleMr: r.title_mr,
      titleEn: r.title_en,
      category: r.category,
      imageUrl: safeImageUrl(r.image_url),
      caption: r.caption,
      eventDate: r.event_date,
    }))
    : base.gallery;

  const wards: WardRecord[] = wardsRes.data?.length
    ? wardsRes.data.map((r) => ({
      id: r.id,
      wardNo: r.ward_no,
      wardNoMr: r.ward_no_mr,
      area: r.area,
      memberName: r.member_name,
      population: r.population,
      contact: r.contact,
    }))
    : base.wards;

  const members: MemberRecord[] = membersRes.data?.length
    ? membersRes.data.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role,
      roleMr: r.role_mr,
      ward: r.ward,
      contact: r.contact,
      email: r.email,
      hasPortrait: r.has_portrait,
    }))
    : base.members;

  const employees = employeesRes.data?.length
    ? employeesRes.data.map((r) => ({
      id: r.id,
      name: r.name,
      designation: r.designation,
      designationMr: r.designation_mr,
      mobile: r.mobile,
      email: r.email,
    }))
    : base.employees;

  const works: DevelopmentWork[] = worksRes.data?.length
    ? worksRes.data.map((r) => ({
      id: r.id,
      titleMr: r.title_mr,
      titleEn: r.title_en,
      category: r.category,
      fundSource: r.fund_source,
      status: r.status,
      detailLine: r.detail_line,
      imageUrl: safeImageUrl(r.image_url),
      imageAlt: r.image_alt,
    }))
    : base.works;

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
    seo: (s?.seo as SeoSettings) || base.seo,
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
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }

  if (isSupabaseConfigured) {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));
  app.set('trust proxy', 1);
  app.use('/uploads', express.static(UPLOADS_ROOT));

  // Public auth status endpoint
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      mode: isSupabaseConfigured ? 'supabase' : 'preview',
      previewClaimed: isSupabaseConfigured ? false : Boolean(previewAdmin),
    });
  });

  // One-time preview admin setup (only when Supabase is NOT configured yet)
  app.post('/api/auth/setup-preview', (req, res) => {
    if (isSupabaseConfigured) {
      res.status(400).json({ error: 'Supabase Auth is active. Create admins inside Supabase.' });
      return;
    }
    if (previewAdmin) {
      res.status(409).json({ error: 'Admin account has already been configured. Please sign in.' });
      return;
    }
    const parsed = AuthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and password (minimum 6 characters).' });
      return;
    }
    const { salt, hash } = hashPassword(parsed.data.password);
    const displayName = parsed.data.displayName || 'Gramsevak (Admin)';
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

    if (isSupabaseConfigured && supabaseAnon) {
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

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) previewSessions.delete(token);
    res.json({ ok: true });
  });

  // Public portal payload (sanitized, no private phone queues)
  app.get('/api/portal', async (_req, res) => {
    try {
      if (isSupabaseConfigured && supabaseAnon) {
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
      if (isSupabaseConfigured && supabaseAnon) {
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
      if (isSupabaseConfigured && supabaseAnon) {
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
      if (isSupabaseConfigured && supabaseAnon) {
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
      if (isSupabaseConfigured && supabaseAnon) {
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
      if (isSupabaseConfigured && req.adminClient) {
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
      if (isSupabaseConfigured && req.adminClient) {
        const current = await req.adminClient.from('site_settings').select('*').eq('id', 1).maybeSingle();
        const nextRow = {
          id: 1,
          content: content || current.data?.content || DEFAULT_PORTAL_STATE.content,
          stats: stats || current.data?.stats || DEFAULT_PORTAL_STATE.stats,
          seo: seo || current.data?.seo || DEFAULT_PORTAL_STATE.seo,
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

  // Protected Admin file upload (images for Gallery, PDFs/docs for Notices)
  app.post('/api/admin/upload', requireAdmin, async (req: AuthedRequest, res) => {
    const { kind, filename, mimeType, dataBase64 } = (req.body || {}) as {
      kind?: string;
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
    };
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    if (kind !== 'image' && kind !== 'document') {
      res.status(400).json({ error: 'Upload kind must be "image" or "document".' });
      return;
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
    const maxBytes = kind === 'image' ? 8 * 1024 * 1024 : 15 * 1024 * 1024;
    if (!buffer.length || buffer.length > maxBytes) {
      res.status(400).json({
        error:
          kind === 'image'
            ? 'Image must be between 1 byte and 8 MB.'
            : 'Document must be between 1 byte and 15 MB.',
      });
      return;
    }

    const baseName = path
      .basename(origName, path.extname(origName))
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || (kind === 'image' ? 'photo' : 'document');
    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName}${ext}`;
    const targetDir = kind === 'image' ? UPLOAD_IMAGES_DIR : UPLOAD_DOCS_DIR;
    const subDir = kind === 'image' ? 'images' : 'documents';
    const fullPath = path.join(targetDir, storedName);

    try {
      await fs.promises.writeFile(fullPath, buffer);
      const url = `/uploads/${subDir}/${storedName}`;
      if (isSupabaseConfigured && req.adminClient) {
        await addSupabaseAudit(
          req.adminClient,
          kind === 'image' ? 'Uploaded Image' : 'Uploaded Document',
          origName,
          actor
        );
      } else {
        addPreviewAudit(
          kind === 'image' ? 'Uploaded Image' : 'Uploaded Document',
          origName,
          actor
        );
      }
      res.status(201).json({
        url,
        filename: origName,
        mimeType: normalizedMime,
        size: buffer.length,
      });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Failed to save uploaded file.' });
    }
  });

  app.post('/api/admin/records/:collection', requireAdmin, async (req: AuthedRequest, res) => {
    const collection = req.params.collection;
    const body = req.body || {};
    const actor = req.adminUser?.displayName || 'Gramsevak (Admin)';

    try {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
          const { error } = await req.adminClient
            .from('development_works')
            .update({ status, detail_line: detailLine })
            .eq('id', id);
          if (error) throw error;
        } else {
          previewState.works = previewState.works.map((w) =>
            w.id === id ? { ...w, status, detailLine } : w
          );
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
        if (isSupabaseConfigured && req.adminClient) {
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
      if (isSupabaseConfigured && req.adminClient) {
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
      if (isSupabaseConfigured && req.adminClient) {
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
    if (isSupabaseConfigured) {
      res.status(403).json({ error: 'Reset is disabled when connected to a live Supabase database.' });
      return;
    }
    previewState = structuredClone(DEFAULT_PORTAL_STATE);
    res.json({ ok: true, data: previewState });
  });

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
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Katai GP portal running on http://127.0.0.1:${PORT} (backend mode: ${isSupabaseConfigured ? 'supabase' : 'preview'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
