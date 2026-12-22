import type { AppUser, DB, PermissionKey, UserProfile } from './types'

export interface PermissionDef {
  key: PermissionKey
  label: string
  description: string
  /** Rota principal protegida por esta permissão. */
  route: string
}

export const PERMISSION_DEFS: PermissionDef[] = [
  { key: 'dashboard', label: 'Dashboard', description: 'Visão geral da academia', route: '/' },
  { key: 'alunos', label: 'Alunos', description: 'Cadastro, ficha e histórico de alunos', route: '/alunos' },
  { key: 'carteirinha', label: 'Carteirinha', description: 'Gerar e imprimir carteirinhas', route: '/carteirinha' },
  { key: 'frequencia', label: 'Frequência', description: 'Chamada e presença nas aulas', route: '/frequencia' },
  { key: 'turmas', label: 'Turmas e horários', description: 'Turmas, dias e horários', route: '/turmas' },
  { key: 'professores', label: 'Professores', description: 'Equipe de mestres e professores', route: '/professores' },
  { key: 'responsaveis', label: 'Responsáveis', description: 'Responsáveis legais dos menores', route: '/responsaveis' },
  { key: 'contribuicoes', label: 'Contribuições', description: 'Campanhas, doações e patrocínios', route: '/contribuicoes' },
  { key: 'financeiro', label: 'Financeiro', description: 'Mensalidades, despesas e relatórios', route: '/financeiro' },
  { key: 'configuracoes', label: 'Configurações', description: 'Academia, planos, backup e preferências', route: '/configuracoes' },
  { key: 'usuarios', label: 'Usuários do sistema', description: 'Gerenciar acessos (somente administradores por padrão)', route: '/usuarios' },
]

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_DEFS.map((d) => d.key)

/** E-mail do usuário MASTER protegido (não pode ser alterado por nenhum usuário). */
export const MASTER_EMAIL = 'brunotestess0@gmail.com'

export const isMasterEmail = (email: string | undefined | null) =>
  !!email && email.trim().toLowerCase() === MASTER_EMAIL

export const isMasterUser = (user: { email?: string } | undefined | null) => isMasterEmail(user?.email)

export const PROFILE_LABEL: Record<UserProfile, string> = {
  administrador: 'Administrador',
  professor: 'Professor',
  financeiro: 'Financeiro',
  usuario: 'Usuário',
}

export const PROFILE_DESCRIPTION: Record<UserProfile, string> = {
  administrador: 'Acesso completo a todos os módulos, incluindo Usuários do sistema.',
  professor: 'Alunos, carteirinha, turmas, frequência e professores — conforme as permissões marcadas.',
  financeiro: 'Dashboard e financeiro (contribuições e relatórios), além dos módulos marcados.',
  usuario: 'Acesso limitado apenas aos módulos liberados pelo administrador.',
}

/** Permissões padrão sugeridas ao escolher o perfil (podem ser ajustadas por usuário). */
export const PROFILE_DEFAULT_PERMISSIONS: Record<UserProfile, PermissionKey[]> = {
  administrador: [...ALL_PERMISSIONS],
  professor: ['dashboard', 'alunos', 'carteirinha', 'frequencia', 'turmas', 'professores', 'contribuicoes'],
  financeiro: ['dashboard', 'alunos', 'contribuicoes', 'financeiro'],
  usuario: ['dashboard'],
}

const PERMISSION_ROUTE: Record<PermissionKey, string> = Object.fromEntries(
  PERMISSION_DEFS.map((d) => [d.key, d.route]),
) as Record<PermissionKey, string>

/** Primeira rota permitida (ordem de prioridade de "página inicial" do usuário). */
export function homeRouteFor(permissions: PermissionKey[]): string {
  const priority: PermissionKey[] = ['dashboard', 'alunos', 'frequencia', 'turmas', 'contribuicoes', 'financeiro', 'carteirinha', 'professores', 'responsaveis', 'configuracoes', 'usuarios']
  for (const key of priority) if (permissions.includes(key)) return PERMISSION_ROUTE[key]
  return '/'
}

interface AuthLike {
  id: string
  email: string
}

/** Encontra o perfil do sistema do usuário logado (por authId ou por e-mail). */
export function findCurrentAppUser(users: AppUser[] | undefined, authUser: AuthLike | null | undefined): AppUser | undefined {
  if (!authUser || !users?.length) return undefined
  const byAuthId = users.find((u) => u.authId && u.authId === authUser.id)
  if (byAuthId) return byAuthId
  const email = authUser.email.trim().toLowerCase()
  return users.find((u) => u.email.trim().toLowerCase() === email)
}

/** Permissões efetivas de um perfil (Administrador — e o MASTER — sempre têm todas). */
export function permissionsOf(user: AppUser | undefined | null): PermissionKey[] {
  if (!user) return []
  if (user.profile === 'administrador' || isMasterUser(user)) return [...ALL_PERMISSIONS]
  const stored = (user.permissions ?? []).filter((p) => ALL_PERMISSIONS.includes(p))
  return stored.length > 0 ? stored : [...PROFILE_DEFAULT_PERMISSIONS[user.profile]]
}

