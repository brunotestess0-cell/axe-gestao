import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { Layout } from './components/Layout'
import { Button, Card, EmptyState } from './components/ui'
import { useAuth } from './lib/auth'
import { useStore } from './lib/store'
import { isAppUsersTableMissing } from './lib/storage'
import { homeRouteFor, resolveCurrentAccess } from './lib/permissions'
import type { PermissionKey } from './lib/types'
import Login from './pages/Login'
import ResetPassword from './pages/ResetPassword'
import Verify from './pages/Verify'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import StudentForm from './pages/StudentForm'
import StudentDetail from './pages/StudentDetail'
import CardPage from './pages/CardPage'
import CardPrintPage from './pages/CardPrintPage'
import Teachers from './pages/Teachers'
import Classes from './pages/Classes'
import Guardians from './pages/Guardians'
import Finance from './pages/Finance'
import Attendance from './pages/Attendance'
import Contributions from './pages/Contributions'
import ContributionDetail from './pages/ContributionDetail'
import Settings from './pages/Settings'
import Users from './pages/Users'

function Loading({ message = 'Carregando dados da academia...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3 text-stone-500">
        <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
        <p className="text-sm">{message}</p>
      </div>
    </div>
  )
}

/** Bloqueia o acesso a um módulo quando o perfil do usuário não tem a permissão. */
function Guard({ permission, children }: { permission: PermissionKey; children: ReactNode }) {
  const { user, mode } = useAuth()
  const { db } = useStore()
  const access = resolveCurrentAccess(db, user, { mode, usersTableMissing: isAppUsersTableMissing() })
  if (!access.permissions.includes(permission)) {
    return <Navigate to={homeRouteFor(access.permissions)} replace />
  }
  return <>{children}</>
}

function AccessBlocked({ reason }: { reason: 'no-profile' | 'inactive' | 'no-permissions' }) {
  const { signOut } = useAuth()
  const messages = {
    inactive: {
      title: 'Usuário desativado',
      description: 'Este usuário foi desativado pelo administrador e não pode acessar o sistema. Contate o administrador da academia para reativar o acesso.',
    },
    'no-profile': {
      title: 'Usuário sem perfil cadastrado',
      description: 'Este login ainda não possui um perfil em Usuários do sistema. Peça a um administrador para cadastrar seu acesso (nome, e-mail e perfil) para liberar a entrada.',
    },
    'no-permissions': {
      title: 'Nenhum módulo liberado',
      description: 'Seu perfil não possui nenhum módulo liberado. Peça a um administrador para ajustar suas permissões em Usuários do sistema.',
    },
  }[reason]

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <Card className="w-full max-w-md">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title={messages.title}
          description={messages.description}
          action={
            <Button variant="outline" onClick={() => void signOut()}>
              Sair do sistema
            </Button>
          }
        />
      </Card>
    </div>
  )
}

export default function App() {
  const { ready: authReady, user, mode } = useAuth()
  const { db, ready, dataKey, syncedKey } = useStore()

  if (!authReady) return <Loading message="Verificando acesso..." />

  const syncing = !!user && (!ready || dataKey !== syncedKey)
  const access = resolveCurrentAccess(db, user, { mode, usersTableMissing: isAppUsersTableMissing() })

  return (
    <Routes>
      {/* Rotas públicas */}
      <Route path="/verificar/:matricula" element={<Verify />} />
      <Route path="/redefinir-senha" element={<ResetPassword />} />

      {!user ? (
        <Route path="*" element={<Login />} />
      ) : syncing ? (
        <Route path="*" element={<Loading />} />
      ) : access.blockedReason ? (
        <Route path="*" element={<AccessBlocked reason={access.blockedReason} />} />
      ) : (
        <>
          <Route
            path="/carteirinha/imprimir"
            element={
              <Guard permission="carteirinha">
                <CardPrintPage />
              </Guard>
            }
          />
          <Route element={<Layout />}>
            <Route
              path="/"
              element={
                <Guard permission="dashboard">
                  <Dashboard />
                </Guard>
              }
            />
            <Route
              path="/alunos"
              element={
                <Guard permission="alunos">
                  <Students />
                </Guard>
              }
            />
            <Route
              path="/alunos/novo"
              element={
                <Guard permission="alunos">
                  <StudentForm />
                </Guard>
              }
            />
            <Route
              path="/alunos/:id"
              element={
                <Guard permission="alunos">
                  <StudentDetail />
                </Guard>
              }
            />
            <Route
              path="/alunos/:id/editar"
              element={
                <Guard permission="alunos">
                  <StudentForm />
                </Guard>
              }
            />
            <Route
              path="/carteirinha"
              element={
                <Guard permission="carteirinha">
                  <CardPage />
                </Guard>
              }
            />
            <Route
              path="/carteirinha/:id"
              element={
                <Guard permission="carteirinha">
                  <CardPage />
                </Guard>
              }
            />
            <Route
              path="/turmas"
              element={
                <Guard permission="turmas">
                  <Classes />
                </Guard>
              }
            />
            <Route
              path="/professores"
              element={
                <Guard permission="professores">
                  <Teachers />
                </Guard>
              }
            />
            <Route
              path="/responsaveis"
              element={
                <Guard permission="responsaveis">
                  <Guardians />
                </Guard>
              }
            />
            <Route
              path="/financeiro"
              element={
                <Guard permission="financeiro">
                  <Finance />
                </Guard>
              }
            />
            <Route
              path="/frequencia"
              element={
                <Guard permission="frequencia">
                  <Attendance />
                </Guard>
              }
            />
            <Route
              path="/contribuicoes"
              element={
                <Guard permission="contribuicoes">
                  <Contributions />
                </Guard>
              }
            />
            <Route
              path="/contribuicoes/:id"
              element={
                <Guard permission="contribuicoes">
                  <ContributionDetail />
                </Guard>
              }
            />
            <Route
              path="/configuracoes"
              element={
                <Guard permission="configuracoes">
                  <Settings />
                </Guard>
              }
            />
            <Route
              path="/usuarios"
              element={
                <Guard permission="usuarios">
                  <Users />
                </Guard>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to={homeRouteFor(access.permissions)} replace />} />
        </>
      )}
    </Routes>
  )
}
