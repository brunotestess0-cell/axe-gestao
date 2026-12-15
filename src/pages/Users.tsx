import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Power,
  ShieldCheck,
  Trash2,
  UserRound,
  Users as UsersIcon,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, SearchInput, SectionTitle, Select, StatCard, TableWrap, Td, Th, useToast } from '../components/ui'
import { fmtDateTime, maskPhone, sortByName, uid } from '../lib/format'
import { createIsolatedSupabaseClient, isAppUsersTableMissing } from '../lib/storage'
import { hashPassword } from '../lib/password'
import {
  ALL_PERMISSIONS,
  PERMISSION_DEFS,
  PROFILE_DEFAULT_PERMISSIONS,
  PROFILE_DESCRIPTION,
  PROFILE_LABEL,
  findCurrentAppUser,
  getUserLinks,
  isMasterUser,
  permissionsOf,
} from '../lib/permissions'
import type { AppUser, PersonStatus, PermissionKey, UserProfile } from '../lib/types'

const PROFILES: UserProfile[] = ['administrador', 'professor', 'financeiro', 'usuario']

const profileTone: Record<UserProfile, 'gold' | 'blue' | 'green' | 'gray'> = {
  administrador: 'gold',
  professor: 'blue',
  financeiro: 'green',
  usuario: 'gray',
}

interface UserForm {
  name: string
  email: string
  phone: string
  profile: UserProfile
  status: PersonStatus
  teacherId: string
  permissions: PermissionKey[]
}

const emptyForm = (): UserForm => ({
  name: '',
  email: '',
  phone: '',
  profile: 'usuario',
  status: 'ativo',
  teacherId: '',
  permissions: [...PROFILE_DEFAULT_PERMISSIONS.usuario],
})