export function hasPermission(user: AppUser | undefined | null, permission: PermissionKey): boolean {
  return permissionsOf(user).includes(permission)
}

export interface CurrentAccess {
  /** Perfil do sistema encontrado (undefined quando legado/bootstrap). */
  profile?: AppUser
  /** Permissões efetivas para navegar. */
  permissions: PermissionKey[]
  /** true quando o usuário é tratado como Administrador legado (modo local sem perfil ou antes da migração SQL). */
  legacyAdmin: boolean
  /** Motivo de bloqueio, quando houver: sem perfil cadastrado, desativado ou sem nenhuma permissão. */
  blockedReason?: 'no-profile' | 'inactive' | 'no-permissions'
}

/**
 * Resolve o acesso do usuário logado aos módulos.
 * - Modo local sem perfil correspondente (demo) ou Supabase ainda sem a tabela
 *   `app_users` (migração pendente): trata como Administrador (comportamento atual)
 *   para nunca travar o sistema antes da configuração.
 * - Com a tabela ativa, um login sem perfil cadastrado é bloqueado.
 */
export function resolveCurrentAccess(
  db: DB,
  authUser: AuthLike | null | undefined,
  opts: { mode: 'local' | 'supabase'; usersTableMissing: boolean },
): CurrentAccess {
  const profile = findCurrentAppUser(db.users, authUser)
  if (!authUser) return { permissions: [], legacyAdmin: false, blockedReason: 'no-profile' }

  if (profile) {
    // O MASTER enxerga sempre como Administrador ativo, independentemente de qualquer alteração indevida.
    if (isMasterEmail(authUser.email)) {
      return { profile: { ...profile, profile: 'administrador', status: 'ativo' }, permissions: [...ALL_PERMISSIONS], legacyAdmin: false }
    }
    if (profile.status !== 'ativo') return { profile, permissions: [], legacyAdmin: false, blockedReason: 'inactive' }
    const permissions = permissionsOf(profile)
    if (permissions.length === 0) return { profile, permissions, legacyAdmin: false, blockedReason: 'no-permissions' }
    return { profile, permissions, legacyAdmin: false }
  }

  const legacyAdmin = opts.mode === 'local' || opts.usersTableMissing || (db.users?.length ?? 0) === 0
  if (legacyAdmin) return { permissions: [...ALL_PERMISSIONS], legacyAdmin: true }
  return { permissions: [], legacyAdmin: false, blockedReason: 'no-profile' }
}

/* ------------------------- Vínculos de um usuário ------------------------- */

export interface UserLinks {
  /** Quantidade de turmas em que o professor vinculado é o responsável. */
  linkedClasses: number
  /** Nome do professor vinculado (quando houver). */
  linkedTeacherName?: string
  /** Motivos que impedem a exclusão (vazio = pode excluir). */
  blockers: string[]
}

/**
 * Verifica os vínculos de um usuário do sistema antes de permitir a exclusão:
 * não pode excluir a si mesmo, não pode excluir o último administrador ativo
 * e não pode excluir quem está vinculado a um professor com turmas.
 */
export function getUserLinks(
  db: DB,
  target: AppUser,
  opts: { currentEmail?: string; currentAuthId?: string },
): UserLinks {
  const linkedTeacher = target.teacherId ? db.teachers.find((t) => t.id === target.teacherId) : undefined
  const linkedClasses = target.teacherId ? db.classes.filter((c) => c.teacherId === target.teacherId).length : 0

  const blockers: string[] = []
  if (isMasterUser(target)) {
    blockers.push('Este é o usuário MASTER protegido. Ele não pode ser alterado nem excluído por nenhum usuário.')
  }
  const isSelf =
    (opts.currentAuthId && target.authId && target.authId === opts.currentAuthId) ||
    (opts.currentEmail && target.email.trim().toLowerCase() === opts.currentEmail.trim().toLowerCase()) ||
    (opts.currentAuthId && target.id === opts.currentAuthId)
  if (isSelf) blockers.push('Você não pode excluir o seu próprio usuário.')

  const activeAdmins = db.users.filter((u) => u.profile === 'administrador' && u.status === 'ativo')
  if (target.profile === 'administrador' && target.status === 'ativo' && activeAdmins.length <= 1) {
    blockers.push('Este é o único administrador ativo. Cadastre outro administrador antes de excluí-lo.')
  }

  if (linkedTeacher) {
    blockers.push(
      linkedClasses > 0
        ? `Este usuário está vinculado ao professor ${linkedTeacher.name}, responsável por ${linkedClasses} turma(s). Reatribua as turmas ou desfaça o vínculo antes de excluir.`
        : `Este usuário está vinculado ao professor ${linkedTeacher.name}. Desfaça o vínculo na edição antes de excluir.`,
    )
  }

  return { linkedClasses, linkedTeacherName: linkedTeacher?.name, blockers }
}
