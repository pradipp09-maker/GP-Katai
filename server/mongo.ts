import crypto from 'crypto';
import { MongoClient, type Db } from 'mongodb';
import { DEFAULT_PORTAL_STATE } from '../src/data/defaultState.ts';
import type {
  AdminUser,
  AuditLogEntry,
  CitizenApplication,
  CmsModuleRow,
  DevelopmentWork,
  EmployeeRecord,
  GalleryItem,
  GrievanceRecord,
  MemberRecord,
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
} from '../src/data/types.ts';

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const MONGODB_URI = stripWrappingQuotes(process.env.MONGODB_URI || '');
const MONGODB_DB_NAME = stripWrappingQuotes(process.env.MONGODB_DB_NAME || 'katai_gp') || 'katai_gp';

export const isMongoConfigured = Boolean(MONGODB_URI);

let clientPromise: Promise<MongoClient> | null = null;
let seededPromise: Promise<void> | null = null;
let lastMongoError: { at: number; code: string; message: string } | null = null;
const ERROR_RETRY_COOLDOWN_MS = 10_000;

export function classifyMongoError(err: unknown): { code: string; message: string } {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const lower = raw.toLowerCase();

  if (!MONGODB_URI.startsWith('mongodb://') && !MONGODB_URI.startsWith('mongodb+srv://')) {
    return {
      code: 'INVALID_SCHEME',
      message: 'MONGODB_URI must start with mongodb+srv:// or mongodb://.',
    };
  }
  if (MONGODB_URI.includes('<db_password>') || MONGODB_URI.includes('<password>')) {
    return {
      code: 'PLACEHOLDER_PASSWORD',
      message: 'MONGODB_URI still contains the <db_password> placeholder. Replace it with your actual Atlas database user password.',
    };
  }
  if (lower.includes('authentication failed') || lower.includes('bad auth') || lower.includes('auth failed')) {
    return {
      code: 'AUTH_FAILED',
      message: 'MongoDB Atlas authentication failed. Check the database username and password (and URL-encode special characters like @, #, %, /).',
    };
  }
  if (lower.includes('enotfound') || lower.includes('querysrv') || lower.includes('etimedout') && lower.includes('srv')) {
    return {
      code: 'DNS_SRV_ERROR',
      message: 'Could not resolve the MongoDB Atlas hostname. Check that the cluster is active (not paused) and the URI hostname is copied correctly.',
    };
  }
  if (
    lower.includes('ssl') ||
    lower.includes('tls') ||
    lower.includes('whitelist') ||
    lower.includes('ip address') ||
    lower.includes('replicasetnoprimary') ||
    lower.includes('server selection timed out')
  ) {
    return {
      code: 'NETWORK_ACCESS',
      message: 'Cannot reach MongoDB Atlas. In Atlas → Network Access, add 0.0.0.0/0 (Allow Access from Anywhere) and make sure the cluster is not paused.',
    };
  }
  if (lower.includes('uri') && (lower.includes('invalid') || lower.includes('malformed') || lower.includes('parse'))) {
    return {
      code: 'INVALID_URI',
      message: 'MONGODB_URI format is invalid. URL-encode special characters in the password and re-paste the connection string.',
    };
  }
  return {
    code: 'CONNECT_ERROR',
    message: 'Could not connect to MongoDB Atlas right now. Verify Network Access (0.0.0.0/0), cluster status, and URI credentials.',
  };
}

export function getLastMongoError(): { code: string; message: string } | null {
  return lastMongoError ? { code: lastMongoError.code, message: lastMongoError.message } : null;
}

interface MongoSettingsDoc {
  _id: 'main';
  content: SiteContent;
  stats: VillageStats;
  seo: SeoSettings;
  lastPublishedAt: string;
  hasUnpublishedDraft: boolean;
  seeded: boolean;
  updatedAt: Date;
}

interface MongoAdminUserDoc {
  _id: string; // lowercased email
  email: string;
  displayName: string;
  role: 'admin' | 'clerk' | 'editor';
  salt: string;
  hash: string;
  createdAt: Date;
}

interface MongoSessionDoc {
  _id: string; // sha256(token)
  email: string;
  displayName: string;
  role: string;
  expiresAt: Date;
}

type StoredDoc<T extends { id: string }> = T & { _id: string; createdAt?: number };

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function stripMongoId<T extends { _id?: unknown; createdAt?: unknown }>(
  doc: T
): Omit<T, '_id' | 'createdAt'> {
  const copy = { ...doc };
  delete copy._id;
  delete copy.createdAt;
  return copy;
}

