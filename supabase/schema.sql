-- =====================================================================
--  Axé Gestão — schema para Supabase (PostgreSQL)
--  Execute este script no SQL Editor do seu projeto Supabase.
--  As datas são armazenadas como texto ISO (YYYY-MM-DD) para manter
--  compatibilidade direta com o aplicativo.
-- =====================================================================

create table if not exists academy (
  id text primary key default 'main',
  name text not null default 'Minha Academia',
  "group" text not null default '',
  cnpj text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  city text not null default '',
  responsible text not null default '',
  logo text not null default '',
  site text not null default '',
  card_validity_months integer not null default 12,
  card_footer text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists plans (
  id text primary key,
  name text not null,
  price double precision not null default 0,
  description text not null default '',
  active boolean not null default true
);

create table if not exists guardians (
  id text primary key,
  name text not null,
  cpf text not null default '',
  phone text not null default '',
  email text not null default '',
  relationship text not null default '',
  address text not null default '',
  notes text not null default '',
  created_at text not null default ''
);

create table if not exists students (
  id text primary key,
  matricula text not null unique,
  name text not null,
  birth_date text not null default '',
  gender text not null default '',
  cpf text not null default '',
  rg text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  city text not null default '',
  photo text not null default '',
  plan_id text not null default '',
  status text not null default 'ativo',
  join_date text not null default '',
  belt text not null default 'Iniciante',
  guardian_ids jsonb not null default '[]'::jsonb,
  class_ids jsonb not null default '[]'::jsonb,
  emergency_contact text not null default '',
  emergency_phone text not null default '',
  health_notes text not null default '',
  notes text not null default '',
  created_at text not null default ''
);

create table if not exists teachers (
  id text primary key,
  name text not null,
  nickname text not null default '',
  phone text not null default '',
  email text not null default '',
  belt text not null default '',
  bio text not null default '',
  status text not null default 'ativo',
  created_at text not null default ''
);

create table if not exists classes (
  id text primary key,
  name text not null,
  teacher_id text not null default '',
  weekdays jsonb not null default '[]'::jsonb,
  start_time text not null default '19:00',
  end_time text not null default '20:30',
  level text not null default '',
  capacity integer not null default 20,
  room text not null default '',
  status text not null default 'ativo',
  notes text not null default ''
);

create table if not exists payments (
  id text primary key,
  student_id text not null,
  reference text not null,
  description text not null default '',
  amount double precision not null default 0,
  discount double precision not null default 0,
  due_date text not null default '',
  paid_at text not null default '',
  method text not null default '',
  status text not null default 'pendente',
  notes text not null default '',
  created_at text not null default ''
);

create table if not exists expenses (
  id text primary key,
  description text not null,
  category text not null default 'Outros',
  amount double precision not null default 0,
  date text not null default '',
  notes text not null default ''
);

create table if not exists attendance (
  id text primary key,
  class_id text not null,
  student_id text not null,
  date text not null,
  status text not null default 'presente',
  notes text not null default ''
);

create table if not exists events (
  id text primary key,
  student_id text not null,
  date text not null,
  type text not null default 'observacao',
  title text not null,
  description text not null default ''
);

-- Usuários do sistema (perfis/permissões de acesso ao painel).
-- As credenciais de login ficam no Supabase Auth; esta tabela guarda
-- perfil, módulos liberados, status, vínculo e último acesso.
-- Migração incremental equivalente: supabase/users-module.sql
create table if not exists app_users (
  id text primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  profile text not null default 'usuario',
  status text not null default 'ativo',
  permissions jsonb not null default '[]'::jsonb,
  auth_id text not null default '',
  teacher_id text not null default '',
  password_hash text not null default '',
  created_at text not null default '',
  last_access_at text not null default ''
);

-- Contribuições: campanhas de arrecadação + doações registradas.
-- Migração incremental equivalente: supabase/contribuicoes-module.sql
create table if not exists contribution_campaigns (
  id text primary key,
  title text not null,
  category text not null default 'outro',
  description text not null default '',
  goal_amount double precision not null default 0,
  deadline text not null default '',
  status text not null default 'aberta',
  created_at text not null default ''
);

create table if not exists donations (
  id text primary key,
  campaign_id text not null,
  donor_type text not null default 'terceiro',
  donor_id text not null default '',
  donor_name text not null default '',
  amount double precision not null default 0,
  date text not null default '',
  method text not null default '',
  notes text not null default '',
  created_at text not null default ''
);

-- Índices para consultas frequentes
create index if not exists idx_students_name on students (lower(name));
create index if not exists idx_payments_reference on payments (reference);
create index if not exists idx_payments_student on payments (student_id);
create index if not exists idx_attendance_class_date on attendance (class_id, date);
create index if not exists idx_events_student on events (student_id);

-- =====================================================================
--  VERIFICAÇÃO PÚBLICA DA CARTEIRINHA
--  Views somente-leitura usadas pela página /verificar/:matricula sem
--  exigir login. Exponha nelas apenas dados não sensíveis.
--  (Views pertencem ao owner "postgres" e não aplicam RLS das tabelas.)
-- =====================================================================

create or replace view public_academy as
select id, name, "group", phone, email, address, city, site
from academy;

create or replace view card_verification as
select
  s.matricula,
  s.name,
  s.belt,
  s.status,
  s.join_date,
  coalesce(p.name, '') as plan_name,
  (s.birth_date <> '' and s.birth_date > to_char(current_date - interval '18 years', 'YYYY-MM-DD')) as minor
from students s
left join plans p on p.id = s.plan_id;

grant select on public_academy to anon, authenticated;
grant select on card_verification to anon, authenticated;

-- =====================================================================
--  SEGURANÇA (RLS + permissões)
--  Todas as tabelas ficam acessíveis apenas para usuários autenticados
--  (Supabase Auth). A chave anônima só consegue ler as views públicas
--  acima. Crie os usuários da equipe em Authentication → Users.
-- =====================================================================

-- Sem estes GRANT, o Postgres retorna "permission denied for table ..."
-- mesmo com as políticas de RLS corretas.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  academy, plans, guardians, students, teachers, classes,
  payments, expenses, attendance, events, app_users,
  contribution_campaigns, donations
  to authenticated;

alter table academy enable row level security;
alter table plans enable row level security;
alter table guardians enable row level security;
alter table students enable row level security;
alter table teachers enable row level security;
alter table classes enable row level security;
alter table payments enable row level security;
alter table expenses enable row level security;
alter table attendance enable row level security;
alter table events enable row level security;
alter table app_users enable row level security;
alter table contribution_campaigns enable row level security;
alter table donations enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['academy','plans','guardians','students','teachers','classes','payments','expenses','attendance','events','app_users','contribution_campaigns','donations']
  loop
    execute format('drop policy if exists "demo_all_%s" on %I;', t, t);
    execute format('drop policy if exists "auth_all_%s" on %I;', t, t);
    execute format('create policy "auth_all_%s" on %I for all to authenticated using (true) with check (true);', t, t);
  end loop;
end $$;

-- =====================================================================
--  PROTEÇÃO DO USUÁRIO MASTER (brunotestess0@gmail.com):
--  nenhuma alteração/exclusão por nenhum usuário (exceto last_access_at).
-- =====================================================================

create or replace function public.protect_master_app_user()
returns trigger
language plpgsql
as $$
begin
  if old.email is not null and lower(old.email) = 'brunotestess0@gmail.com' then
    if tg_op = 'UPDATE'
       and new.id is not distinct from old.id
       and new.name is not distinct from old.name
       and new.email is not distinct from old.email
       and new.phone is not distinct from old.phone
       and new.profile is not distinct from old.profile
       and new.status is not distinct from old.status
       and new.permissions is not distinct from old.permissions
       and new.auth_id is not distinct from old.auth_id
       and new.teacher_id is not distinct from old.teacher_id
       and new.password_hash is not distinct from old.password_hash
       and new.created_at is not distinct from old.created_at then
      return new;
    end if;
    raise exception 'Usuário MASTER protegido: não pode ser alterado ou excluído.';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_protect_master_app_user on app_users;
create trigger trg_protect_master_app_user
before update or delete on app_users
for each row execute function public.protect_master_app_user();

-- =====================================================================
--  Finalizado.
--  • Crie o primeiro administrador em Authentication → Users → Add user
--    (marque "Auto Confirm User") ou use a tela "Criar conta" do app.
--  • Em Authentication → URL Configuration, defina Site URL e Redirect
--    URLs com o domínio publicado (ex.: https://axe.pages.dev) e
--    https://axe.pages.dev/redefinir-senha.
-- =====================================================================
