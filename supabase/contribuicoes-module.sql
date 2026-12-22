-- =====================================================================
--  Axé Gestão — Módulo de Contribuições (migração incremental)
--  Execute este script UMA VEZ no SQL Editor do projeto Supabase.
--  Seguro para reexecutar: usa IF NOT EXISTS / OR REPLACE.
-- =====================================================================

create table if not exists contribution_campaigns (
  id text primary key,
  title text not null,
  category text not null default 'outro',   -- batizado | troca-corda | reuniao | data-comemorativa | viagem | roupa | acao-social | outro
  description text not null default '',
  goal_amount double precision not null default 0,
  deadline text not null default '',        -- YYYY-MM-DD
  status text not null default 'aberta',    -- aberta | encerrada
  created_at text not null default ''
);

create table if not exists donations (
  id text primary key,
  campaign_id text not null,
  donor_type text not null default 'terceiro',  -- aluno | professor | responsavel | patrocinio | anonimo | terceiro
  donor_id text not null default '',            -- id no sistema (aluno/professor/responsável), quando vinculado
  donor_name text not null default '',
  amount double precision not null default 0,
  date text not null default '',
  method text not null default '',
  notes text not null default '',
  created_at text not null default ''
);

create index if not exists idx_donations_campaign on donations (campaign_id);
create index if not exists idx_donations_donor on donations (lower(donor_name));

-- Permissões + RLS (apenas usuários autenticados, como nas demais tabelas)
grant usage on schema public to authenticated;
grant select, insert, update, delete on contribution_campaigns, donations to authenticated;

alter table contribution_campaigns enable row level security;
alter table donations enable row level security;

drop policy if exists "auth_all_contribution_campaigns" on contribution_campaigns;
create policy "auth_all_contribution_campaigns" on contribution_campaigns
  for all to authenticated using (true) with check (true);

drop policy if exists "auth_all_donations" on donations;
create policy "auth_all_donations" on donations
  for all to authenticated using (true) with check (true);

-- =====================================================================
--  Finalizado. Recarregue o site: o menu Contribuições passa a salvar
--  campanhas e doações na nuvem.
-- =====================================================================
