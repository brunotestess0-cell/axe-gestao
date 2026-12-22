import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Academy, CollectionKey, DB } from './types'
import { buildSeed, emptyDB } from './seed'

const LOCAL_KEY = 'capoeira_db_v1'
export const AUTH_KEY = 'capoeira_auth_v1'

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)
export { SUPABASE_URL, SUPABASE_KEY }

/**
 * Cliente Supabase isolado (sem persistir sessão): usado ao criar a conta de
 * um novo usuário do sistema, para NÃO substituir a sessão do administrador logado.
 */
export function createIsolatedSupabaseClient(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Supabase não configurado.')
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/** true enquanto a tabela `app_users` ainda não foi criada (migração pendente). */
let appUsersMissing = false
export const isAppUsersTableMissing = () => appUsersMissing
export const setAppUsersTableMissing = (missing: boolean) => {
  appUsersMissing = missing
}

/** true enquanto as tabelas de Contribuições ainda não foram criadas (migração pendente). */
let contributionsMissing = false
export const isContributionsTablesMissing = () => contributionsMissing
export const setContributionsTablesMissing = (missing: boolean) => {
  contributionsMissing = missing
}

// Cadastro público desativado por padrão: em produção, crie os usuários da
// equipe no painel do Supabase (Authentication → Users). Para permitir que
// qualquer pessoa crie conta, defina VITE_ALLOW_SIGNUP=true no .env.
export const allowSignup = (import.meta.env.VITE_ALLOW_SIGNUP as string | undefined)?.trim().toLowerCase() === 'true'

let client: SupabaseClient | null = null
export function supabase(): SupabaseClient {
  if (!client) {
    if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Supabase não configurado.')
    client = createClient(SUPABASE_URL, SUPABASE_KEY)
  }
  return client
}

/* ------------------------------------------------------------------ */
/* Conversão camelCase <-> snake_case (o schema SQL usa snake_case)    */
/* ------------------------------------------------------------------ */

const toSnake = (s: string) => s.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())

const rowToObject = <T,>(row: Record<string, unknown>): T => {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) out[toCamel(k)] = v
  return out as T
}

const objectToRow = (obj: Record<string, unknown>) => {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'updatedAt') continue
    out[toSnake(k)] = v === undefined ? null : v
  }
  return out
}

const TABLES: Record<CollectionKey, string> = {
  plans: 'plans',
  guardians: 'guardians',
  students: 'students',
  teachers: 'teachers',
  classes: 'classes',
  payments: 'payments',
  expenses: 'expenses',
  attendance: 'attendance',
  events: 'events',
  users: 'app_users',
  contributionCampaigns: 'contribution_campaigns',
  donations: 'donations',
}

const COLLECTIONS = Object.keys(TABLES) as CollectionKey[]

// Snapshot da última sincronização bem-sucedida, usado para enviar ao
// Supabase apenas os registros que mudaram (e não a base inteira).
let lastSynced: DB | null = null

const signature = (value: unknown) => JSON.stringify(value)

async function fetchAllRows(table: string): Promise<Record<string, unknown>[]> {
  const sb = supabase()
  const pageSize = 1000
  const rows: Record<string, unknown>[] = []
  let from = 0
  // O limite de linhas do PostgREST pode ser menor que pageSize; avançamos
  // pelo tamanho retornado e paramos na primeira página vazia.
  for (let guard = 0; guard < 500; guard++) {
    const { data, error } = await sb
      .from(table)
      .select('*')
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error) throw error
    const batch = (data ?? []) as Record<string, unknown>[]
    if (batch.length === 0) break
    rows.push(...batch)
    from += batch.length
  }
  return rows
}

/* ------------------------------------------------------------------ */
/* Local (localStorage)                                               */
/* ------------------------------------------------------------------ */

export function loadLocal(): DB | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DB
    if (!parsed || !Array.isArray(parsed.students)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveLocal(db: DB) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...db, updatedAt: new Date().toISOString() }))
}

/* ------------------------------------------------------------------ */
/* Supabase                                                           */
/* ------------------------------------------------------------------ */

