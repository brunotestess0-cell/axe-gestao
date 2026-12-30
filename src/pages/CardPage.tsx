import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CreditCard, Printer, Search, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { useVerificationQr } from '../lib/qr'
import { Avatar, Button, Card, CardHeader, EmptyState, Field, Input, SectionTitle } from '../components/ui'
import CardFaces from '../components/CardFaces'
import { paidMonthsForStudent, planOf } from '../lib/selectors'

export default function CardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db } = useStore()
  const [selectedId, setSelectedId] = useState(id ?? db.students[0]?.id ?? '')
  const [search, setSearch] = useState('')

  const sorted = useMemo(() => [...db.students].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), [db.students])
  const filtered = sorted.filter((s) => `${s.name} ${s.matricula}`.toLowerCase().includes(search.toLowerCase()))
  const student = db.students.find((s) => s.id === selectedId)
  const plan = student ? planOf(db, student.planId) : undefined
  const paidMonths = student ? paidMonthsForStudent(db, student.id) : []
  const missingAcademyInfo = [
    !db.academy.phone?.trim() && 'telefone',
    !db.academy.email?.trim() && 'e-mail',
    !db.academy.address?.trim() && 'endereço',
  ].filter(Boolean) as string[]
  const validity = `31/12/${new Date().getFullYear()}`
  const qr = useVerificationQr(student)

  if (db.students.length === 0) {
    return (
      <div>
        <SectionTitle title="Carteirinha do aluno" description="Gere e imprima a carteira de identificação." />
        <Card>
          <EmptyState
            icon={<CreditCard className="h-5 w-5" />}
            title="Nenhum aluno cadastrado"
            description="Cadastre um aluno para gerar a carteirinha."
            action={<Button onClick={() => navigate('/alunos/novo')}>Cadastrar aluno</Button>}
          />
        </Card>
      </div>
    )
  }

  return (
    <div>
      <SectionTitle
        title="Carteirinha do aluno"
        description="Carteira de identificação com QR Code de verificação. Pronta para impressão em PVC (CR80)."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/alunos')}>
              <ArrowLeft className="h-4 w-4" /> Alunos
            </Button>
            <Button
              onClick={() => student && navigate(`/carteirinha/imprimir?aluno=${encodeURIComponent(student.id)}`)}
              disabled={!student}
            >
              <Printer className="h-4 w-4" /> Imprimir carteirinha
            </Button>
          </div>
        }
      />

      {missingAcademyInfo.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            <strong>Faltam dados da academia na carteirinha:</strong> {missingAcademyInfo.join(', ')}. Esses campos aparecem no verso —
            complete em Configurações e salve.
          </span>
          <Button size="sm" variant="outline" onClick={() => navigate('/configuracoes')}>
            Completar em Configurações
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader title="Selecionar aluno" subtitle="Escolha quem receberá a carteirinha" />
          <div className="space-y-3 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 text-stone-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar aluno..." className="pl-9" />
            </div>
            <div className="max-h-[430px] space-y-1 overflow-y-auto pr-1">
              {filtered.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                    selectedId === s.id ? 'border-brand-300 bg-brand-50' : 'border-transparent hover:bg-stone-50'
                  }`}
                >
                  <Avatar name={s.name} photo={s.photo} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                    <p className="text-[11px] text-stone-500">
                      {s.matricula} · {s.belt}
                    </p>
                  </div>
                  {selectedId === s.id && <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />}
                </button>
              ))}
              {filtered.length === 0 && <p className="py-6 text-center text-xs text-stone-500">Nenhum aluno encontrado.</p>}
            </div>
            <Field label="Validade da carteirinha">
              <Input value={validity} readOnly className="bg-stone-50" />
            </Field>
            <p className="rounded-xl bg-stone-50 p-3 text-[11px] leading-relaxed text-stone-500">
              <strong className="text-stone-700">Dica de impressão:</strong> use papel couché 300g ou PVC, com a opção “Tamanho real” (100%) e cores ativadas. O QR Code leva à página de verificação do aluno.
            </p>
          </div>
        </Card>

        <div>
          {student ? (
            <CardFaces student={student} plan={plan} academy={db.academy} validity={validity} qr={qr} paidMonths={paidMonths} />
          ) : (
            <Card>
              <EmptyState icon={<Search className="h-5 w-5" />} title="Selecione um aluno" description="Escolha um aluno na lista para visualizar a carteirinha." />
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