export async function getMongoDb(): Promise<Db> {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (lastMongoError && Date.now() - lastMongoError.at < ERROR_RETRY_COOLDOWN_MS && !clientPromise) {
    throw new Error(lastMongoError.message);
  }
  if (!clientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000,
    });
    clientPromise = client.connect().catch((err) => {
      clientPromise = null;
      const hint = classifyMongoError(err);
      lastMongoError = { at: Date.now(), ...hint };
      console.error(`MongoDB connect failed [${hint.code}]:`, err instanceof Error ? err.name : 'Error');
      throw new Error(hint.message);
    });
  }
  const client = await clientPromise;
  lastMongoError = null;
  const db = client.db(MONGODB_DB_NAME);
  if (!seededPromise) {
    seededPromise = ensureMongoSeeded(db).catch((err) => {
      seededPromise = null;
      const hint = classifyMongoError(err);
      lastMongoError = { at: Date.now(), ...hint };
      throw err;
    });
  }
  await seededPromise;
  return db;
}

async function seedList<T extends { id: string }>(
  db: Db,
  collectionName: string,
  items: T[]
): Promise<void> {
  if (!items.length) return;
  const col = db.collection<Record<string, unknown>>(collectionName);
  const baseTime = Date.now();
  await Promise.all(
    items.map((item, idx) =>
      col.updateOne(
        { _id: item.id } as never,
        {
          $setOnInsert: {
            ...item,
            _id: item.id,
            createdAt: baseTime - idx,
          },
        },
        { upsert: true }
      )
    )
  );
}

async function ensureMongoSeeded(db: Db): Promise<void> {
  await db
    .collection<MongoSessionDoc>('admin_sessions')
    .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  const settingsCol = db.collection<MongoSettingsDoc>('portal_settings');
  const existing = await settingsCol.findOne({ _id: 'main' });
  if (existing?.seeded) return;

  const base = DEFAULT_PORTAL_STATE;
  await Promise.all([
    seedList<GalleryItem>(db, 'gallery', base.gallery),
    seedList<DevelopmentWork>(db, 'works', base.works),
    seedList<WardRecord>(db, 'wards', base.wards),
    seedList<MemberRecord>(db, 'members', base.members),
    seedList<EmployeeRecord>(db, 'employees', base.employees),
    seedList<NoticeRecord>(db, 'notices', base.notices),
    seedList<ProgressTracker>(db, 'progress_trackers', base.progressTrackers),
    seedList<SchemeBeneficiary>(db, 'beneficiaries', base.beneficiaries),
    seedList<TenderRecord>(db, 'tenders', base.tenders),
    seedList<CmsModuleRow>(db, 'modules', base.modules),
  ]);

  await settingsCol.updateOne(
    { _id: 'main' },
    {
      $setOnInsert: {
        _id: 'main',
        content: base.content,
        stats: base.stats,
        seo: base.seo,
        lastPublishedAt: base.lastPublishedAt,
        hasUnpublishedDraft: base.hasUnpublishedDraft,
        updatedAt: new Date(),
      },
      $set: { seeded: true },
    },
    { upsert: true }
  );
}

export async function hasMongoAdmin(db: Db): Promise<boolean> {
  if (process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()) {
    return true;
  }
  const count = await db.collection<MongoAdminUserDoc>('admin_users').countDocuments({}, { limit: 1 });
  return count > 0;
}

export async function createMongoAdmin(
  db: Db,
  email: string,
  password: string,
  displayName: string
): Promise<AdminUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const existingCount = await db
    .collection<MongoAdminUserDoc>('admin_users')
    .countDocuments({}, { limit: 1 });
  if (existingCount > 0) {
    throw new Error('Admin account is already set up. Please sign in.');
  }
  const { salt, hash } = hashPassword(password);
  const doc: MongoAdminUserDoc = {
    _id: normalizedEmail,
    email: normalizedEmail,
    displayName: displayName.trim() || 'Gramsevak (Admin)',
    role: 'admin',
    salt,
    hash,
    createdAt: new Date(),
  };
  await db.collection<MongoAdminUserDoc>('admin_users').insertOne(doc);
  return { email: doc.email, displayName: doc.displayName, role: doc.role };
}

export async function verifyMongoAdmin(
  db: Db,
  email: string,
  password: string
): Promise<AdminUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();

  if (envEmail && envPassword && timingSafeTextEqual(normalizedEmail, envEmail)) {
    if (timingSafeTextEqual(password, envPassword)) {
      return {
        email: envEmail,
        displayName: (process.env.ADMIN_DISPLAY_NAME || 'Gramsevak (Admin)').trim(),
        role: 'admin',
      };
    }
    return null;
  }

  const user = await db.collection<MongoAdminUserDoc>('admin_users').findOne({ _id: normalizedEmail });
  if (!user) return null;
  if (!verifyPassword(password, user.salt, user.hash)) return null;
  return { email: user.email, displayName: user.displayName, role: user.role };
}

