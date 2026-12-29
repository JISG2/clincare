-- ============================================================
-- Dental SaaS — Esquema inicial (Postgres / Supabase)
-- Ruta de producción. El demo local usa .data/demo.json.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Tablas
-- ------------------------------------------------------------

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/Mexico_City',
  phone text,
  address text,
  opening_hours jsonb,
  consultation_price_cents integer not null default 80000
    check (consultation_price_cents >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id),
  full_name text not null,
  role text not null check (role in ('admin', 'reception')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  first_name text not null,
  last_name text not null,
  birth_date date,
  sex text check (sex in ('female', 'male', 'other')),
  phone text not null,
  email text,
  address text,
  emergency_contact text,
  guardian_name text,
  guardian_phone text,
  admin_notes text,
  whatsapp_opt_in boolean not null default false,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.practitioners (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  profile_id uuid references public.profiles(id),
  display_name text not null,
  color text,
  active boolean not null default true
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null references public.patients(id),
  practitioner_id uuid references public.practitioners(id),
  starts_at timestamptz not null,
  duration_min int not null default 30,
  reason text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'confirmed', 'arrived', 'in_progress',
                      'completed', 'cancelled', 'no_show')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointment_status_history (
  id bigint generated always as identity primary key,
  clinic_id uuid not null references public.clinics(id),
  appointment_id uuid not null references public.appointments(id),
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id),
  changed_at timestamptz not null default now(),
  note text
);

create table if not exists public.medical_histories (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null unique references public.patients(id),
  reason text,
  medical_background text,
  dental_background text,
  allergies text,
  medications text,
  conditions text,
  surgeries text,
  habits text,
  incomplete boolean not null default true,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinical_notes (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null references public.patients(id),
  appointment_id uuid references public.appointments(id),
  author_id uuid references public.profiles(id),
  status text not null default 'draft' check (status in ('draft', 'final')),
  reason text,
  observations text,
  diagnosis text,
  procedures text,
  plan text,
  evolution text,
  finalized_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.odontogram_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null references public.patients(id),
  tooth text not null check (tooth ~ '^[1-4][1-8]$'),
  condition text not null check (condition in (
    'healthy', 'caries', 'restoration', 'missing', 'endodontics',
    'crown', 'implant', 'extraction_indicated', 'sealant', 'other'
  )),
  stage text not null default 'observed' check (stage in ('observed', 'planned', 'performed')),
  note text,
  author_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  key text not null,
  name text not null,
  language text not null default 'es_MX',
  body_preview text,
  active boolean not null default true,
  unique (clinic_id, key)
);

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid references public.patients(id),
  appointment_id uuid references public.appointments(id),
  type text not null,
  direction text not null default 'outbound' check (direction in ('outbound', 'inbound')),
  provider text not null check (provider in ('cloud_api', 'deep_link')),
  to_phone text not null,
  template_key text,
  body text,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'read', 'replied', 'failed')),
  external_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_jobs (
  id bigint generated always as identity primary key,
  clinic_id uuid not null references public.clinics(id),
  appointment_id uuid not null references public.appointments(id),
  type text not null,
  send_at timestamptz not null,
  sent_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  unique (appointment_id, type)
);

create table if not exists public.cash_sessions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  opened_by uuid not null references public.profiles(id),
  opened_at timestamptz not null default now(),
  opening_amount_cents integer not null default 0 check (opening_amount_cents >= 0),
  closed_by uuid references public.profiles(id),
  closed_at timestamptz,
  counted_amount_cents integer,
  expected_amount_cents integer,
  difference_cents integer,
  status text not null default 'open' check (status in ('open', 'closed')),
  note text
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  patient_id uuid not null references public.patients(id),
  appointment_id uuid references public.appointments(id),
  kind text not null check (kind in ('charge', 'payment', 'adjustment', 'reversal')),
  amount_cents integer not null,
  currency text not null default 'MXN',
  concept text not null,
  method text check (method in ('cash', 'transfer', 'card', 'other')),
  reference text,
  related_entry_id uuid references public.ledger_entries(id),
  cash_session_id uuid references public.cash_sessions(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text,
  note text,
  check (amount_cents <> 0),
  check (
    (kind = 'charge' and amount_cents > 0) or
    (kind = 'payment' and amount_cents < 0) or
    (kind = 'adjustment') or
    (kind = 'reversal')
  )
);