export default function Users() {
  const { db, mode, saveItem, removeItem } = useStore()
  const { user: authUser, mode: authMode, resetPassword } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [profileFilter, setProfileFilter] = useState<'todos' | UserProfile>('todos')
  const [statusFilter, setStatusFilter] = useState<'todos' | PersonStatus>('todos')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AppUser | null>(null)
  const [form, setForm] = useState<UserForm>(emptyForm)
  const [initialPassword, setInitialPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const [resetTarget, setResetTarget] = useState<AppUser | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [deleteTarget, setDeleteTarget] = useState<AppUser | null>(null)

  const isSupabase = authMode === 'supabase'
  const usersTableMissing = isSupabase && isAppUsersTableMissing()
  const currentAppUser = findCurrentAppUser(db.users, authUser)
  const isCurrent = (u: AppUser) => currentAppUser?.id === u.id
  const activeAdmins = db.users.filter((u) => u.profile === 'administrador' && u.status === 'ativo')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sortByName(
      db.users.filter((u) => {
        const matchesSearch =
          !q ||
          `${u.name} ${u.email} ${PROFILE_LABEL[u.profile]}`.toLowerCase().includes(q)
        const matchesProfile = profileFilter === 'todos' || u.profile === profileFilter
        const matchesStatus = statusFilter === 'todos' || u.status === statusFilter
        return matchesSearch && matchesProfile && matchesStatus
      }),
    )
  }, [db.users, search, profileFilter, statusFilter])

  const openNew = () => {
    setEditing(null)
    setForm(emptyForm())
    setInitialPassword('')
    setModalOpen(true)
  }

  const openEdit = (u: AppUser) => {
    if (isMasterUser(u)) return toast('O usuário MASTER é protegido e não pode ser alterado por nenhum usuário.', 'error')
    setEditing(u)
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone,
      profile: u.profile,
      status: u.status,
      teacherId: u.teacherId ?? '',
      permissions: permissionsOf(u),
    })
    setInitialPassword('')
    setModalOpen(true)
  }

  const changeProfile = (profile: UserProfile) => {
    setForm((f) => ({
      ...f,
      profile,
      permissions: profile === 'administrador' ? [...ALL_PERMISSIONS] : [...PROFILE_DEFAULT_PERMISSIONS[profile]],
    }))
  }

  const togglePermission = (key: PermissionKey) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(key) ? f.permissions.filter((p) => p !== key) : [...f.permissions, key],
    }))
  }

  const save = async () => {
    if (editing && isMasterUser(editing)) return toast('O usuário MASTER é protegido e não pode ser alterado por nenhum usuário.', 'error')
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    if (name.length < 3) return toast('Informe o nome completo do usuário.', 'error')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast('Informe um e-mail válido.', 'error')
    const duplicated = db.users.some((u) => u.id !== editing?.id && u.email.trim().toLowerCase() === email)
    if (duplicated) return toast('Já existe um usuário cadastrado com este e-mail.', 'error')
    if (form.profile !== 'administrador' && form.permissions.length === 0) {
      return toast('Selecione ao menos um módulo liberado para este usuário.', 'error')
    }
    if (editing && isCurrent(editing) && form.status !== 'ativo') {
      return toast('Você não pode desativar o seu próprio usuário.', 'error')
    }
    if (
      editing &&
      editing.profile === 'administrador' &&
      editing.status === 'ativo' &&
      form.profile !== 'administrador' &&
      activeAdmins.length <= 1
    ) {
      return toast('Este é o único administrador ativo. Promova outro usuário antes de alterar este perfil.', 'error')
    }

    const permissions = form.profile === 'administrador' ? [...ALL_PERMISSIONS] : form.permissions

    if (editing) {
      saveItem('users', {
        ...editing,
        name,
        email,
        phone: form.phone.trim(),
        profile: form.profile,
        status: form.status,
        teacherId: form.teacherId,
        permissions,
        passwordHash: editing.passwordHash ?? '',
      })
      setModalOpen(false)
      const emailChanged = editing.email.trim().toLowerCase() !== email
      toast(
        isSupabase && editing.authId && emailChanged
          ? 'Usuário atualizado. Atenção: o e-mail de login no Supabase Auth permanece o anterior — ajuste em Supabase → Authentication → Users, se necessário.'
          : 'Usuário atualizado com sucesso.',
      )
      return
    }

    // Novo usuário
    if (initialPassword.length < 6) return toast('Defina uma senha inicial com ao menos 6 caracteres.', 'error')
    setBusy(true)
    try {
      const nowIso = new Date().toISOString()
      const base: AppUser = {
        id: uid('u-'),
        name,
        email,
        phone: maskPhone(form.phone.trim()),
        profile: form.profile,
        status: form.status,
        permissions,
        authId: '',
        teacherId: form.teacherId,
        passwordHash: isSupabase ? '' : await hashPassword(initialPassword),
        createdAt: nowIso,
        lastAccessAt: '',
      }
      saveItem('users', base)

      if (!isSupabase) {
        setModalOpen(false)
        toast('Usuário cadastrado! Ele já pode entrar com o e-mail e a senha inicial.')
        return
      }

      // Cria também a conta de login no Supabase Auth, sem deslogar o administrador.
      try {
        const client = createIsolatedSupabaseClient()
        const { data, error } = await client.auth.signUp({
          email,
          password: initialPassword,
          options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/` },
        })
        await client.auth.signOut().catch(() => undefined)
        if (error) throw error
        const identities = (data.user?.identities ?? []) as unknown[]
        if (data.user && identities.length === 0) {
          setModalOpen(false)
          toast('Perfil criado. Este e-mail já possui conta no Supabase Auth — a senha de login é a já existente (use “Redefinir senha” se precisar).', 'info')
          return
        }
        if (data.user?.id) {
          saveItem('users', { ...base, authId: data.user.id })
        }
        setModalOpen(false)
        toast(
          data.session
            ? 'Usuário cadastrado e pronto para entrar no sistema.'
            : 'Perfil criado! Enviamos um link de confirmação para o e-mail — o usuário precisa confirmar para conseguir entrar.',
        )
      } catch (e) {
        setModalOpen(false)
        toast(
          `Perfil criado, mas a conta de login não foi criada automaticamente (${e instanceof Error ? e.message : 'erro desconhecido'}). Crie o acesso em Supabase → Authentication → Users com este mesmo e-mail e a senha inicial.`,
          'info',
        )
      }
    } finally {
      setBusy(false)
    }
  }

  const toggleStatus = (u: AppUser) => {
    if (isMasterUser(u)) return toast('O usuário MASTER é protegido e não pode ser desativado.', 'error')
    const next: PersonStatus = u.status === 'ativo' ? 'inativo' : 'ativo'
    if (next === 'inativo' && isCurrent(u)) return toast('Você não pode desativar o seu próprio usuário.', 'error')
    if (next === 'inativo' && u.profile === 'administrador' && activeAdmins.length <= 1) {
      return toast('Este é o único administrador ativo e não pode ser desativado.', 'error')
    }
    if (!window.confirm(`${next === 'inativo' ? 'Desativar' : 'Ativar'} o usuário ${u.name}?${next === 'inativo' ? ' Ele não conseguirá mais entrar no sistema.' : ''}`)) return
    saveItem('users', { ...u, status: next })
    toast(next === 'ativo' ? 'Usuário ativado.' : 'Usuário desativado.', 'info')
  }

  const openReset = (u: AppUser) => {
    if (isMasterUser(u)) return toast('A senha do usuário MASTER é protegida e não pode ser redefinida por aqui.', 'error')
    setResetTarget(u)
    setNewPassword('')
    setConfirmPassword('')
  }

  const submitReset = async () => {
    if (!resetTarget) return
    if (isMasterUser(resetTarget)) return toast('A senha do usuário MASTER é protegida.', 'error')
    if (isSupabase) {
      setBusy(true)
      const res = await resetPassword(resetTarget.email)
      setBusy(false)
      if (res.error) return toast(res.error, 'error')
      toast(res.message ?? 'E-mail de redefinição enviado.', 'info')
      setResetTarget(null)
      return
    }
    if (newPassword.length < 6) return toast('A nova senha deve ter ao menos 6 caracteres.', 'error')
    if (newPassword !== confirmPassword) return toast('As senhas não conferem.', 'error')
    setBusy(true)
    saveItem('users', { ...resetTarget, passwordHash: await hashPassword(newPassword) })
    setBusy(false)
    setResetTarget(null)
    setNewPassword('')
    setConfirmPassword('')
    toast('Senha redefinida com sucesso.')
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    removeItem('users', deleteTarget.id)
    setDeleteTarget(null)
    toast(
      isSupabase && deleteTarget.authId
        ? 'Usuário excluído do sistema. A conta de login continua existindo no Supabase Auth — remova-a em Authentication → Users se não for mais necessária.'
        : 'Usuário excluído.',
      'info',
    )
  }

  const deleteLinks = deleteTarget ? getUserLinks(db, deleteTarget, { currentEmail: authUser?.email, currentAuthId: authUser?.id }) : null
  const teachers = sortByName(db.teachers)

  return (
    <div>
      <SectionTitle
        title="Usuários do sistema"
        description="Controle quem acessa o painel, com perfil, permissões, status e último acesso."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Novo usuário
          </Button>
        }
      />

      {usersTableMissing && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Tabela de usuários ainda não criada no Supabase.</strong> Execute o script{' '}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono">supabase/users-module.sql</code> no SQL Editor do seu projeto
            Supabase e recarregue a página. Até lá, o sistema segue liberado para os logins existentes e os salvamentos de usuários
            não serão persistidos na nuvem.
          </span>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Usuários" value={db.users.length} icon={<UsersIcon className="h-5 w-5" />} tone="green" />
        <StatCard label="Ativos" value={db.users.filter((u) => u.status === 'ativo').length} icon={<CheckCircle2 className="h-5 w-5" />} tone="blue" />
        <StatCard label="Administradores" value={activeAdmins.length} icon={<ShieldCheck className="h-5 w-5" />} tone="gold" />
        <StatCard label="Inativos" value={db.users.filter((u) => u.status !== 'ativo').length} icon={<Ban className="h-5 w-5" />} tone="red" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome, e-mail ou perfil..." className="w-full sm:w-80" />
          <Select value={profileFilter} onChange={(e) => setProfileFilter(e.target.value as 'todos' | UserProfile)} className="w-full sm:w-44">
            <option value="todos">Todos os perfis</option>
            {PROFILES.map((p) => (
              <option key={p} value={p}>
                {PROFILE_LABEL[p]}
              </option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'todos' | PersonStatus)} className="w-full sm:w-40">
            <option value="todos">Todos os status</option>
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </Select>
          <span className="ml-auto text-xs text-stone-400">
            {filtered.length} de {db.users.length} usuário(s)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<UserRound className="h-6 w-6" />}
            title="Nenhum usuário encontrado"
            description={db.users.length === 0 ? 'Cadastre o primeiro usuário do sistema para controlar os acessos.' : 'Ajuste a busca ou os filtros e tente novamente.'}
            action={
              <Button onClick={openNew} size="sm">
                <Plus className="h-4 w-4" /> Novo usuário
              </Button>
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Usuário</Th>
                <Th>Telefone</Th>
                <Th>Perfil</Th>
                <Th>Módulos</Th>
                <Th>Status</Th>
                <Th>Cadastro</Th>
                <Th>Último acesso</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const linkedTeacher = u.teacherId ? db.teachers.find((t) => t.id === u.teacherId) : undefined
                return (
                  <tr key={u.id} className="hover:bg-stone-50/70">
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} size={36} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium text-ink">
                            <span className="truncate">{u.name}</span>
                            {isCurrent(u) && <Badge tone="blue">você</Badge>}
                            {isMasterUser(u) && (
                              <Badge tone="gold">
                                <Lock className="h-3 w-3" /> MASTER
                              </Badge>
                            )}
                          </p>
                          <p className="truncate text-xs text-stone-500">{u.email}</p>
                          {linkedTeacher && <p className="truncate text-[11px] text-brand-700">Prof. {linkedTeacher.nickname || linkedTeacher.name}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>{u.phone || '—'}</Td>
                    <Td>
                      <Badge tone={profileTone[u.profile]}>{PROFILE_LABEL[u.profile]}</Badge>
                    </Td>
                    <Td>
                      <span className="text-xs text-stone-500" title={PERMISSION_DEFS.filter((d) => permissionsOf(u).includes(d.key)).map((d) => d.label).join(', ')}>
                        {permissionsOf(u).length} módulo(s)
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={u.status === 'ativo' ? 'green' : 'gray'}>{u.status}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{fmtDateTime(u.createdAt)}</Td>
                    <Td className="whitespace-nowrap text-xs">{u.lastAccessAt ? fmtDateTime(u.lastAccessAt) : 'Nunca acessou'}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" title={isMasterUser(u) ? 'Usuário MASTER protegido' : 'Editar usuário'} onClick={() => openEdit(u)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title={isMasterUser(u) ? 'Usuário MASTER protegido' : 'Redefinir senha'} onClick={() => openReset(u)}>
                          <KeyRound className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={u.status === 'ativo' ? 'Desativar usuário' : 'Ativar usuário'}
                          onClick={() => toggleStatus(u)}
                          className={u.status === 'ativo' ? 'hover:bg-amber-50 hover:text-amber-700' : 'hover:bg-brand-50 hover:text-brand-700'}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir usuário" onClick={() => setDeleteTarget(u)} className="hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>

      <p className="mt-3 text-[11px] leading-relaxed text-stone-400">
        Administrador tem acesso total. Professor, Financeiro e Usuário acessam somente os módulos liberados nas permissões de cada
        cadastro — o menu some e o endereço direto é bloqueado para os módulos não autorizados. Usuários desativados não conseguem
        entrar no sistema.
        {mode === 'local' ? ' No modo local, a senha inicial é usada no login deste navegador (demonstração).' : ''}
      </p>

      {/* ---------- Cadastro / edição ---------- */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar usuário' : 'Novo usuário'}
        description={editing ? 'Atualize os dados, o perfil e os módulos liberados.' : 'Crie o acesso da pessoa ao sistema.'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={() => void save()} disabled={busy}>
              {busy ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar usuário'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" required htmlFor="u-name">
              <Input id="u-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome da pessoa" />
            </Field>
            <Field label="E-mail (login)" required htmlFor="u-email">
              <Input id="u-email" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="pessoa@academia.com" />
            </Field>
            <Field label="Telefone" htmlFor="u-phone">
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <Input id="u-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: maskPhone(e.target.value) }))} placeholder="(11) 99999-9999" className="pl-9" />
              </div>
            </Field>
            <Field label="Status" htmlFor="u-status">
              <Select id="u-status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PersonStatus }))}>
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </Select>
            </Field>
          </div>

          {!editing && (
            <Field
              label="Senha inicial"
              required
              htmlFor="u-pass"
              hint={
                isSupabase
                  ? 'Será usada para criar a conta de login no Supabase Auth. Se a confirmação de e-mail estiver ativa, a pessoa recebe um link para confirmar antes do primeiro acesso.'
                  : 'A pessoa entrará com este e-mail e esta senha (modo local/demonstração).'
              }
            >
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <Input
                  id="u-pass"
                  type="password"
                  autoComplete="new-password"
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  className="pl-9"
                />
              </div>
            </Field>
          )}
          {editing && (
            <p className="rounded-xl bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-stone-500">
              <Mail className="mr-1 inline h-3 w-3" />
              Para trocar a senha, use o botão de chave (redefinir senha) na lista de usuários.
              {editing.createdAt && <> Cadastrado em {fmtDateTime(editing.createdAt)} · Último acesso: {editing.lastAccessAt ? fmtDateTime(editing.lastAccessAt) : 'nunca'}.</>}
            </p>
          )}

          <Field label="Perfil de acesso" required htmlFor="u-profile" hint={PROFILE_DESCRIPTION[form.profile]}>
            <Select id="u-profile" value={form.profile} onChange={(e) => changeProfile(e.target.value as UserProfile)}>
              {PROFILES.map((p) => (
                <option key={p} value={p}>
                  {PROFILE_LABEL[p]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Vínculo com professor (opcional)" htmlFor="u-teacher" hint="Se marcado, o vínculo é respeitado na exclusão: professor com turmas não pode ter o usuário excluído.">
            <Select id="u-teacher" value={form.teacherId} onChange={(e) => setForm((f) => ({ ...f, teacherId: e.target.value }))}>
              <option value="">Nenhum vínculo</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nickname ? `${t.nickname} — ${t.name}` : t.name}
                </option>
              ))}
            </Select>
          </Field>

          <div>
            <p className="mb-2 text-xs font-medium text-stone-600">
              Módulos liberados <span className="text-red-500">*</span>
            </p>
            {form.profile === 'administrador' ? (
              <p className="flex items-center gap-2 rounded-xl bg-gold-50 px-3 py-2.5 text-xs font-medium text-gold-800 ring-1 ring-inset ring-gold-600/20">
                <ShieldCheck className="h-4 w-4 shrink-0" /> Administrador: acesso completo a todos os módulos.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISSION_DEFS.map((def) => {
                  const checked = form.permissions.includes(def.key)
                  return (
                    <label
                      key={def.key}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${
                        checked ? 'border-brand-300 bg-brand-50' : 'border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(def.key)}
                        className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-brand-700"
                      />
                      <span>
                        <span className="block text-xs font-semibold text-ink">{def.label}</span>
                        <span className="block text-[11px] leading-snug text-stone-500">{def.description}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* ---------- Redefinir senha ---------- */}
      <Modal
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title="Redefinir senha"
        description={resetTarget ? `${resetTarget.name} · ${resetTarget.email}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)} disabled={busy}>
              Cancelar
            </Button>
            <Button onClick={() => void submitReset()} disabled={busy}>
              <KeyRound className="h-4 w-4" /> {busy ? 'Aguarde...' : isSupabase ? 'Enviar e-mail de redefinição' : 'Redefinir senha'}
            </Button>
          </>
        }
      >
        {isSupabase ? (
          <p className="text-sm leading-relaxed text-stone-600">
            Enviaremos um <strong>e-mail com link seguro</strong> para <strong>{resetTarget?.email}</strong> para a pessoa definir uma
            nova senha. Por segurança, a troca direta de senha de terceiros não é feita pelo painel (somente pelo Supabase Auth).
          </p>
        ) : (
          <div className="space-y-4">
            <Field label="Nova senha" required htmlFor="r-pass">
              <Input id="r-pass" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" />
            </Field>
            <Field label="Confirmar nova senha" required htmlFor="r-confirm">
              <Input id="r-confirm" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repita a nova senha" />
            </Field>
          </div>
        )}
      </Modal>

      {/* ---------- Excluir (respeitando vínculos) ---------- */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Excluir usuário"
        description={deleteTarget ? `${deleteTarget.name} · ${deleteTarget.email}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Fechar
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={!deleteLinks || deleteLinks.blockers.length > 0}>
              <Trash2 className="h-4 w-4" /> Excluir usuário
            </Button>
          </>
        }
      >
        {deleteLinks && deleteLinks.blockers.length > 0 ? (
          <div className="space-y-2">
            <p className="flex items-start gap-2 text-sm font-medium text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Este usuário não pode ser excluído no momento:
            </p>
            <ul className="list-disc space-y-1 pl-9 text-sm leading-relaxed text-stone-600">
              {deleteLinks.blockers.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-stone-600">
            Tem certeza que deseja excluir o usuário <strong>{deleteTarget?.name}</strong>?
            {isSupabase && deleteTarget?.authId
              ? ' O perfil será removido do sistema; a conta de login continuará existindo no Supabase Auth (remova-a em Authentication → Users se não for mais necessária).'
              : ' Esta ação não pode ser desfeita.'}
          </p>
        )}
      </Modal>
    </div>
  )
}
