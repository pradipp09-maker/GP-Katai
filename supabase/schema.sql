-- =============================================================================
-- Katai Gram Panchayat Digital Portal — Supabase PostgreSQL Schema & RLS
-- Run this script once in your Supabase Project -> SQL Editor.
-- =============================================================================

-- 1. Admin Role Mapping (links Supabase Auth users to CMS permissions)
create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null default 'admin' check (role in ('admin', 'clerk', 'editor')),
  created_at timestamptz not null default now()
);

-- 2. Single-row Site Settings (bilingual copy, contacts, SEO, publish state)
create table if not exists public.site_settings (
  id int primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  stats jsonb not null default '{}'::jsonb,
  seo jsonb not null default '{}'::jsonb,
  last_published_at text not null default '',
  has_unpublished_draft boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 3. Village Progress Trackers (tap water, toilets, electricity, waste)
create table if not exists public.progress_trackers (
  id text primary key,
  title_mr text not null,
  title_en text not null,
  covered int not null default 0,
  total int not null default 100,
  unit_label text not null,
  updated_date text not null,
  sort_order int not null default 0
);

-- 4. Categorized Photo Gallery
create table if not exists public.gallery_items (
  id text primary key,
  title_mr text not null,
  title_en text not null,
  category text not null check (category in ('GP Office', 'Gram Sabha', 'National Days', 'Mahila Sabha', 'Tree Plantation', 'Works')),
  image_url text not null,
  caption text not null,
  event_date text not null,
  created_at timestamptz not null default now()
);

-- 5. Online Tax Accounts Ledger (Namuna 8 property & water tax)
create table if not exists public.tax_accounts (
  id text primary key,
  house_no text not null unique,
  ward_no text not null,
  owner_name text not null,
  property_type text not null,
  financial_year text not null,
  property_tax int not null default 0,
  water_tax int not null default 0,
  sanitation_cess int not null default 0,
  arrears int not null default 0,
  rebate int not null default 0,
  status text not null check (status in ('Paid', 'Due')),
  receipt_no text,
  paid_date text
);

-- 6. Government Scheme Beneficiaries Directory (privacy-friendly names)
create table if not exists public.scheme_beneficiaries (
  id text primary key,
  scheme_name text not null,
  beneficiary_name text not null,
  ward_no text not null,
  fiscal_year text not null,
  benefit_label text not null,
  status text not null check (status in ('Approved', 'Disbursed', 'Under Verification')),
  created_at timestamptz not null default now()
);

-- 7. Active Tenders & Procurement Directory
create table if not exists public.tenders (
  id text primary key,
  ref_no text not null,
  title_mr text not null,
  title_en text not null,
  fund_source text not null,
  estimated_cost text not null,
  closing_date text not null,
  status text not null check (status in ('Open', 'Under Evaluation', 'Awarded', 'Closed')),
  summary text not null,
  created_at timestamptz not null default now()
);

-- 8. Core Gram Panchayat Tables
create table if not exists public.wards (
  id text primary key,
  ward_no text not null,
  ward_no_mr text not null,
  area text not null,
  member_name text not null,
  population text not null,
  contact text not null
);

create table if not exists public.members (
  id text primary key,
  name text not null,
  role text not null check (role in ('Sarpanch', 'Deputy Sarpanch', 'Member')),
  role_mr text not null,
  ward text not null,
  contact text not null,
  email text not null,
  has_portrait boolean not null default false
);

create table if not exists public.employees (
  id text primary key,
  name text not null,
  designation text not null,
  designation_mr text not null,
  mobile text not null,
  email text not null
);

create table if not exists public.development_works (
  id text primary key,
  title_mr text not null,
  title_en text not null,
  category text not null,
  fund_source text not null,
  status text not null,
  detail_line text not null,
  image_url text not null,
  image_alt text not null
);

create table if not exists public.notices (
  id text primary key,
  type text not null check (type in ('Gram Sabha', 'Tender', 'General')),
  type_mr text not null,
  title_mr text not null,
  title_en text not null,
  date text not null,
  venue_or_ref text not null,
  action_label text not null check (action_label in ('PDF', 'Details')),
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.citizen_applications (
  id text primary key,
  service_name text not null,
  applicant_name text not null,
  mobile text not null,
  ward_no text not null,
  notes text not null default '',
  submitted_date text not null,
  status text not null default 'Submitted' check (status in ('Submitted', 'Under Review', 'Approved', 'Ready for Pickup')),
  created_at timestamptz not null default now()
);

create table if not exists public.grievances (
  id text primary key,
  category text not null,
  ward_no text not null,
  citizen_name text not null,
  mobile text not null,
  description text not null,
  admin_remark text not null default '',
  submitted_date text not null,
  status text not null default 'Submitted' check (status in ('Submitted', 'In Progress', 'Resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.cms_modules (
  id text primary key,
  title text not null,
  languages text not null,
  status text not null check (status in ('Published', 'Needs Official Data', 'Draft')),
  action_label text not null,
  target_tab text not null
);

create table if not exists public.audit_logs (
  id text primary key,
  timestamp text not null,
  actor text not null,
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Row-Level Security (RLS) — Works with SUPABASE_URL + SUPABASE_ANON_KEY only
-- No service_role key required: signed-in admin JWTs are verified by Postgres.
-- =============================================================================
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.progress_trackers enable row level security;
alter table public.gallery_items enable row level security;
alter table public.tax_accounts enable row level security;
alter table public.scheme_beneficiaries enable row level security;
alter table public.tenders enable row level security;
alter table public.wards enable row level security;
alter table public.members enable row level security;
alter table public.employees enable row level security;
alter table public.development_works enable row level security;
alter table public.notices enable row level security;
alter table public.citizen_applications enable row level security;
alter table public.grievances enable row level security;
alter table public.cms_modules enable row level security;
alter table public.audit_logs enable row level security;

-- Helper function: checks if the current JWT user belongs to public.admin_profiles
create or replace function public.is_gp_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
  );
$$;

-- Drop older policies safely if re-running this script
drop policy if exists "Admins read own profile" on public.admin_profiles;
drop policy if exists "Public read site_settings" on public.site_settings;
drop policy if exists "Public read progress_trackers" on public.progress_trackers;
drop policy if exists "Public read gallery_items" on public.gallery_items;
drop policy if exists "Public read scheme_beneficiaries" on public.scheme_beneficiaries;
drop policy if exists "Public read tenders" on public.tenders;
drop policy if exists "Public read wards" on public.wards;
drop policy if exists "Public read members" on public.members;
drop policy if exists "Public read employees" on public.employees;
drop policy if exists "Public read development_works" on public.development_works;
drop policy if exists "Public read notices" on public.notices;

drop policy if exists "Admins manage site_settings" on public.site_settings;
drop policy if exists "Admins manage progress_trackers" on public.progress_trackers;
drop policy if exists "Admins manage gallery_items" on public.gallery_items;
drop policy if exists "Admins manage tax_accounts" on public.tax_accounts;
drop policy if exists "Admins manage scheme_beneficiaries" on public.scheme_beneficiaries;
drop policy if exists "Admins manage tenders" on public.tenders;
drop policy if exists "Admins manage wards" on public.wards;
drop policy if exists "Admins manage members" on public.members;
drop policy if exists "Admins manage employees" on public.employees;
drop policy if exists "Admins manage development_works" on public.development_works;
drop policy if exists "Admins manage notices" on public.notices;
drop policy if exists "Admins manage citizen_applications" on public.citizen_applications;
drop policy if exists "Admins manage grievances" on public.grievances;
drop policy if exists "Admins manage cms_modules" on public.cms_modules;
drop policy if exists "Admins manage audit_logs" on public.audit_logs;

drop policy if exists "Public submit citizen_applications" on public.citizen_applications;
drop policy if exists "Public submit grievances" on public.grievances;

-- Admin profile: authenticated users can read ONLY their own membership row
create policy "Admins read own profile" on public.admin_profiles
  for select using (auth.uid() = user_id);

-- Public read policies for non-sensitive civic tables
create policy "Public read site_settings" on public.site_settings for select using (true);
create policy "Public read progress_trackers" on public.progress_trackers for select using (true);
create policy "Public read gallery_items" on public.gallery_items for select using (true);
create policy "Public read scheme_beneficiaries" on public.scheme_beneficiaries for select using (true);
create policy "Public read tenders" on public.tenders for select using (true);
create policy "Public read wards" on public.wards for select using (true);
create policy "Public read members" on public.members for select using (true);
create policy "Public read employees" on public.employees for select using (true);
create policy "Public read development_works" on public.development_works for select using (true);
create policy "Public read notices" on public.notices for select using (true);

-- Public insert-only policies for citizen requests (cannot read or alter others' rows)
create policy "Public submit citizen_applications" on public.citizen_applications
  for insert with check (status = 'Submitted');

create policy "Public submit grievances" on public.grievances
  for insert with check (status = 'Submitted' and admin_remark = '');

-- Full CMS access exclusively for users verified in public.admin_profiles
create policy "Admins manage site_settings" on public.site_settings
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage progress_trackers" on public.progress_trackers
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage gallery_items" on public.gallery_items
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage tax_accounts" on public.tax_accounts
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage scheme_beneficiaries" on public.scheme_beneficiaries
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage tenders" on public.tenders
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage wards" on public.wards
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage members" on public.members
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage employees" on public.employees
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage development_works" on public.development_works
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage notices" on public.notices
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage citizen_applications" on public.citizen_applications
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage grievances" on public.grievances
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage cms_modules" on public.cms_modules
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

create policy "Admins manage audit_logs" on public.audit_logs
  for all using (public.is_gp_admin()) with check (public.is_gp_admin());

-- =============================================================================
-- Scoped Public Lookup RPCs (no direct table SELECT exposed to anon users)
-- =============================================================================
create or replace function public.lookup_tax_accounts(search_term text)
returns setof public.tax_accounts
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  cleaned text := regexp_replace(coalesce(trim(search_term), ''), '[%_,().*]', '', 'g');
begin
  if length(cleaned) < 2 then
    return;
  end if;

  return query
    select *
    from public.tax_accounts
    where house_no ilike '%' || cleaned || '%'
       or owner_name ilike '%' || cleaned || '%'
    order by house_no asc
    limit 10;
end;
$$;

grant execute on function public.lookup_tax_accounts(text) to anon, authenticated;

create or replace function public.track_citizen_request(tracking_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  clean_id text := upper(trim(coalesce(tracking_id, '')));
  grv_row record;
  app_row record;
begin
  if length(clean_id) < 4 or length(clean_id) > 32 then
    return null;
  end if;

  if clean_id like 'GRV-%' then
    select id, category, ward_no, citizen_name, description, admin_remark, submitted_date, status
      into grv_row
      from public.grievances
      where upper(id) = clean_id
      limit 1;
    if found then
      return jsonb_build_object(
        'kind', 'grievance',
        'record', jsonb_build_object(
          'id', grv_row.id,
          'category', grv_row.category,
          'wardNo', grv_row.ward_no,
          'citizenName', grv_row.citizen_name,
          'description', grv_row.description,
          'adminRemark', grv_row.admin_remark,
          'submittedDate', grv_row.submitted_date,
          'status', grv_row.status
        )
      );
    end if;
    return null;
  end if;

  select id, service_name, applicant_name, ward_no, notes, submitted_date, status
    into app_row
    from public.citizen_applications
    where upper(id) = clean_id
    limit 1;
  if found then
    return jsonb_build_object(
      'kind', 'application',
      'record', jsonb_build_object(
        'id', app_row.id,
        'serviceName', app_row.service_name,
        'applicantName', app_row.applicant_name,
        'wardNo', app_row.ward_no,
        'notes', app_row.notes,
        'submittedDate', app_row.submitted_date,
        'status', app_row.status
      )
    );
  end if;
  return null;
end;
$$;

grant execute on function public.track_citizen_request(text) to anon, authenticated;

-- =============================================================================
-- 9. Supabase Storage Bucket for Official Documents & Text Files
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gp-documents',
  'gp-documents',
  true,
  15728640,
  array[
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do nothing;

drop policy if exists "Public read gp-documents" on storage.objects;
drop policy if exists "Admins upload gp-documents" on storage.objects;
drop policy if exists "Admins update gp-documents" on storage.objects;
drop policy if exists "Admins delete gp-documents" on storage.objects;

create policy "Public read gp-documents" on storage.objects
  for select using (bucket_id = 'gp-documents');

create policy "Admins upload gp-documents" on storage.objects
  for insert with check (bucket_id = 'gp-documents' and public.is_gp_admin());

create policy "Admins update gp-documents" on storage.objects
  for update using (bucket_id = 'gp-documents' and public.is_gp_admin());

create policy "Admins delete gp-documents" on storage.objects
  for delete using (bucket_id = 'gp-documents' and public.is_gp_admin());

-- =============================================================================
-- After creating your admin user in Authentication -> Users, grant CMS access:
-- insert into public.admin_profiles (user_id, email, display_name, role)
-- values ('<USER_UUID_HERE>', 'admin@yourdomain.gov.in', 'Gramsevak (Admin)', 'admin');
-- =============================================================================