create table if not exists public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id),
  payment_entry_id uuid not null references public.ledger_entries(id),
  charge_entry_id uuid not null references public.ledger_entries(id),
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default now(),
  voided_at timestamptz
);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  clinic_id uuid references public.clinics(id),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity text not null,
  entity_id text,
  data jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Índices
-- ------------------------------------------------------------

create index if not exists patients_clinic_name_idx
  on public.patients (clinic_id, last_name, first_name);
create index if not exists patients_clinic_phone_idx
  on public.patients (clinic_id, phone);
create index if not exists appointments_clinic_starts_idx
  on public.appointments (clinic_id, starts_at);
create index if not exists appointments_practitioner_starts_idx
  on public.appointments (practitioner_id, starts_at);
create index if not exists clinical_notes_patient_idx
  on public.clinical_notes (clinic_id, patient_id, created_at desc);
create index if not exists ledger_entries_patient_idx
  on public.ledger_entries (clinic_id, patient_id, created_at desc);
create index if not exists odontogram_events_patient_idx
  on public.odontogram_events (clinic_id, patient_id, created_at desc);
create index if not exists ledger_entries_clinic_idx
  on public.ledger_entries (clinic_id, created_at desc);
create index if not exists ledger_entries_cash_idx
  on public.ledger_entries (cash_session_id);
create index if not exists payment_allocations_payment_idx
  on public.payment_allocations (payment_entry_id);
create index if not exists payment_allocations_charge_idx
  on public.payment_allocations (charge_entry_id);
create index if not exists cash_sessions_clinic_idx
  on public.cash_sessions (clinic_id, status);
-- Una sola caja abierta por clínica (caja del día compartida).
create unique index if not exists cash_sessions_one_open_idx
  on public.cash_sessions (clinic_id) where status = 'open';
create index if not exists whatsapp_messages_clinic_idx
  on public.whatsapp_messages (clinic_id, created_at desc);
create index if not exists notification_jobs_due_idx
  on public.notification_jobs (status, send_at);

-- ------------------------------------------------------------
-- Helpers
-- ------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists patients_set_updated_at on public.patients;
create trigger patients_set_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

drop trigger if exists whatsapp_messages_set_updated_at on public.whatsapp_messages;
create trigger whatsapp_messages_set_updated_at
  before update on public.whatsapp_messages
  for each row execute function public.set_updated_at();

-- El odontograma es append-only: las correcciones se registran como eventos nuevos.
create or replace function public.prevent_odontogram_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Los eventos del odontograma no se modifican ni se borran';
end;
$$;

drop trigger if exists odontogram_events_no_update on public.odontogram_events;
create trigger odontogram_events_no_update
  before update on public.odontogram_events
  for each row execute function public.prevent_odontogram_mutation();

drop trigger if exists odontogram_events_no_delete on public.odontogram_events;
create trigger odontogram_events_no_delete
  before delete on public.odontogram_events
  for each row execute function public.prevent_odontogram_mutation();

-- Perfil del usuario autenticado, sin pasar por RLS.
create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.profiles
  where id = auth.uid() and active
  limit 1;
$$;

create or replace function public.current_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select clinic_id
  from public.profiles
  where id = auth.uid() and active
  limit 1;
$$;

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid() and active
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_role() = 'admin', false);
$$;

