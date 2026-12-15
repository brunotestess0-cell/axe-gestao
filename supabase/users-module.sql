-- =====================================================================
--  Axé Gestão — Módulo de Usuários do sistema (migração incremental)
--  Execute este script UMA VEZ no SQL Editor do projeto Supabase
--  (Authentication continua sendo a fonte das credenciais de login;
--   esta tabela guarda perfil, permissões, status e último acesso).
--  Seguro para reexecutar: usa IF NOT EXISTS / OR REPLACE.
-- =====================================================================

create table if not exists app_users (
  id text primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  profile text not null default 'usuario',          -- administrador | professor | financeiro | usuario
  status text not null default 'ativo',             -- ativo | inativo
  permissions jsonb not null default '[]'::jsonb,   -- módulos liberados (PermissionKey[])
  auth_id text not null default '',                 -- id no Supabase Auth (auth.users), quando vinculado
  teacher_id text not null default '',              -- vínculo opcional com um professor (teachers.id)
  password_hash text not null default '',           -- SOMENTE modo local/demo; vazio no Supabase
  created_at text not null default '',
  last_access_at text not null default ''
);

create index if not exists idx_app_users_email on app_users (lower(email));
create index if not exists idx_app_users_profile on app_users (profile);
create index if not exists idx_app_users_auth on app_users (auth_id);

-- Permissões + RLS (apenas usuários autenticados, como nas demais tabelas)
grant usage on schema public to authenticated;
grant select, insert, update, delete on app_users to authenticated;

alter table app_users enable row level security;

drop policy if exists "auth_all_app_users" on app_users;
create policy "auth_all_app_users" on app_users
  for all to authenticated using (true) with check (true);

-- =====================================================================
--  Finalizado.
--  • Na primeira entrada após rodar esta migração, o usuário logado
--    vira automaticamente o primeiro Administrador (bootstrap).
--  • Depois disso, crie os demais acessos em Usuários do sistema.
-- =====================================================================
