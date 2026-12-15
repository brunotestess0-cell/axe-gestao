import { useState } from 'react'
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Lock, Mail, Music4, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { Button, Field, Input } from '../components/ui'
import { DEMO_EMAIL, DEMO_PASSWORD, useAuth } from '../lib/auth'
import { allowSignup } from '../lib/storage'

type View = 'login' | 'signup' | 'forgot'

export default function Login() {
  const { mode, signIn, signUp, resetPassword } = useAuth()
  const [view, setView] = useState<View>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const local = mode === 'local'

  const go = (v: View) => {
    setView(v)
    setError('')
    setNotice('')
    setPassword('')
    setConfirm('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (view === 'forgot') {
      if (!email.trim()) return setError('Informe seu e-mail.')
      setLoading(true)
      const res = await resetPassword(email)
      setLoading(false)
      if (res.error) return setError(res.error)
      setNotice(res.message ?? 'Link enviado.')
      return
    }

    if (view === 'signup') {
      if (name.trim().length < 3) return setError('Informe seu nome completo.')
      if (!email.trim()) return setError('Informe seu e-mail.')
      if (password.length < 6) return setError('A senha deve ter ao menos 6 caracteres.')
      if (password !== confirm) return setError('As senhas não conferem.')
      setLoading(true)
      const res = await signUp(name, email, password)
      setLoading(false)
      if (res.error) return setError(res.error)
      if (res.message) {
        setNotice(res.message)
        setView('login')
        setPassword('')
        setConfirm('')
      }
      return
    }

    if (!email.trim() || !password) return setError('Informe e-mail e senha.')
    setLoading(true)
    const res = await signIn(email, password)
    if (res.error) {
      setError(res.error)
      setLoading(false)
    }
    // Em caso de sucesso o App troca de tela automaticamente.
  }

  const fillDemo = () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError('')
  }

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Painel visual */}
      <div className="pattern-axe relative hidden w-[46%] flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
            <Music4 className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-xl font-semibold">Axé Gestão</p>
            <p className="text-xs text-brand-200">Sistema para academias de capoeira</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <div className="mb-6 h-1 w-14 rounded-full bg-gold-400" />
          <h1 className="font-display text-4xl font-semibold leading-tight xl:text-5xl">A roda, a música e a gestão no mesmo compasso.</h1>
          <p className="mt-5 text-sm leading-relaxed text-brand-100/90">
            Organize alunos, turmas, professores, responsáveis e mensalidades em um só lugar. Gere carteirinhas com QR Code e acompanhe a
            história de cada aluno dentro da academia.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-100">
            {['Cadastro completo e carteirinha digital', 'Controle de turmas, horários e frequência', 'Relatórios financeiros e inadimplência'].map(
              (item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-400/20 text-gold-300">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <p className="text-[11px] text-brand-300">
          {local ? 'Axé Gestão · v1.1 · Ambiente de demonstração' : 'Axé Gestão · v1.1 · Acesso protegido pelo Supabase Auth'}
        </p>

        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-gold-400/20" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full border border-white/10" />
      </div>

      {/* Formulário */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
              <Music4 className="h-6 w-6" />
            </div>
            <p className="font-display text-2xl font-semibold">Axé Gestão</p>
            <p className="text-sm text-stone-500">Sistema para academias de capoeira</p>
          </div>

          <div className="mb-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${
                local ? 'bg-gold-50 text-gold-800 ring-gold-600/20' : 'bg-brand-50 text-brand-700 ring-brand-600/15'
              }`}
            >
              <ShieldCheck className="h-3 w-3" /> {local ? 'Modo demonstração local' : 'Supabase Auth conectado'}
            </span>
          </div>

          <h2 className="font-display text-3xl font-semibold text-ink">
            {view === 'login' ? 'Bem-vindo(a) de volta' : view === 'signup' ? 'Criar conta de acesso' : 'Recuperar senha'}
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            {view === 'login'
              ? 'Acesse o painel administrativo da academia.'
              : view === 'signup'
                ? 'Cadastre o primeiro administrador da academia.'
                : 'Enviaremos um link de redefinição para o seu e-mail.'}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {view === 'signup' && (
              <Field label="Nome completo" htmlFor="name" required>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    id="name"
                    autoComplete="name"
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </Field>
            )}

            <Field label="E-mail" htmlFor="email" required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="voce@academia.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                />
              </div>
            </Field>

            {view !== 'forgot' && (
              <Field label="Senha" htmlFor="password" required>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    id="password"
                    type={show ? 'text' : 'password'}
                    autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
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
                {view === 'signup' && <p className="text-[11px] text-stone-400">Mínimo de 6 caracteres.</p>}
              </Field>
            )}

            {view === 'signup' && (
              <Field label="Confirmar senha" htmlFor="confirm" required>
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
            )}

            {view === 'login' && !local && (
              <div className="flex justify-end">
                <button type="button" onClick={() => go('forgot')} className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline">
                  Esqueci minha senha
                </button>
              </div>
            )}

            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}
            {notice && (
              <p className="flex items-start gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {notice}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {loading
                ? 'Aguarde...'
                : view === 'login'
                  ? 'Entrar no sistema'
                  : view === 'signup'
                    ? 'Criar conta'
                    : 'Enviar link de recuperação'}
            </Button>
          </form>

          {view === 'login' && !local && allowSignup && (
            <p className="mt-4 text-center text-xs text-stone-500">
              Primeiro acesso?{' '}
              <button type="button" onClick={() => go('signup')} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                Criar conta de administrador
              </button>
            </p>
          )}

          {view !== 'login' && (
            <button type="button" onClick={() => go('login')} className="mx-auto mt-4 flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-brand-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Voltar para o login
            </button>
          )}

          {local && (
            <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white/70 p-4">
              <p className="text-xs font-semibold text-ink">Ambiente de demonstração</p>
              <p className="mt-1 text-xs text-stone-500">
                E-mail: <span className="font-mono text-stone-700">{DEMO_EMAIL}</span>
                <br />
                Senha: <span className="font-mono text-stone-700">{DEMO_PASSWORD}</span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={fillDemo} className="text-xs font-semibold text-brand-700 underline-offset-2 hover:underline">
                  Preencher credenciais
                </button>
                <span className="text-stone-300">|</span>
                <button
                  type="button"
                  onClick={async () => {
                    setLoading(true)
                    await signIn(DEMO_EMAIL, DEMO_PASSWORD)
                  }}
                  className="text-xs font-semibold text-stone-600 underline-offset-2 hover:underline"
                >
                  Entrar direto
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] text-stone-400">
            {local
              ? 'Configure o Supabase (.env) para ativar login real e banco na nuvem.'
              : 'Conexão segura · Supabase Auth · seus dados ficam na sua conta.'}
          </p>
        </div>
      </div>
    </div>
  )
}
