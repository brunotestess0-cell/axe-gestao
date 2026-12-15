import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AUTH_KEY, fetchAppUserStatus, isSupabaseConfigured, loadLocal, supabase } from './storage'
import { verifyPassword } from './password'

export const AUTH_MODE = isSupabaseConfigured ? 'supabase' : 'local'
export const DEMO_EMAIL = 'admin@axe.com'
export const DEMO_PASSWORD = 'capoeira123'

export type AuthMode = 'local' | 'supabase'

export interface AuthUser {
  id: string
  email: string
  name: string
}

interface AuthResult {
  error?: string
  message?: string
}

interface AuthValue {
  ready: boolean
  mode: AuthMode
  user: AuthUser | null
  recovery: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
}

const AuthContext = createContext<AuthValue | null>(null)

const toUser = (session: Session | null): AuthUser | null => {
  if (!session?.user) return null
  return {
    id: session.user.id,
    email: session.user.email ?? '',
    name: (session.user.user_metadata?.full_name as string | undefined)?.trim() || session.user.email?.split('@')[0] || 'Administrador',
  }
}

const translateError = (message: string) => {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
  if (m.includes('user already registered')) return 'Este e-mail já possui uma conta. Faça login.'
  if (m.includes('password should be at least')) return 'A senha deve ter ao menos 6 caracteres.'
  if (m.includes('email rate limit')) return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos.'
  if (m.includes('signups not allowed')) return 'Cadastros desabilitados. Crie o usuário no painel do Supabase (Authentication → Users).'
  if (m.includes('unable to validate email')) return 'E-mail inválido. Verifique e tente novamente.'
  if (m.includes('failed to fetch') || m.includes('networkerror')) return 'Falha de conexão com o Supabase. Verifique sua internet e as variáveis de ambiente.'
  if (m.includes('jwt') || m.includes('api key')) return 'Chave do Supabase inválida. Confira VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
  return message
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const mode: AuthMode = AUTH_MODE
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (mode !== 'local' || localStorage.getItem(AUTH_KEY) !== '1') return null
    const savedEmail = localStorage.getItem('capoeira_auth_email') || DEMO_EMAIL
    const localDb = loadLocal()
    const profile = localDb?.users?.find((u) => u.email.trim().toLowerCase() === savedEmail.trim().toLowerCase())
    if (profile && profile.status === 'ativo') return { id: profile.id, email: profile.email, name: profile.name }
    return { id: 'local-admin', email: DEMO_EMAIL, name: 'Administrador' }
  })
  const [ready, setReady] = useState(mode === 'local')
  const [recovery, setRecovery] = useState(
    () => mode === 'supabase' && (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')),
  )

  useEffect(() => {
    if (mode !== 'supabase') return
    let active = true

    supabase()
      .auth.getSession()
      .then(({ data }) => {
        if (!active) return
        setUser(toUser(data.session))
        setReady(true)
      })
      .catch(() => {
        if (active) setReady(true)
      })

    const { data: sub } = supabase().auth.onAuthStateChange((event, session) => {
      if (!active) return
      setUser(toUser(session))
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
      setReady(true)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [mode])

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (mode === 'local') {
        const emailNorm = email.trim().toLowerCase()
        const localDb = loadLocal()
        const profile = localDb?.users?.find((u) => u.email.trim().toLowerCase() === emailNorm)
        if (profile) {
          if (profile.status !== 'ativo') {
            return { error: 'Este usuário está desativado. Contate o administrador do sistema.' }
          }
          if (await verifyPassword(password, profile.passwordHash)) {
            localStorage.setItem(AUTH_KEY, '1')
            localStorage.setItem('capoeira_auth_email', profile.email)
            setUser({ id: profile.id, email: profile.email, name: profile.name })
            return {}
          }
          return { error: 'E-mail ou senha inválidos.' }
        }
        if (emailNorm === DEMO_EMAIL && password === DEMO_PASSWORD) {
          localStorage.setItem(AUTH_KEY, '1')
          localStorage.setItem('capoeira_auth_email', DEMO_EMAIL)
          setUser({ id: 'local-admin', email: DEMO_EMAIL, name: 'Administrador' })
          return {}
        }
        return { error: 'E-mail ou senha inválidos. Use as credenciais de demonstração.' }
      }
      try {
        const { data, error } = await supabase().auth.signInWithPassword({ email: email.trim(), password })
        if (error) return { error: translateError(error.message) }
        const status = await fetchAppUserStatus(data.user?.email ?? email)
        if (status === 'inativo') {
          await supabase().auth.signOut()
          setUser(null)
          return { error: 'Este usuário está desativado. Contate o administrador do sistema.' }
        }
        setUser(toUser(data.session))
        return {}
      } catch (e) {
        return { error: translateError(e instanceof Error ? e.message : 'Falha ao entrar.') }
      }
    },
    [mode],
  )

  const signUp = useCallback(
    async (name: string, email: string, password: string): Promise<AuthResult> => {
      if (mode === 'local') return { error: 'Cadastro de novas contas disponível apenas com o Supabase configurado.' }
      if (password.length < 6) return { error: 'A senha deve ter ao menos 6 caracteres.' }
      try {
        const { data, error } = await supabase().auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/`,
          },
        })
        if (error) return { error: translateError(error.message) }
        if (data.session) {
          setUser(toUser(data.session))
          return {}
        }
        return {
          message: 'Conta criada! Enviamos um link de confirmação para o seu e-mail. Após confirmar, volte e faça login.',
        }
      } catch (e) {
        return { error: translateError(e instanceof Error ? e.message : 'Falha ao criar a conta.') }
      }
    },
    [mode],
  )

  const signOut = useCallback(async () => {
    if (mode === 'local') {
      localStorage.removeItem(AUTH_KEY)
      localStorage.removeItem('capoeira_auth_email')
      setUser(null)
      return
    }
    try {
      await supabase().auth.signOut()
    } finally {
      setUser(null)
      setRecovery(false)
    }
  }, [mode])

  const resetPassword = useCallback(
    async (email: string): Promise<AuthResult> => {
      if (mode === 'local') return { error: 'Recuperação de senha disponível apenas com o Supabase configurado.' }
      try {
        const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        })
        if (error) return { error: translateError(error.message) }
        return { message: 'Se este e-mail estiver cadastrado, enviaremos um link para redefinir a senha.' }
      } catch (e) {
        return { error: translateError(e instanceof Error ? e.message : 'Falha ao enviar o e-mail.') }
      }
    },
    [mode],
  )

  const updatePassword = useCallback(
    async (password: string): Promise<AuthResult> => {
      if (mode === 'local') return { error: 'Alteração de senha disponível apenas com o Supabase configurado.' }
      if (password.length < 6) return { error: 'A senha deve ter ao menos 6 caracteres.' }
      try {
        const { error } = await supabase().auth.updateUser({ password })
        if (error) return { error: translateError(error.message) }
        return {}
      } catch (e) {
        return { error: translateError(e instanceof Error ? e.message : 'Falha ao alterar a senha.') }
      }
    },
    [mode],
  )

  const value = useMemo<AuthValue>(
    () => ({ ready, mode, user, recovery, signIn, signUp, signOut, resetPassword, updatePassword }),
    [ready, mode, user, recovery, signIn, signUp, signOut, resetPassword, updatePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