export async function loadSupabase(): Promise<DB | null> {
  const sb = supabase()
  const db = { academy: null as Academy | null } as Partial<DB> & { academy: Academy | null }
  const coreCollections = COLLECTIONS.filter(
    (k) => k !== 'users' && k !== 'contributionCampaigns' && k !== 'donations',
  )

  const [academyRes, ...results] = await Promise.all([
    sb.from('academy').select('*').eq('id', 'main').maybeSingle(),
    ...coreCollections.map((key) => fetchAllRows(TABLES[key])),
  ])

  if (academyRes.error && academyRes.error.code !== 'PGRST116') throw academyRes.error
  if (academyRes.data) db.academy = rowToObject<Academy>(academyRes.data)

  results.forEach((rows, i) => {
    const key = coreCollections[i]
    ;(db as unknown as Record<string, unknown>)[key] = rows.map((r) => rowToObject(r))
  })

  // Usuários do sistema: carga tolerante. Se a migração
  // (supabase/users-module.sql) ainda não foi executada, seguimos sem a
  // lista em vez de derrubar o carregamento inteiro do sistema.
  let users: DB['users'] = []
  try {
    const userRows = await fetchAllRows(TABLES.users)
    appUsersMissing = false
    users = userRows.map((r) => rowToObject(r))
  } catch {
    appUsersMissing = true
    users = []
  }
  db.users = users

  // Contribuições: mesma tolerância — se a migração
  // (supabase/contribuicoes-module.sql) ainda não foi executada, seguimos
  // sem campanhas/doações em vez de derrubar o carregamento inteiro.
  let contributionCampaigns: DB['contributionCampaigns'] = []
  let donations: DB['donations'] = []
  let contribMissing = false
  try {
    const rows = await fetchAllRows(TABLES.contributionCampaigns)
    contributionCampaigns = rows.map((r) => rowToObject(r))
  } catch {
    contribMissing = true
  }
  try {
    const rows = await fetchAllRows(TABLES.donations)
    donations = rows.map((r) => rowToObject(r))
  } catch {
    contribMissing = true
  }
  contributionsMissing = contribMissing
  db.contributionCampaigns = contributionCampaigns
  db.donations = donations

  const hasAny =
    COLLECTIONS.some((k) => ((db as unknown as Record<string, unknown>)[k] as unknown[])?.length > 0)
  if (!db.academy && !hasAny) return null

  return {
    academy: db.academy ?? emptyDB().academy,
    plans: (db.plans ?? []) as DB['plans'],
    guardians: (db.guardians ?? []) as DB['guardians'],
    students: (db.students ?? []) as DB['students'],
    teachers: (db.teachers ?? []) as DB['teachers'],
    classes: (db.classes ?? []) as DB['classes'],
    payments: (db.payments ?? []) as DB['payments'],
    expenses: (db.expenses ?? []) as DB['expenses'],
    attendance: (db.attendance ?? []) as DB['attendance'],
    events: (db.events ?? []) as DB['events'],
    users: (db.users ?? []) as DB['users'],
    contributionCampaigns: (db.contributionCampaigns ?? []) as DB['contributionCampaigns'],
    donations: (db.donations ?? []) as DB['donations'],
    updatedAt: new Date().toISOString(),
  }
}

export async function saveSupabase(db: DB): Promise<void> {
  const sb = supabase()

  if (!lastSynced || signature(lastSynced.academy) !== signature(db.academy)) {
    const { error: academyError } = await sb
      .from('academy')
      .upsert(
        { id: 'main', ...objectToRow(db.academy as unknown as Record<string, unknown>), updated_at: new Date().toISOString() },
        { onConflict: 'id' },
      )
    if (academyError) throw academyError
  }

  for (const key of COLLECTIONS) {
    const table = TABLES[key]
    const previous = ((lastSynced?.[key] ?? []) as unknown) as Record<string, unknown>[]
    const previousById = new Map(previous.map((item) => [String(item.id), signature(item)]))

    const items = db[key] as unknown as Record<string, unknown>[]
    const currentIds = new Set(items.map((item) => String(item.id)))

    const changed = items.filter((item) => previousById.get(String(item.id)) !== signature(item))
    if (changed.length > 0) {
      const { error } = await sb.from(table).upsert(changed.map(objectToRow), { onConflict: 'id' })
      if (error) throw error
    }

    // Remove apenas registros que existiam na última sincronização e foram
    // excluídos localmente. Linhas criadas por outro dispositivo são mantidas.
    const toDelete = [...previousById.keys()].filter((id) => !currentIds.has(id))
    if (toDelete.length > 0) {
      const { error: deleteError } = await sb.from(table).delete().in('id', toDelete)
      if (deleteError) throw deleteError
    }
  }

  lastSynced = db
}

