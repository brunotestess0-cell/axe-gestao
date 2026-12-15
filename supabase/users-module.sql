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
--  PROTEÇÃO DO USUÁRIO MASTER (brunotestess0@gmail.com)
--  Nenhum usuário pode alterar ou excluir esta linha. A única exceção
--  é o registro de último acesso (last_access_at), atualizado no login.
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
--  • Na primeira entrada após rodar esta migração, o usuário logado
--    vira automaticamente o primeiro Administrador (bootstrap).
--  • Depois disso, crie os demais acessos em Usuários do sistema.
-- =====================================================================
