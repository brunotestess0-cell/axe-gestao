import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  CreditCard,
  CalendarClock,
  GraduationCap,
  Gift,
  UserRound,
  HeartHandshake,
  Wallet,
  Settings,
  Menu,
  X,
  LogOut,
  Cloud,
  CloudOff,
  Check,
  Loader2,
  Music4,
  ShieldCheck,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { isAppUsersTableMissing } from '../lib/storage'
import { PROFILE_LABEL, resolveCurrentAccess } from '../lib/permissions'
import type { PermissionKey } from '../lib/types'
import { cn } from './ui'

const NAV: { group: string; items: { to: string; label: string; icon: typeof Users; end?: boolean; permission: PermissionKey }[] }[] = [
  {
    group: 'Gestão',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, permission: 'dashboard' },
      { to: '/alunos', label: 'Alunos', icon: Users, permission: 'alunos' },
      { to: '/carteirinha', label: 'Carteirinha', icon: CreditCard, permission: 'carteirinha' },
      { to: '/frequencia', label: 'Frequência', icon: CalendarClock, permission: 'frequencia' },
      { to: '/contribuicoes', label: 'Contribuições', icon: Gift, permission: 'contribuicoes' },
    ],
  },
  {
    group: 'Academia',
    items: [
      { to: '/turmas', label: 'Turmas e horários', icon: GraduationCap, permission: 'turmas' },
      { to: '/professores', label: 'Professores', icon: UserRound, permission: 'professores' },
      { to: '/responsaveis', label: 'Responsáveis', icon: HeartHandshake, permission: 'responsaveis' },
    ],
  },
  {
    group: 'Administração',
    items: [
      { to: '/financeiro', label: 'Financeiro', icon: Wallet, permission: 'financeiro' },
      { to: '/usuarios', label: 'Usuários do sistema', icon: ShieldCheck, permission: 'usuarios' },
      { to: '/configuracoes', label: 'Configurações', icon: Settings, permission: 'configuracoes' },
    ],
  },
]

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/alunos': 'Alunos',
  '/carteirinha': 'Carteirinha do aluno',
  '/frequencia': 'Frequência',
  '/contribuicoes': 'Contribuições',
  '/turmas': 'Turmas e horários',
  '/professores': 'Professores',
  '/responsaveis': 'Responsáveis',
  '/financeiro': 'Financeiro',
  '/usuarios': 'Usuários do sistema',
  '/configuracoes': 'Configurações',
}

export function Layout() {
  const { db, saving, mode, error } = useStore()
  const { user, mode: authMode, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const access = resolveCurrentAccess(db, user, { mode: authMode, usersTableMissing: isAppUsersTableMissing() })
  const profileLabel = access.profile ? PROFILE_LABEL[access.profile.profile] : access.legacyAdmin ? 'Administrador' : ''
  const visibleNav = NAV.map((section) => ({
    ...section,
    items: section.items.filter((item) => access.permissions.includes(item.permission)),
  })).filter((section) => section.items.length > 0)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const base = '/' + (location.pathname.split('/')[1] ?? '')
  const title = location.pathname === '/' ? TITLES['/'] : TITLES[base] ?? 'Axé Gestão'
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-950 text-brand-100 transition-transform duration-200 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950 shadow-lg shadow-black/20">
            <Music4 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-tight text-white">Axé Gestão</p>
            <p className="truncate text-[11px] text-brand-300">Capoeira & Cultura</p>
          </div>
          <button className="ml-auto text-brand-300 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {visibleNav.map((section) => (
            <div key={section.group}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-brand-400/80">{section.group}</p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-brand-800/80 text-white shadow-inner ring-1 ring-white/10'
                            : 'text-brand-200/80 hover:bg-brand-900 hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn('h-[18px] w-[18px]', isActive ? 'text-gold-300' : 'text-brand-300 group-hover:text-gold-200')} />
                          {item.label}
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <p className="truncate text-xs font-semibold text-white">{db.academy.name}</p>
            <p className="mt-0.5 truncate text-[11px] text-brand-300">{db.academy.group || 'Gestão da academia'}</p>
            <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-brand-200">
              {mode === 'supabase' ? <Cloud className="h-3.5 w-3.5 text-emerald-300" /> : <CloudOff className="h-3.5 w-3.5 text-gold-300" />}
              {mode === 'supabase' ? 'Conectado ao Supabase' : 'Modo local (demonstração)'}
            </div>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-brand-950/50 backdrop-blur-[1px] lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-stone-200/70 bg-cream/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-200/60 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{title}</p>
            <p className="hidden text-[11px] capitalize text-stone-500 sm:block">{today}</p>
          </div>
          <div className="flex items-center gap-2">
            {error ? (
              <span className="hidden items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-medium text-red-600 sm:inline-flex">
                Erro ao salvar: {error}
              </span>
            ) : saving ? (
              <span className="hidden items-center gap-1.5 text-[11px] text-stone-500 sm:inline-flex">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando...
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 text-[11px] text-stone-500 sm:inline-flex">
                <Check className="h-3.5 w-3.5 text-brand-600" /> Dados salvos
              </span>
            )}
            <div className="mx-1 hidden h-6 w-px bg-stone-300 sm:block" />
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold leading-tight text-ink">{user?.name || db.academy.responsible || 'Administrador'}</p>
                <p className="text-[10px] text-stone-500">
                  {user?.email || 'Administrador'}
                  {profileLabel ? ` · ${profileLabel}` : ''}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-gold-300">
                {(user?.name || db.academy.responsible || 'AD').slice(0, 2).toUpperCase()}
              </div>
            </div>
            <button
              onClick={() => void signOut()}
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition hover:bg-red-50 hover:text-red-600"
              title="Sair do sistema"
              aria-label="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl animate-fade-in">
            <Outlet />
          </div>
        </main>

        <footer className="px-6 pb-6 pt-2 text-center text-[11px] text-stone-400">
          Axé Gestão — sistema de gestão para academias de capoeira · {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  )
}