/* ------------------------------------------------------------------ */
/* API pública                                                        */
/* ------------------------------------------------------------------ */

export type StorageMode = 'local' | 'supabase'

export const storageMode: StorageMode = isSupabaseConfigured ? 'supabase' : 'local'

export async function loadDB(): Promise<{ db: DB; seeded: boolean }> {
  if (storageMode === 'supabase') {
    lastSynced = null
    const remote = await loadSupabase()
    if (remote) {
      lastSynced = remote
      return { db: remote, seeded: false }
    }
    // Projeto novo/vazio: começa limpo (sem dados fictícios na produção).
    // A demo pode ser carregada em Configurações → Restaurar dados de demonstração.
    return { db: emptyDB(), seeded: true }
  }
  const local = loadLocal()
  if (local) return { db: local, seeded: false }
  return { db: buildSeed(), seeded: true }
}

export async function saveDB(db: DB): Promise<void> {
  if (storageMode === 'supabase') {
    await saveSupabase(db)
  } else {
    saveLocal(db)
  }
}

export async function testSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  try {
    const sb = supabase()
    const { error } = await sb.from('academy').select('id').limit(1)
    if (error) return { ok: false, message: error.message }
    return { ok: true, message: 'Conexão com o Supabase estabelecida com sucesso.' }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Falha desconhecida.' }
  }
}

/* ------------------------------------------------------------------ */
/* Verificação pública da carteirinha (sem login)                     */
/* ------------------------------------------------------------------ */

export interface VerificationInfo {
  matricula: string
  name: string
  belt: string
  status: string
  joinDate: string
  planName: string
  minor: boolean
}

export interface PublicAcademy {
  name: string
  phone: string
  site: string
}

export async function loadVerification(
  matricula: string,
): Promise<{ student: VerificationInfo | null; academy: PublicAcademy | null }> {
  const sb = supabase()
  const [studentRes, academyRes] = await Promise.all([
    sb.from('card_verification').select('*').eq('matricula', matricula).maybeSingle(),
    sb.from('public_academy').select('*').eq('id', 'main').maybeSingle(),
  ])
  if (studentRes.error) throw studentRes.error
  if (academyRes.error) throw academyRes.error
  return {
    student: studentRes.data ? rowToObject<VerificationInfo>(studentRes.data) : null,
    academy: academyRes.data ? rowToObject<PublicAcademy>(academyRes.data) : null,
  }
}

/* ------------------------------------------------------------------ */
/* Usuários do sistema (tabela app_users)                              */
/* ------------------------------------------------------------------ */

/** Status do perfil pelo e-mail (null se não houver perfil ou tabela ausente). */
export async function fetchAppUserStatus(email: string): Promise<string | null> {
  try {
    const { data, error } = await supabase()
      .from('app_users')
      .select('status')
      .ilike('email', email.trim())
      .maybeSingle()
    if (error || !data) return null
    return String(data.status ?? '')
  } catch {
    return null
  }
}

/** Registra o último acesso do usuário logado (best-effort, sem derrubar o app). */
export async function touchLastAccess(email: string): Promise<void> {
  try {
    await supabase()
      .from('app_users')
      .update({ last_access_at: new Date().toISOString() })
      .ilike('email', email.trim())
  } catch {
    // silencioso: último acesso é informativo
  }
}

export function resetLocalData() {
  localStorage.removeItem(LOCAL_KEY)
}

export { LOCAL_KEY }