-- ------------------------------------------------------------
-- Perfil automático al crear usuario en Supabase Auth
-- metadata esperada: clinic_id, full_name, role
-- ------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, clinic_id, full_name, role)
  values (
    new.id,
    (new.raw_user_meta_data->>'clinic_id')::uuid,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce(new.raw_user_meta_data->>'role', 'reception')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------

alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.practitioners enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_status_history enable row level security;
alter table public.medical_histories enable row level security;
alter table public.clinical_notes enable row level security;
alter table public.whatsapp_templates enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.cash_sessions enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.audit_events enable row level security;

-- Limpieza de políticas previas (idempotente, solo tablas de la app)
do $$
declare
  table_name text;
  policy_name text;
begin
  foreach table_name in array array[
    'clinics', 'profiles', 'patients', 'practitioners', 'appointments',
    'appointment_status_history', 'medical_histories', 'clinical_notes',
    'whatsapp_templates', 'whatsapp_messages', 'notification_jobs',
    'cash_sessions', 'ledger_entries', 'payment_allocations', 'audit_events'
  ]
  loop
    for policy_name in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = table_name
    loop
      execute format(
        'drop policy if exists %I on public.%I',
        policy_name, table_name
      );
    end loop;
  end loop;
end $$;

-- clinics: cada usuario ve su clínica; solo admin la edita.
create policy clinics_select on public.clinics
  for select to authenticated
  using (id = public.current_clinic_id());
create policy clinics_update on public.clinics
  for update to authenticated
  using (id = public.current_clinic_id() and public.is_admin())
  with check (id = public.current_clinic_id() and public.is_admin());

-- profiles: mismo consultorio. Admin puede editar perfiles.
create policy profiles_select on public.profiles
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy profiles_update on public.profiles
  for update to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

-- patients / appointments: todo el equipo del consultorio.
create policy patients_select on public.patients
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy patients_insert on public.patients
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
create policy patients_update on public.patients
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

create policy practitioners_select on public.practitioners
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy practitioners_write on public.practitioners
  for all to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

create policy appointments_select on public.appointments
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy appointments_insert on public.appointments
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
create policy appointments_update on public.appointments
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

create policy appointment_history_select on public.appointment_status_history
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy appointment_history_insert on public.appointment_status_history
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

-- Datos clínicos: solo el odontólogo / admin.
create policy medical_histories_admin on public.medical_histories
  for all to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

create policy clinical_notes_admin on public.clinical_notes
  for all to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

-- Odontograma: solo el odontólogo / admin, y solo lectura + inserción.
create policy odontogram_events_select on public.odontogram_events
  for select to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin());
create policy odontogram_events_insert on public.odontogram_events
  for insert to authenticated
  with check (
    clinic_id = public.current_clinic_id()
    and author_id = auth.uid()
    and public.is_admin()
  );

-- WhatsApp: lectura del consultorio; escritura desde app y webhook.
create policy whatsapp_templates_select on public.whatsapp_templates
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy whatsapp_templates_admin on public.whatsapp_templates
  for all to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

create policy whatsapp_messages_select on public.whatsapp_messages
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy whatsapp_messages_insert on public.whatsapp_messages
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
create policy whatsapp_messages_update on public.whatsapp_messages
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

create policy notification_jobs_admin on public.notification_jobs
  for all to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

-- Caja: una sola caja compartida por clínica; todo el equipo la ve y opera.
create policy cash_sessions_select on public.cash_sessions
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy cash_sessions_insert on public.cash_sessions
  for insert to authenticated
  with check (
    clinic_id = public.current_clinic_id()
    and opened_by = auth.uid()
  );
create policy cash_sessions_update on public.cash_sessions
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- Ledger: lectura del consultorio; movimientos inmutables.
create policy ledger_select on public.ledger_entries
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy ledger_insert on public.ledger_entries
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
-- Solo admin puede marcar voided_at / void_reason (reversos).
create policy ledger_update_admin on public.ledger_entries
  for update to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

