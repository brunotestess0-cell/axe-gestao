import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BadgeCheck, CircleAlert, Loader2, Music4, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { loadVerification, type PublicAcademy, type VerificationInfo } from '../lib/storage'
import { Avatar, Badge } from '../components/ui'
import { fmtDate, isMinor } from '../lib/format'
import { planOf } from '../lib/selectors'

interface CardInfo {
  name: string
  matricula: string
  photo: string
  belt: string
  planName: string
  joinDate: string
  status: string
  minor: boolean
}

export default function Verify() {
  const { matricula } = useParams()
  const { db, mode, ready, dataKey, syncedKey } = useStore()
  const { user } = useAuth()

  // No modo Supabase sem sessão (ou antes da sincronização), o store ainda
  // contém o seed de demonstração. A verificação pública só usa dados locais
  // no modo local ou quando a base da academia já foi carregada.
  const useLocalData = mode === 'local' || (Boolean(user) && ready && syncedKey === dataKey)
  const localStudent = useLocalData ? db.students.find((s) => s.matricula === matricula) : undefined
  const needRemote = mode === 'supabase' && !localStudent

  const [remote, setRemote] = useState<{ student: VerificationInfo | null; academy: PublicAcademy | null } | null>(null)
  const [loading, setLoading] = useState(needRemote)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    document.title = 'Verificação de carteirinha — Axé Gestão'
  }, [])

  useEffect(() => {
    if (!needRemote || !matricula) return
    let active = true
    setLoading(true)
    loadVerification(matricula)
      .then((res) => {
        if (!active) return
        setRemote(res)
        setFailed(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [needRemote, matricula])

  const info: CardInfo | null = localStudent
    ? {
        name: localStudent.name,
        matricula: localStudent.matricula,
        photo: localStudent.photo,
        belt: localStudent.belt,
        planName: planOf(db, localStudent.planId)?.name ?? '—',
        joinDate: localStudent.joinDate,
        status: localStudent.status,
        minor: isMinor(localStudent.birthDate),
      }
    : remote?.student
      ? {
          name: remote.student.name,
          matricula: remote.student.matricula,
          photo: '',
          belt: remote.student.belt,
          planName: remote.student.planName || '—',
          joinDate: remote.student.joinDate,
          status: remote.student.status,
          minor: Boolean(remote.student.minor),
        }
      : null

  const academyName = useLocalData ? db.academy.name : remote?.academy?.name ?? ''
  const academyPhone = useLocalData ? db.academy.phone : remote?.academy?.phone ?? ''

  const active = info && (info.status === 'ativo' || info.status === 'experimental')
  const validity = `31/12/${new Date().getFullYear()}`

  return (
    <div className="pattern-axe flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-3 text-white">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
          <Music4 className="h-6 w-6" />
        </div>
        <div>
          <p className="font-display text-xl font-semibold">{academyName || 'Axé Gestão'}</p>
          <p className="text-xs text-brand-200">Verificação de carteirinha</p>
        </div>
      </div>

      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-pop">
        <div className="h-1.5 bg-gradient-to-r from-brand-800 via-brand-600 to-gold-400" />

        {loading ? (
          <div className="flex flex-col items-center px-8 py-16 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-4 text-sm font-medium text-stone-600">Consultando a carteirinha...</p>
            <p className="mt-1 text-xs text-stone-400">Isso leva só um instante.</p>
          </div>
        ) : failed ? (
          <div className="flex flex-col items-center px-8 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
              <CircleAlert className="h-8 w-8" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Não foi possível verificar</h1>
            <p className="mt-2 text-sm text-stone-500">
              Tivemos um problema de conexão com a base da academia. Tente novamente em instantes ou procure a secretaria.
            </p>
          </div>
        ) : !info ? (
          <div className="flex flex-col items-center px-8 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
              <CircleAlert className="h-8 w-8" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Carteirinha não encontrada</h1>
            <p className="mt-2 text-sm text-stone-500">
              Não localizamos a matrícula <strong className="text-stone-700">{matricula}</strong> na base da academia. Verifique o código ou
              procure a secretaria.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 p-6">
              <Avatar name={info.name} photo={info.photo} size={72} className="rounded-2xl" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {active ? <BadgeCheck className="h-5 w-5 text-brand-600" /> : <CircleAlert className="h-5 w-5 text-amber-500" />}
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Aluno(a) verificado(a)</p>
                </div>
                <h1 className="mt-0.5 truncate font-display text-xl font-semibold text-ink">{info.name}</h1>
                <p className="text-sm text-stone-500">Matrícula {info.matricula}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-stone-100 p-6">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Graduação</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{info.belt || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Plano</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{info.planName}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Aluno desde</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{fmtDate(info.joinDate)}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Validade da carteira</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{validity}</p>
              </div>
            </div>

            <div className="px-6 pb-6">
              <div
                className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
                  active ? 'bg-brand-50 text-brand-800' : 'bg-amber-50 text-amber-800'
                }`}
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">{active ? 'Carteirinha válida' : `Carteirinha ${info.status}`}</p>
                  <p className="mt-0.5 opacity-80">
                    {active
                      ? `Situação ${info.status} na academia. Documento de identificação interno.`
                      : 'A situação do aluno não está ativa. Procure a secretaria da academia para regularizar.'}
                  </p>
                  {info.minor && <p className="mt-1 opacity-80">Aluno menor de idade — responsável legal cadastrado.</p>}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-stone-400">
                <span>{academyPhone}</span>
                <Badge tone="gold">Axé Gestão</Badge>
              </div>
            </div>
          </>
        )}
      </div>

      <Link to="/" className="mt-6 text-xs text-brand-200 underline-offset-2 hover:underline">
        Acessar o sistema
      </Link>
    </div>
  )
}
