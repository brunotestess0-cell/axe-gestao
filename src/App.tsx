import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Layout } from './components/Layout'
import { useAuth } from './lib/auth'
import { useStore } from './lib/store'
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
import Settings from './pages/Settings'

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

export default function App() {
  const { ready: authReady, user } = useAuth()
  const { ready, dataKey, syncedKey } = useStore()

  if (!authReady) return <Loading message="Verificando acesso..." />

  const syncing = !!user && (!ready || dataKey !== syncedKey)

  return (
    <Routes>
      {/* Rotas públicas */}
      <Route path="/verificar/:matricula" element={<Verify />} />
      <Route path="/redefinir-senha" element={<ResetPassword />} />

      {!user ? (
        <Route path="*" element={<Login />} />
      ) : syncing ? (
        <Route path="*" element={<Loading />} />
      ) : (
        <>
          <Route path="/carteirinha/imprimir" element={<CardPrintPage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/alunos" element={<Students />} />
            <Route path="/alunos/novo" element={<StudentForm />} />
            <Route path="/alunos/:id" element={<StudentDetail />} />
            <Route path="/alunos/:id/editar" element={<StudentForm />} />
            <Route path="/carteirinha" element={<CardPage />} />
            <Route path="/carteirinha/:id" element={<CardPage />} />
            <Route path="/turmas" element={<Classes />} />
            <Route path="/professores" element={<Teachers />} />
            <Route path="/responsaveis" element={<Guardians />} />
            <Route path="/financeiro" element={<Finance />} />
            <Route path="/frequencia" element={<Attendance />} />
            <Route path="/configuracoes" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </>
      )}
    </Routes>
  )
}