export async function createMongoSession(db: Db, user: AdminUser): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const sessionDoc: MongoSessionDoc = {
    _id: hashToken(token),
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
  };
  await db.collection<MongoSessionDoc>('admin_sessions').insertOne(sessionDoc);
  return token;
}

export async function verifyMongoSession(db: Db, token: string): Promise<AdminUser | null> {
  const doc = await db.collection<MongoSessionDoc>('admin_sessions').findOne({
    _id: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!doc) return null;
  return { email: doc.email, displayName: doc.displayName, role: doc.role };
}

export async function deleteMongoSession(db: Db, token: string): Promise<void> {
  await db.collection<MongoSessionDoc>('admin_sessions').deleteOne({ _id: hashToken(token) });
}

export async function addMongoAudit(
  db: Db,
  action: string,
  detail: string,
  actor = 'Gramsevak (Admin)'
): Promise<void> {
  const timestamp = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const id = `log-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  await db.collection<StoredDoc<AuditLogEntry>>('audit_logs').insertOne({
    _id: id,
    id,
    timestamp,
    actor,
    action,
    detail,
    createdAt: Date.now(),
  });
}

export async function loadMongoPortalState(
  db: Db,
  includePrivate: boolean,
  safeImageUrl: (url: string) => string
): Promise<PortalState> {
  const base = DEFAULT_PORTAL_STATE;
  const [
    settings,
    progressTrackers,
    gallery,
    wards,
    members,
    employees,
    works,
    notices,
    beneficiaries,
    tenders,
    taxAccounts,
    applications,
    grievances,
    modules,
    auditLogs,
  ] = await Promise.all([
    db.collection<MongoSettingsDoc>('portal_settings').findOne({ _id: 'main' }),
    db.collection<StoredDoc<ProgressTracker>>('progress_trackers').find().sort({ createdAt: 1 }).toArray(),
    db.collection<StoredDoc<GalleryItem>>('gallery').find().sort({ createdAt: -1 }).toArray(),
    db.collection<StoredDoc<WardRecord>>('wards').find().sort({ wardNo: 1 }).toArray(),
    db.collection<StoredDoc<MemberRecord>>('members').find().sort({ createdAt: 1 }).toArray(),
    db.collection<StoredDoc<EmployeeRecord>>('employees').find().sort({ createdAt: 1 }).toArray(),
    db.collection<StoredDoc<DevelopmentWork>>('works').find().sort({ createdAt: 1 }).toArray(),
    db.collection<StoredDoc<NoticeRecord>>('notices').find().sort({ createdAt: -1 }).toArray(),
    db.collection<StoredDoc<SchemeBeneficiary>>('beneficiaries').find().sort({ createdAt: -1 }).toArray(),
    db.collection<StoredDoc<TenderRecord>>('tenders').find().sort({ createdAt: -1 }).toArray(),
    includePrivate
      ? db.collection<StoredDoc<TaxAccount>>('tax_accounts').find().sort({ houseNo: 1 }).toArray()
      : Promise.resolve([]),
    includePrivate
      ? db.collection<StoredDoc<CitizenApplication>>('applications').find().sort({ createdAt: -1 }).toArray()
      : Promise.resolve([]),
    includePrivate
      ? db.collection<StoredDoc<GrievanceRecord>>('grievances').find().sort({ createdAt: -1 }).toArray()
      : Promise.resolve([]),
    includePrivate
      ? db.collection<StoredDoc<CmsModuleRow>>('modules').find().sort({ createdAt: 1 }).toArray()
      : Promise.resolve([]),
    includePrivate
      ? db.collection<StoredDoc<AuditLogEntry>>('audit_logs').find().sort({ createdAt: -1 }).limit(25).toArray()
      : Promise.resolve([]),
  ]);

  return {
    content: settings?.content || base.content,
    stats: settings?.stats || base.stats,
    seo: settings?.seo || base.seo,
    lastPublishedAt: settings?.lastPublishedAt || base.lastPublishedAt,
    hasUnpublishedDraft: Boolean(settings?.hasUnpublishedDraft),
    progressTrackers: progressTrackers.map((d) => stripMongoId(d) as ProgressTracker),
    gallery: gallery.map((d) => {
      const clean = stripMongoId(d) as GalleryItem;
      return { ...clean, imageUrl: safeImageUrl(clean.imageUrl) };
    }),
    wards: wards.map((d) => stripMongoId(d) as WardRecord),
    members: members.map((d) => stripMongoId(d) as MemberRecord),
    employees: employees.map((d) => stripMongoId(d) as EmployeeRecord),
    works: works.map((d) => {
      const clean = stripMongoId(d) as DevelopmentWork;
      return { ...clean, imageUrl: safeImageUrl(clean.imageUrl) };
    }),
    notices: notices.map((d) => stripMongoId(d) as NoticeRecord),
    declarations: base.declarations,
    beneficiaries: beneficiaries.map((d) => stripMongoId(d) as SchemeBeneficiary),
    tenders: tenders.map((d) => stripMongoId(d) as TenderRecord),
    taxAccounts: taxAccounts.map((d) => stripMongoId(d) as TaxAccount),
    applications: applications.map((d) => stripMongoId(d) as CitizenApplication),
    grievances: grievances.map((d) => stripMongoId(d) as GrievanceRecord),
    modules: modules.map((d) => stripMongoId(d) as CmsModuleRow),
    auditLogs: auditLogs.map((d) => stripMongoId(d) as AuditLogEntry),
  };
}

export async function saveMongoSiteSettings(
  db: Db,
  patch: {
    content?: SiteContent;
    stats?: VillageStats;
    seo?: SeoSettings;
    hasUnpublishedDraft?: boolean;
    lastPublishedAt?: string;
  }
): Promise<string> {
  const settingsCol = db.collection<MongoSettingsDoc>('portal_settings');
  const current = await settingsCol.findOne({ _id: 'main' });
  const lastPublishedAt = patch.lastPublishedAt || current?.lastPublishedAt || DEFAULT_PORTAL_STATE.lastPublishedAt;
  await settingsCol.updateOne(
    { _id: 'main' },
    {
      $set: {
        content: patch.content || current?.content || DEFAULT_PORTAL_STATE.content,
        stats: patch.stats || current?.stats || DEFAULT_PORTAL_STATE.stats,
        seo: patch.seo || current?.seo || DEFAULT_PORTAL_STATE.seo,
        hasUnpublishedDraft:
          typeof patch.hasUnpublishedDraft === 'boolean'
            ? patch.hasUnpublishedDraft
            : Boolean(current?.hasUnpublishedDraft),
        lastPublishedAt,
        seeded: true,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
  return lastPublishedAt;
}

export const MONGO_COLLECTION_MAP: Record<string, string> = {
  wards: 'wards',
  members: 'members',
  employees: 'employees',
  notices: 'notices',
  gallery: 'gallery',
  works: 'works',
  progress: 'progress_trackers',
  beneficiaries: 'beneficiaries',
  tenders: 'tenders',
  taxAccounts: 'tax_accounts',
  applications: 'applications',
  grievances: 'grievances',
  modules: 'modules',
};

export async function createMongoRecord<T extends { id: string }>(
  db: Db,
  collectionName: string,
  record: T
): Promise<void> {
  await db.collection<Record<string, unknown> & { _id: string }>(collectionName).insertOne({
    ...record,
    _id: record.id,
    createdAt: Date.now(),
  });
}

export async function updateMongoRecord(
  db: Db,
  collectionName: string,
  id: string,
  updates: Record<string, unknown>
): Promise<void> {
  await db.collection(collectionName).updateOne(
    { _id: id as never },
    { $set: updates }
  );
}

export async function deleteMongoRecord(
  db: Db,
  collectionName: string,
  id: string
): Promise<void> {
  await db.collection(collectionName).deleteOne({ _id: id as never });
}

export async function importPortalBackupToMongo(
  db: Db,
  data: Partial<PortalState>
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};

  if (data.content || data.stats || data.seo) {
    await saveMongoSiteSettings(db, {
      content: data.content,
      stats: data.stats,
      seo: data.seo,
      lastPublishedAt: data.lastPublishedAt,
      hasUnpublishedDraft: Boolean(data.hasUnpublishedDraft),
    });
    counts.settings = 1;
  }

  const pairs: [string, unknown[] | undefined][] = [
    ['gallery', data.gallery],
    ['works', data.works],
    ['wards', data.wards],
    ['members', data.members],
    ['employees', data.employees],
    ['notices', data.notices],
    ['progress_trackers', data.progressTrackers],
    ['beneficiaries', data.beneficiaries],
    ['tenders', data.tenders],
    ['tax_accounts', data.taxAccounts],
    ['applications', data.applications],
    ['grievances', data.grievances],
    ['modules', data.modules],
  ];

  for (const [colName, list] of pairs) {
    if (!Array.isArray(list)) continue;
    const valid = list.filter(
      (item): item is { id: string } =>
        Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string')
    );
    const col = db.collection<StoredDoc<{ id: string }>>(colName);
    await col.deleteMany({});
    if (valid.length > 0) {
      const baseTime = Date.now();
      await col.insertMany(
        valid.map((item, idx) => ({
          ...item,
          _id: item.id,
          createdAt: baseTime - idx,
        }))
      );
    }
    counts[colName] = valid.length;
  }

  return counts;
}