create policy allocations_select on public.payment_allocations
  for select to authenticated
  using (clinic_id = public.current_clinic_id());
create policy allocations_insert on public.payment_allocations
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
create policy allocations_update_admin on public.payment_allocations
  for update to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin())
  with check (clinic_id = public.current_clinic_id() and public.is_admin());

create policy audit_insert on public.audit_events
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());
create policy audit_select_admin on public.audit_events
  for select to authenticated
  using (clinic_id = public.current_clinic_id() and public.is_admin());

-- ------------------------------------------------------------
-- RPC financieras (atómicas)
-- ------------------------------------------------------------

create or replace function public.rpc_open_cash(p_amount_cents int default 0)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles := public.current_profile();
  v_id uuid;
begin
  if v_profile.id is null then
    raise exception 'Usuario no autenticado o inactivo';
  end if;
  if p_amount_cents < 0 then
    raise exception 'El monto inicial no puede ser negativo';
  end if;
  if exists (
    select 1 from public.cash_sessions
    where clinic_id = v_profile.clinic_id
      and status = 'open'
  ) then
    raise exception 'La caja del día ya está abierta';
  end if;

  insert into public.cash_sessions (clinic_id, opened_by, opening_amount_cents)
  values (v_profile.clinic_id, v_profile.id, p_amount_cents)
  returning id into v_id;

  insert into public.audit_events (clinic_id, actor_id, action, entity, entity_id, data)
  values (v_profile.clinic_id, v_profile.id, 'cash.opened', 'cash_sessions', v_id,
          jsonb_build_object('amount_cents', p_amount_cents));

  return v_id;
end;
$$;

