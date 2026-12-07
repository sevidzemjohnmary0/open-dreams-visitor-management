-- Open Dreams Visitor Management System - Supabase SQL Schema & RLS Policies
-- Paste and run this entire script in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Staff Users / Admin Directory Table
create table if not exists public.staff_users (
  id text primary key default ('staff-' || lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null check (length(trim(role)) > 0),
  status text not null default 'Active' check (status in ('Active', 'Invited')),
  last_active text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_staff_users_updated_at on public.staff_users;
create trigger trg_staff_users_updated_at
  before update on public.staff_users
  for each row execute function public.set_updated_at();

-- 3. Organization Settings Table
create table if not exists public.organization_settings (
  id text primary key default 'default',
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  org_name text not null default 'Open Dreams',
  address text not null default 'Mile 2, N11, Bamenda',
  contact_email text not null default 'opendreams.checkin@gmail.com',
  contact_phone text not null default '+237 676 836 547',
  day_start_time text not null default '08:00',
  closing_time text not null default '17:00',
  pending_sign_out_grace_minutes integer not null default 10,
  operating_hours text not null default 'Mon – Fri · 8:00 AM – 5:00 PM',
  timezone text not null default 'Africa/Douala (WAT)',
  welcome_message text not null default 'Welcome to Open Dreams. Please sign in with your phone number for a quick visit.',
  enabled_purposes text[] not null default array[
    'Applications',
    'Inquiries',
    'Delivery',
    'Consultation',
    'Meeting',
    'Event',
    'Other'
  ],
  notify_on_check_in boolean not null default true,
  notify_on_overstay boolean not null default true,
  qr_auto_reset_seconds integer not null default 20,
  qr_require_phone boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_organization_settings_updated_at on public.organization_settings;
create trigger trg_organization_settings_updated_at
  before update on public.organization_settings
  for each row execute function public.set_updated_at();

-- 4. Visitors Table (Main Check-In / Sign-Out Log)
create table if not exists public.visitors (
  id text primary key default ('REC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  full_name text not null,
  email text,
  phone_number text not null,
  normalized_phone text not null,
  purpose text not null,
  custom_purpose text,
  host_name text not null default 'Front Desk',
  notes text,
  checked_in_by text,
  signed_out_by text,
  check_in_time timestamptz not null default now(),
  check_out_time timestamptz,
  status text not null default 'Inside' check (status in ('Inside', 'Completed', 'Pending Sign-Out')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists visitors_check_in_time_idx on public.visitors (check_in_time desc);
create index if not exists visitors_normalized_phone_idx on public.visitors (normalized_phone);

-- Database-level guard: a visitor phone number can only have one active (uncompleted) visit at a time
create unique index if not exists visitors_one_active_visit_per_phone_idx
  on public.visitors (normalized_phone)
  where check_out_time is null;

drop trigger if exists trg_visitors_updated_at on public.visitors;
create trigger trg_visitors_updated_at
  before update on public.visitors
  for each row execute function public.set_updated_at();

-- 5. Activity Events Table (Reception Feed & Notifications)
create table if not exists public.activity_events (
  id text primary key default ('ACT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  record_id text not null references public.visitors(id) on delete cascade,
  phone_number text not null,
  visitor_name text not null,
  action text not null check (action in ('check_in', 'check_out', 'pending_alert')),
  purpose text not null,
  custom_purpose text,
  actor_name text,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists activity_events_timestamp_idx on public.activity_events (timestamp desc);

-- 6. Report History Table (Generated Weekly & Monthly Summaries)
create table if not exists public.report_history (
  id text primary key default ('RPT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  cadence text not null check (cadence in ('Weekly', 'Monthly')),
  period_label text not null,
  generated_at timestamptz not null default now(),
  total_visitors integer not null default 0,
  avg_duration_minutes integer not null default 0,
  format text not null check (format in ('CSV', 'Summary')),
  created_at timestamptz not null default now()
);

create index if not exists report_history_generated_at_idx on public.report_history (generated_at desc);

-- 7. Helper Functions for RLS Authorization
create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_users su
    where su.status = 'Active'
      and (su.auth_user_id = auth.uid() or su.user_id = auth.uid())
  );
$$;

create or replace function public.is_tech_team_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_users su
    where su.status = 'Active'
      and lower(trim(su.role)) = 'tech team'
      and (su.auth_user_id = auth.uid() or su.user_id = auth.uid())
  );
$$;

-- 8. Enable Row Level Security (RLS) on Every Table
alter table public.staff_users enable row level security;
alter table public.organization_settings enable row level security;
alter table public.visitors enable row level security;
alter table public.activity_events enable row level security;
alter table public.report_history enable row level security;

-- Staff Users Policies (authenticated owner or active Open Dreams staff)
drop policy if exists "staff_users_select_auth" on public.staff_users;
create policy "staff_users_select_auth"
  on public.staff_users for select
  to authenticated
  using (auth.uid() = user_id or auth.uid() = auth_user_id or public.is_active_staff());

drop policy if exists "staff_users_insert_auth" on public.staff_users;
create policy "staff_users_insert_auth"
  on public.staff_users for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_tech_team_staff()
      or not exists (select 1 from public.staff_users)
    )
  );

drop policy if exists "staff_users_update_auth" on public.staff_users;
create policy "staff_users_update_auth"
  on public.staff_users for update
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff())
  with check (auth.uid() = user_id or public.is_tech_team_staff());

drop policy if exists "staff_users_delete_auth" on public.staff_users;
create policy "staff_users_delete_auth"
  on public.staff_users for delete
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff());

-- Organization Settings Policies
drop policy if exists "org_settings_select_auth" on public.organization_settings;
create policy "org_settings_select_auth"
  on public.organization_settings for select
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "org_settings_insert_auth" on public.organization_settings;
create policy "org_settings_insert_auth"
  on public.organization_settings for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "org_settings_update_auth" on public.organization_settings;
create policy "org_settings_update_auth"
  on public.organization_settings for update
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff())
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "org_settings_delete_auth" on public.organization_settings;
create policy "org_settings_delete_auth"
  on public.organization_settings for delete
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff());

-- Visitors Policies
drop policy if exists "visitors_select_auth" on public.visitors;
create policy "visitors_select_auth"
  on public.visitors for select
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "visitors_insert_auth" on public.visitors;
create policy "visitors_insert_auth"
  on public.visitors for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "visitors_update_auth" on public.visitors;
create policy "visitors_update_auth"
  on public.visitors for update
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff())
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "visitors_delete_auth" on public.visitors;
create policy "visitors_delete_auth"
  on public.visitors for delete
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff());

