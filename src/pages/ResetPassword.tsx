import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, Loader2, Lock, Music4, ShieldAlert } from 'lucide-react'
import { Button, Field, Input } from '../components/ui'
import { useAuth } from '../lib/auth'

export default function ResetPassword() {
  const { mode, recovery, user, updatePassword, signOut } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const local = mode === 'local'

  useEffect(() => {
    document.title = 'Redefinir senha — Axé Gestão'
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('A senha deve ter ao menos 6 caracteres.')
    if (password !== confirm) return setError('As senhas não conferem.')
    setLoading(true)
    const res = await updatePassword(password)
    setLoading(false)
    if (res.error) return setError(res.error)
    setDone(true)
  }

  const goLogin = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div className="pattern-axe flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-pop">
        <div className="h-1.5 bg-gradient-to-r from-brand-800 via-brand-600 to-gold-400" />
        <div className="p-7 sm:p-9">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
              <Music4 className="h-6 w-6" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-ink">Axé Gestão</p>
              <p className="text-[11px] text-stone-500">Redefinição de senha</p>
            </div>
          </div>

          {local ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Indisponível no modo local</h1>
              <p className="mt-2 text-sm text-stone-500">
                A redefinição de senha funciona apenas com o Supabase configurado. No ambiente de demonstração use{' '}
                <span className="font-mono text-stone-700">admin@axe.com</span> / <span className="font-mono text-stone-700">capoeira123</span>.
              </p>
              <Link to="/" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                <ArrowLeft className="h-4 w-4" /> Voltar para o login
              </Link>
            </div>
          ) : done ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Check className="h-7 w-7" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Senha alterada!</h1>
              <p className="mt-2 text-sm text-stone-500">Sua nova senha já está ativa. Entre novamente para acessar o painel.</p>
              <Button size="lg" className="mt-6 w-full" onClick={goLogin}>
                Ir para o login
              </Button>
            </div>
          ) : !recovery && !user ? (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Link inválido ou expirado</h1>
              <p className="mt-2 text-sm text-stone-500">
                Solicite um novo link de recuperação na tela de login. O link tem validade limitada por segurança.
              </p>
              <Link to="/" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                <ArrowLeft className="h-4 w-4" /> Solicitar novo link
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center gap-2 text-brand-700">
                <KeyRound className="h-5 w-5" />
                <h1 className="font-display text-2xl font-semibold text-ink">Criar nova senha</h1>
              </div>
              <p className="text-sm text-stone-500">Defina uma nova senha de acesso para a conta {user?.email ? <strong>{user.email}</strong> : 'administrador'}.</p>

              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="Nova senha" htmlFor="password" required>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <Input
                      id="password"
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShow((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                      aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-400">Mínimo de 6 caracteres.</p>
                </Field>

                <Field label="Confirmar nova senha" htmlFor="confirm" required>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <Input
                      id="confirm"
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </Field>

                {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}

                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {loading ? 'Salvando...' : 'Definir nova senha'}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
