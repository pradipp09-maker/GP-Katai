export type LanguageMode = 'both' | 'mr' | 'en';

export type PageRoute =
  | 'home'
  | 'profile'
  | 'services'
  | 'finances'
  | 'gallery'
  | 'notices'
  | 'contact'
  | 'admin';

export type ProfileTab = 'profile' | 'wards' | 'members' | 'employees';

export type ServicesTab = 'certificates' | 'declarations' | 'rti';

export type ContactTab = 'grievances' | 'feedback' | 'contact';

export type CmsTab =
  | 'overview'
  | 'bilingual'
  | 'records'
  | 'community'
  | 'uploads'
  | 'governance';

export type ModuleStatus = 'Published' | 'Needs Official Data' | 'Draft';

export type ApplicationStatus = 'Submitted' | 'Under Review' | 'Approved' | 'Ready for Pickup';

export type GrievanceStatus = 'Submitted' | 'In Progress' | 'Resolved';

export type GrievanceCategory =
  | 'Water Supply'
  | 'Roads & Drainage'
  | 'Streetlights'
  | 'Sanitation'
  | 'Tax / Certificate'
  | 'General';

export type GalleryCategory =
  | 'GP Office'
  | 'Gram Sabha'
  | 'National Days'
  | 'Mahila Sabha'
  | 'Tree Plantation'
  | 'Works';

export interface BilingualText {
  mr: string;
  en: string;
}

export interface SiteContent {
  heroHeadingMr: string;
  heroHeadingEn: string;
  heroSubtitleMr: string;
  heroSubtitleEn: string;
  gpCode: string;
  estYear: string;
  locationMr: string;
  locationEn: string;
  welcomeHeadingMr: string;
  welcomeHeadingEn: string;
  welcomeBodyMr: string;
  welcomeBodyEn: string;
  historyBodyMr: string;
  historyBodyEn: string;
  officeHours: string;
  email: string;
  phone: string;
  pinCode: string;
  lgdCode: string;
  nextGramSabha: string;
  financialYear: string;
}

export interface VillageStats {
  totalPopulation: string;
  maleCount: string;
  femaleCount: string;
  householdsAndWards: string;
  schoolsAndAnganwadi: string;
  annualBudget: string;
  totalArea: string;
  categorySC: string;
  categoryST: string;
  categoryOBC: string;
  categoryGeneral: string;
  tiedFund15FC: string;
  untiedFund15FC: string;
  ownSourceRevenue: string;
}

export interface ProgressTracker {
  id: string;
  titleMr: string;
  titleEn: string;
  covered: number;
  total: number;
  unitLabel: string;
  updatedDate: string;
}

export interface GalleryItem {
  id: string;
  titleMr: string;
  titleEn: string;
  category: GalleryCategory;
  imageUrl: string;
  caption: string;
  eventDate: string;
}

export interface TaxAccount {
  id: string;
  houseNo: string;
  wardNo: string;
  ownerName: string;
  propertyType: string;
  financialYear: string;
  propertyTax: number;
  waterTax: number;
  sanitationCess: number;
  arrears: number;
  rebate: number;
  status: 'Paid' | 'Due';
  receiptNo?: string;
  paidDate?: string;
}

export interface SchemeBeneficiary {
  id: string;
  schemeName: string;
  beneficiaryName: string;
  wardNo: string;
  fiscalYear: string;
  benefitLabel: string;
  status: 'Approved' | 'Disbursed' | 'Under Verification';
}

export interface TenderRecord {
  id: string;
  refNo: string;
  titleMr: string;
  titleEn: string;
  fundSource: string;
  estimatedCost: string;
  closingDate: string;
  status: 'Open' | 'Under Evaluation' | 'Awarded' | 'Closed';
  summary: string;
}

export interface WardRecord {
  id: string;
  wardNo: string;
  wardNoMr: string;
  area: string;
  memberName: string;
  population: string;
  contact: string;
}

export interface MemberRecord {
  id: string;
  name: string;
  role: 'Sarpanch' | 'Deputy Sarpanch' | 'Member';
  roleMr: string;
  ward: string;
  contact: string;
  email: string;
  hasPortrait?: boolean;
}

export interface EmployeeRecord {
  id: string;
  name: string;
  designation: string;
  designationMr: string;
  mobile: string;
  email: string;
}

export interface DevelopmentWork {
  id: string;
  titleMr: string;
  titleEn: string;
  category: string;
  fundSource: string;
  status: string;
  detailLine: string;
  imageUrl: string;
  imageAlt: string;
}

export interface NoticeRecord {
  id: string;
  type: 'Gram Sabha' | 'Tender' | 'General';
  typeMr: string;
  titleMr: string;
  titleEn: string;
  date: string;
  venueOrRef: string;
  actionLabel: 'PDF' | 'Details';
  summary: string;
  documentUrl?: string;
  documentName?: string;
}

export interface DeclarationForm {
  id: string;
  titleMr: string;
  titleEn: string;
  format: string;
  description: string;
  fields: string[];
}

export interface CitizenApplication {
  id: string;
  serviceName: string;
  applicantName: string;
  mobile: string;
  wardNo: string;
  notes: string;
  submittedDate: string;
  status: ApplicationStatus;
}

export interface GrievanceRecord {
  id: string;
  category: GrievanceCategory;
  wardNo: string;
  citizenName: string;
  mobile: string;
  description: string;
  adminRemark: string;
  submittedDate: string;
  status: GrievanceStatus;
}

export interface CmsModuleRow {
  id: string;
  title: string;
  languages: string;
  status: ModuleStatus;
  actionLabel: string;
  targetTab: CmsTab;
}

export interface SeoSettings {
  metaTitleMr: string;
  metaTitleEn: string;
  metaDescription: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface AdminUser {
  email: string;
  displayName: string;
  role: string;
}

export interface PortalState {
  content: SiteContent;
  stats: VillageStats;
  progressTrackers: ProgressTracker[];
  gallery: GalleryItem[];
  taxAccounts: TaxAccount[];
  beneficiaries: SchemeBeneficiary[];
  tenders: TenderRecord[];
  wards: WardRecord[];
  members: MemberRecord[];
  employees: EmployeeRecord[];
  works: DevelopmentWork[];
  notices: NoticeRecord[];
  declarations: DeclarationForm[];
  applications: CitizenApplication[];
  grievances: GrievanceRecord[];
  modules: CmsModuleRow[];
  seo: SeoSettings;
  auditLogs: AuditLogEntry[];
  lastPublishedAt: string;
  hasUnpublishedDraft: boolean;
}