-- Activity Events Policies
drop policy if exists "activity_select_auth" on public.activity_events;
create policy "activity_select_auth"
  on public.activity_events for select
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "activity_insert_auth" on public.activity_events;
create policy "activity_insert_auth"
  on public.activity_events for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "activity_delete_auth" on public.activity_events;
create policy "activity_delete_auth"
  on public.activity_events for delete
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff());

-- Report History Policies
drop policy if exists "reports_select_auth" on public.report_history;
create policy "reports_select_auth"
  on public.report_history for select
  to authenticated
  using (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "reports_insert_auth" on public.report_history;
create policy "reports_insert_auth"
  on public.report_history for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_active_staff());

drop policy if exists "reports_delete_auth" on public.report_history;
create policy "reports_delete_auth"
  on public.report_history for delete
  to authenticated
  using (auth.uid() = user_id or public.is_tech_team_staff());

-- 9. Secure Public Portal RPCs (allows QR visitor check-in/out without exposing direct table reads)
create or replace function public.get_public_org_settings()
returns table (
  org_name text,
  address text,
  contact_phone text,
  welcome_message text,
  enabled_purposes text[],
  qr_auto_reset_seconds integer,
  qr_require_phone boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    org_name,
    address,
    contact_phone,
    welcome_message,
    enabled_purposes,
    qr_auto_reset_seconds,
    qr_require_phone
  from public.organization_settings
  where id = 'default'
  limit 1;
$$;

create or replace function public.get_admin_login_profiles()
returns table (
  id text,
  name text,
  email text,
  role text,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select id, name, email, role, status
  from public.staff_users
  where status = 'Active'
  order by
    case role
      when 'Tech Team' then 1
      when 'National Coordinator' then 2
      when 'Regional Coordinator' then 3
      else 4
    end,
    created_at asc;
$$;

create or replace function public.public_visitor_sign_in(
  p_full_name text,
  p_email text,
  p_phone_number text,
  p_normalized_phone text,
  p_purpose text,
  p_custom_purpose text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.visitors%rowtype;
  v_owner_id uuid;
  v_inserted public.visitors%rowtype;
  v_now timestamptz := now();
  v_record_id text := 'REC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  v_act_id text := 'ACT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_normalized_phone), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Full name and phone number are required.');
  end if;

  select * into v_existing
  from public.visitors
  where normalized_phone = p_normalized_phone
    and check_out_time is null
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'error', 'You are already signed in and must sign out before starting another visit.',
      'active_visit', row_to_json(v_existing)::jsonb
    );
  end if;

  select user_id into v_owner_id
  from public.organization_settings
  where id = 'default'
  limit 1;

  if v_owner_id is null then
    select user_id into v_owner_id
    from public.staff_users
    order by created_at asc
    limit 1;
  end if;

  insert into public.visitors (
    id,
    user_id,
    full_name,
    email,
    phone_number,
    normalized_phone,
    purpose,
    custom_purpose,
    host_name,
    check_in_time,
    check_out_time,
    status
  )
  values (
    v_record_id,
    v_owner_id,
    trim(p_full_name),
    nullif(trim(coalesce(p_email, '')), ''),
    trim(p_phone_number),
    trim(p_normalized_phone),
    p_purpose,
    nullif(trim(coalesce(p_custom_purpose, '')), ''),
    'Front Desk',
    v_now,
    null,
    'Inside'
  )
  returning * into v_inserted;

  insert into public.activity_events (
    id,
    user_id,
    record_id,
    phone_number,
    visitor_name,
    action,
    purpose,
    custom_purpose,
    timestamp
  )
  values (
    v_act_id,
    v_owner_id,
    v_inserted.id,
    v_inserted.phone_number,
    v_inserted.full_name,
    'check_in',
    v_inserted.purpose,
    v_inserted.custom_purpose,
    v_now
  );

  return jsonb_build_object(
    'ok', true,
    'visitor', row_to_json(v_inserted)::jsonb
  );
exception
  when unique_violation then
    select * into v_existing
    from public.visitors
    where normalized_phone = p_normalized_phone
      and check_out_time is null
    limit 1;

    return jsonb_build_object(
      'ok', false,
      'error', 'You are already signed in and must sign out before starting another visit.',
      'active_visit', row_to_json(v_existing)::jsonb
    );
end;
$$;

create or replace function public.public_find_active_visits_by_phone(
  p_normalized_phone text
)
returns table (
  record_key text,
  full_name text,
  purpose text,
  custom_purpose text,
  check_in_time timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    id as record_key,
    full_name,
    purpose,
    custom_purpose,
    check_in_time
  from public.visitors
  where normalized_phone = trim(p_normalized_phone)
    and check_out_time is null
    and status <> 'Completed'
  order by check_in_time desc;
$$;

create or replace function public.public_visitor_sign_out(
  p_record_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated public.visitors%rowtype;
  v_now timestamptz := now();
  v_act_id text := 'ACT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  update public.visitors
  set
    check_out_time = v_now,
    status = 'Completed'
  where id = p_record_id
    and check_out_time is null
    and status <> 'Completed'
  returning * into v_updated;

  if not found then
    return null;
  end if;

  insert into public.activity_events (
    id,
    user_id,
    record_id,
    phone_number,
    visitor_name,
    action,
    purpose,
    custom_purpose,
    timestamp
  )
  values (
    v_act_id,
    v_updated.user_id,
    v_updated.id,
    v_updated.phone_number,
    v_updated.full_name,
    'check_out',
    v_updated.purpose,
    v_updated.custom_purpose,
    v_now
  );

  return jsonb_build_object(
    'fullName', v_updated.full_name,
    'purpose', v_updated.purpose,
    'customPurpose', v_updated.custom_purpose,
    'departureIso', v_now
  );
end;
$$;

create or replace function public.claim_org_ownership_on_first_login()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if v_uid is null then
    return;
  end if;

  update public.staff_users
  set auth_user_id = v_uid
  where lower(email) = v_email
    and auth_user_id is null;

  if public.is_active_staff() then
    update public.visitors set user_id = v_uid where user_id is null;
    update public.activity_events set user_id = v_uid where user_id is null;
  end if;
end;
$$;

grant execute on function public.get_public_org_settings() to anon, authenticated;
grant execute on function public.get_admin_login_profiles() to anon, authenticated;
grant execute on function public.public_visitor_sign_in(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.public_find_active_visits_by_phone(text) to anon, authenticated;
grant execute on function public.public_visitor_sign_out(text) to anon, authenticated;
grant execute on function public.claim_org_ownership_on_first_login() to authenticated;