create or replace function public.rpc_close_cash(
  p_counted_amount_cents int,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles := public.current_profile();
  v_session public.cash_sessions;
  v_expected int;
begin
  if p_counted_amount_cents is null or p_counted_amount_cents < 0 then
    raise exception 'Monto contado inválido';
  end if;

  select * into v_session
  from public.cash_sessions
  where clinic_id = v_profile.clinic_id
    and status = 'open'
  for update;

  if v_session.id is null then
    raise exception 'No hay una caja abierta';
  end if;

  select v_session.opening_amount_cents
         - coalesce(sum(amount_cents) filter (where method = 'cash'), 0)
    into v_expected
  from public.ledger_entries
  where cash_session_id = v_session.id;

  update public.cash_sessions
  set status = 'closed',
      closed_by = v_profile.id,
      closed_at = now(),
      expected_amount_cents = v_expected,
      counted_amount_cents = p_counted_amount_cents,
      difference_cents = p_counted_amount_cents - v_expected,
      note = p_note
  where id = v_session.id;

  insert into public.audit_events (clinic_id, actor_id, action, entity, entity_id, data)
  values (v_profile.clinic_id, v_profile.id, 'cash.closed', 'cash_sessions', v_session.id,
          jsonb_build_object(
            'expected_cents', v_expected,
            'counted_cents', p_counted_amount_cents,
            'difference_cents', p_counted_amount_cents - v_expected
          ));

  return v_session.id;
end;
$$;

create or replace function public.rpc_register_charge(
  p_patient_id uuid,
  p_concept text,
  p_amount_cents int,
  p_appointment_id uuid default null,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles := public.current_profile();
  v_id uuid;
  v_remaining int;
  v_payment record;
  v_paid int;
  v_available int;
  v_applied int;
begin
  if p_amount_cents is null or p_amount_cents <= 0 then
    raise exception 'Monto de cargo inválido';
  end if;
  if coalesce(trim(p_concept), '') = '' then
    raise exception 'El concepto es obligatorio';
  end if;
  if not exists (
    select 1 from public.patients
    where id = p_patient_id and clinic_id = v_profile.clinic_id
  ) then
    raise exception 'Paciente no encontrado en el consultorio';
  end if;

  insert into public.ledger_entries (
    clinic_id, patient_id, appointment_id, kind, amount_cents,
    concept, method, created_by, note
  ) values (
    v_profile.clinic_id, p_patient_id, p_appointment_id, 'charge', p_amount_cents,
    p_concept, null, v_profile.id, p_note
  )
  returning id into v_id;

  -- Aplicar saldo a favor (anticipos) al nuevo cargo, del pago más antiguo.
  v_remaining := p_amount_cents;
  for v_payment in
    select le.id, -le.amount_cents as credit
    from public.ledger_entries le
    where le.clinic_id = v_profile.clinic_id
      and le.patient_id = p_patient_id
      and le.kind = 'payment'
      and le.voided_at is null
    order by le.created_at asc, le.id asc
  loop
    exit when v_remaining <= 0;

    select coalesce(sum(pa.amount_cents), 0)
      into v_paid
    from public.payment_allocations pa
    where pa.payment_entry_id = v_payment.id
      and pa.voided_at is null;

    v_available := v_payment.credit - v_paid;
    if v_available > 0 then
      v_applied := least(v_available, v_remaining);
      insert into public.payment_allocations (
        clinic_id, payment_entry_id, charge_entry_id, amount_cents
      ) values (
        v_profile.clinic_id, v_payment.id, v_id, v_applied
      );
      v_remaining := v_remaining - v_applied;
    end if;
  end loop;

  insert into public.audit_events (clinic_id, actor_id, action, entity, entity_id, data)
  values (v_profile.clinic_id, v_profile.id, 'charge.created', 'ledger_entries', v_id,
          jsonb_build_object('amount_cents', p_amount_cents, 'concept', p_concept));

  return v_id;
end;
$$;

create or replace function public.rpc_register_payment(
  p_patient_id uuid,
  p_amount_cents int,
  p_method text default 'cash',
  p_mode text default 'auto',
  p_reference text default '',
  p_note text default '',
  p_appointment_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles := public.current_profile();
  v_session public.cash_sessions;
  v_payment_id uuid;
  v_remaining int;
  v_charge record;
  v_paid int;
  v_applied int;
begin
  if p_amount_cents is null or p_amount_cents <= 0 then
    raise exception 'Monto de pago inválido';
  end if;
  if p_method not in ('cash', 'transfer', 'card', 'other') then
    raise exception 'Método de pago inválido';
  end if;
  if p_mode not in ('auto', 'advance') then
    raise exception 'Modo de aplicación inválido';
  end if;
  if not exists (
    select 1 from public.patients
    where id = p_patient_id and clinic_id = v_profile.clinic_id
  ) then
    raise exception 'Paciente no encontrado en el consultorio';
  end if;

  select * into v_session
  from public.cash_sessions
  where clinic_id = v_profile.clinic_id
    and status = 'open'
  for update;

  if v_session.id is null then
    raise exception 'Abre la caja del día antes de registrar pagos';
  end if;

  insert into public.ledger_entries (
    clinic_id, patient_id, appointment_id, kind, amount_cents,
    concept, method, reference, cash_session_id, created_by, note
  ) values (
    v_profile.clinic_id, p_patient_id, p_appointment_id, 'payment', -p_amount_cents,
    case when p_mode = 'advance' then 'Anticipo / saldo a favor' else 'Pago de paciente' end,
    p_method, p_reference, v_session.id, v_profile.id, p_note
  )
  returning id into v_payment_id;

  if p_mode = 'auto' then
    v_remaining := p_amount_cents;

    for v_charge in
      select le.id, le.amount_cents
      from public.ledger_entries le
      where le.clinic_id = v_profile.clinic_id
        and le.patient_id = p_patient_id
        and le.kind = 'charge'
        and le.voided_at is null
      order by le.created_at asc, le.id asc
      for update
    loop
      exit when v_remaining <= 0;

      select coalesce(sum(pa.amount_cents), 0)
        into v_paid
      from public.payment_allocations pa
      where pa.charge_entry_id = v_charge.id
        and pa.voided_at is null;

      if v_charge.amount_cents - v_paid > 0 then
        v_applied := least(v_remaining, v_charge.amount_cents - v_paid);

        insert into public.payment_allocations (
          clinic_id, payment_entry_id, charge_entry_id, amount_cents
        ) values (
          v_profile.clinic_id, v_payment_id, v_charge.id, v_applied
        );

        v_remaining := v_remaining - v_applied;
      end if;
    end loop;
  end if;

  insert into public.audit_events (clinic_id, actor_id, action, entity, entity_id, data)
  values (v_profile.clinic_id, v_profile.id, 'payment.created', 'ledger_entries', v_payment_id,
          jsonb_build_object(
            'amount_cents', p_amount_cents,
            'method', p_method,
            'mode', p_mode,
            'cash_session_id', v_session.id
          ));

  return v_payment_id;
end;
$$;

create or replace function public.rpc_reverse_entry(
  p_entry_id uuid,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles := public.current_profile();
  v_entry public.ledger_entries;
  v_session public.cash_sessions;
  v_reversal_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede revertir movimientos';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'El motivo del reverso es obligatorio';
  end if;

  select * into v_entry
  from public.ledger_entries
  where id = p_entry_id and clinic_id = v_profile.clinic_id
  for update;

  if v_entry.id is null then
    raise exception 'Movimiento no encontrado';
  end if;
  if v_entry.kind = 'reversal' then
    raise exception 'No se puede revertir un reverso';
  end if;
  if v_entry.voided_at is not null then
    raise exception 'Ese movimiento ya fue revertido';
  end if;

  if v_entry.method = 'cash' then
    select * into v_session
    from public.cash_sessions
    where clinic_id = v_profile.clinic_id
      and status = 'open'
    for update;

    if v_session.id is null then
      raise exception 'Abre la caja del día para revertir un movimiento en efectivo';
    end if;
  end if;

  insert into public.ledger_entries (
    clinic_id, patient_id, appointment_id, kind, amount_cents,
    concept, method, related_entry_id, cash_session_id, created_by, note
  ) values (
    v_profile.clinic_id, v_entry.patient_id, v_entry.appointment_id, 'reversal',
    -v_entry.amount_cents, 'Reverso · ' || v_entry.concept, v_entry.method,
    v_entry.id, v_session.id, v_profile.id, p_reason
  )
  returning id into v_reversal_id;

  update public.ledger_entries
  set voided_at = now(), void_reason = p_reason
  where id = v_entry.id;

  update public.payment_allocations
  set voided_at = now()
  where (payment_entry_id = v_entry.id or charge_entry_id = v_entry.id)
    and voided_at is null;

  insert into public.audit_events (clinic_id, actor_id, action, entity, entity_id, data)
  values (v_profile.clinic_id, v_profile.id, 'entry.reversed', 'ledger_entries', v_entry.id,
          jsonb_build_object('reason', p_reason, 'reversal_id', v_reversal_id));

  return v_reversal_id;
end;
$$;

-- ------------------------------------------------------------
-- Permisos
-- ------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update on
  public.clinics, public.profiles, public.patients, public.practitioners,
  public.appointments, public.appointment_status_history, public.medical_histories,
  public.clinical_notes, public.whatsapp_templates, public.whatsapp_messages,
  public.notification_jobs, public.cash_sessions, public.ledger_entries,
  public.payment_allocations, public.audit_events
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant execute on function
  public.current_profile(),
  public.current_clinic_id(),
  public.current_role(),
  public.is_admin(),
  public.rpc_open_cash(int),
  public.rpc_close_cash(int, text),
  public.rpc_register_charge(uuid, text, int, uuid, text),
  public.rpc_register_payment(uuid, int, text, text, text, text, uuid),
  public.rpc_reverse_entry(uuid, text)
to authenticated;
