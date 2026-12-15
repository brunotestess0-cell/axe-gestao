import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { ArrowLeft, CreditCard, Printer, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { useStore } from '../lib/store'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Field, Input, Select, SectionTitle } from '../components/ui'
import { age, fmtDate, isMinor } from '../lib/format'
import { planOf } from '../lib/selectors'

export default function CardPage() {
  const { id } = useParams()
  const { db } = useStore()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(id ?? db.students[0]?.id ?? '')
  const [search, setSearch] = useState('')
  const [qr, setQr] = useState('')

  const sorted = useMemo(() => [...db.students].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), [db.students])
  const filtered = sorted.filter((s) => `${s.name} ${s.matricula}`.toLowerCase().includes(search.toLowerCase()))
  const student = db.students.find((s) => s.id === selectedId)
  const plan = student ? planOf(db, student.planId) : undefined
  const academy = db.academy

  const validityYear = new Date().getFullYear()
  const validity = `31/12/${validityYear}`
  const verificationUrl = `${(academy.site || window.location.origin).replace(/\/$/, '')}/verificar/${student?.matricula ?? ''}`

  useEffect(() => {
    if (!student) return
    let active = true
    QRCode.toDataURL(verificationUrl, {
      margin: 1,
      width: 320,
      color: { dark: '#081f17', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => active && setQr(url))
      .catch(() => active && setQr(''))
    return () => {
      active = false
    }
  }, [student, verificationUrl])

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
      <div className="no-print">
        <SectionTitle
          title="Carteirinha do aluno"
          description="Carteira de identificação com QR Code de verificação. Pronta para impressão em PVC (CR80)."
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/alunos')}>
                <ArrowLeft className="h-4 w-4" /> Alunos
              </Button>
              <Button onClick={() => window.print()} disabled={!student}>
                <Printer className="h-4 w-4" /> Imprimir carteirinha
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
          <Card className="no-print">
            <CardHeader title="Selecionar aluno" subtitle="Escolha quem receberá a carteirinha" />
            <div className="space-y-3 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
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
                <strong className="text-stone-700">Dica de impressão:</strong> use papel couché 300g ou PVC, com a opção “Tamanho real” (100%) e cores ativadas.
                O QR Code leva à página de verificação do aluno.
              </p>
            </div>
          </Card>

          <div className="print-only">
            <div className="no-print mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="gold">
                <Sparkles className="h-3 w-3" /> Pré-visualização
              </Badge>
              <span className="text-[11px] text-stone-500">Frente e verso · 85,6 × 54 mm</span>
            </div>

            {student && (
              <div id="print-area" className="space-y-5">
                {/* FRENTE */}
                <div className="card-face relative mx-auto overflow-hidden rounded-[14px] shadow-pop" style={{ width: '85.6mm', height: '54mm' }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800" />
                  <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full border-[10px] border-gold-400/15" />
                  <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border-[10px] border-white/5" />
                  <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />

                  <div className="relative flex h-full flex-col px-3 pb-2 pt-2.5">
                    {/* header */}
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
                        {academy.logo ? <img src={academy.logo} alt="" className="h-full w-full rounded-md object-cover" /> : <Sparkles className="h-3 w-3" />}
                      </div>
                      <div className="min-w-0 leading-none">
                        <p className="truncate text-[8px] font-bold uppercase tracking-wide text-white">{academy.name}</p>
                        <p className="mt-0.5 truncate text-[5.5px] uppercase tracking-wider text-gold-300">{academy.group || 'Capoeira'}</p>
                      </div>
                      <p className="ml-auto text-[5px] font-semibold uppercase tracking-widest text-brand-300">Carteira de aluno</p>
                    </div>

                    {/* corpo */}
                    <div className="mt-2 flex flex-1 gap-2.5">
                      <div className="h-[22mm] w-[16mm] shrink-0 overflow-hidden rounded-md bg-brand-100 ring-1 ring-gold-300/50">
                        {student.photo ? (
                          <img src={student.photo} alt={student.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-brand-700">
                            <span className="text-[14px] font-bold">{student.name.slice(0, 2).toUpperCase()}</span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[9.5px] font-bold leading-tight text-white">{student.name}</p>
                        <p className="mt-0.5 text-[5.5px] uppercase tracking-wider text-brand-300">Matrícula</p>
                        <p className="text-[7.5px] font-semibold text-gold-300">{student.matricula}</p>

                        <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5">
                          <div>
                            <p className="text-[5px] uppercase tracking-wider text-brand-300">Graduação</p>
                            <p className="truncate text-[6.5px] font-medium text-white">{student.belt}</p>
                          </div>
                          <div>
                            <p className="text-[5px] uppercase tracking-wider text-brand-300">Plano</p>
                            <p className="truncate text-[6.5px] font-medium text-white">{plan?.name ?? '—'}</p>
                          </div>
                          <div>
                            <p className="text-[5px] uppercase tracking-wider text-brand-300">Nascimento</p>
                            <p className="text-[6.5px] font-medium text-white">{fmtDate(student.birthDate)}</p>
                          </div>
                          <div>
                            <p className="text-[5px] uppercase tracking-wider text-brand-300">Validade</p>
                            <p className="text-[6.5px] font-medium text-gold-300">{validity}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-center justify-between">
                        <div className="rounded-md bg-white p-0.5">
                          {qr ? <img src={qr} alt="QR Code de verificação" className="h-[14mm] w-[14mm]" /> : <div className="h-[14mm] w-[14mm]" />}
                        </div>
                        <p className="mt-1 text-center text-[4.5px] leading-tight text-brand-300">
                          Escaneie para
                          <br />
                          verificar
                        </p>
                      </div>
                    </div>

                    <div className="mt-1 flex items-end justify-between border-t border-white/10 pt-1">
                      <p className="text-[5px] text-brand-300">
                        {academy.phone} · {academy.email}
                      </p>
                      <div className="text-right">
                        <p className="border-b border-gold-300/60 pb-0.5 text-[6px] font-semibold text-gold-200">{academy.responsible || 'Mestre responsável'}</p>
                        <p className="mt-0.5 text-[4.5px] uppercase tracking-wider text-brand-300">Mestre responsável</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* VERSO */}
                <div className="card-face relative mx-auto overflow-hidden rounded-[14px] bg-white shadow-pop ring-1 ring-stone-200" style={{ width: '85.6mm', height: '54mm' }}>
                  <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between bg-brand-950 px-3 py-1.5">
                      <p className="text-[6.5px] font-bold uppercase tracking-widest text-white">{academy.name}</p>
                      <p className="text-[5px] uppercase tracking-wider text-gold-300">Verso</p>
                    </div>
                    <div className="flex flex-1 gap-2.5 px-3 py-2">
                      <div className="flex-1">
                        <p className="text-[5.5px] font-bold uppercase tracking-wider text-brand-800">Informações</p>
                        <p className="mt-0.5 text-[5px] leading-[1.6] text-stone-600">{academy.cardFooter}</p>
                        <p className="mt-1 text-[5px] leading-[1.6] text-stone-600">
                          <strong className="text-stone-800">Contato:</strong> {academy.phone}
                          <br />
                          <strong className="text-stone-800">E-mail:</strong> {academy.email}
                          <br />
                          <strong className="text-stone-800">Endereço:</strong> {academy.address} {academy.city ? `— ${academy.city}` : ''}
                        </p>
                        <div className="mt-1 flex items-center gap-1">
                          <span className="rounded-sm bg-brand-50 px-1 py-0.5 text-[4.5px] font-semibold uppercase tracking-wider text-brand-700">
                            {isMinor(student.birthDate) ? 'Aluno menor de idade' : `Aluno desde ${fmtDate(student.joinDate)}`}
                          </span>
                          <span className="rounded-sm bg-gold-50 px-1 py-0.5 text-[4.5px] font-semibold uppercase tracking-wider text-gold-800">{student.belt}</span>
                        </div>
                      </div>
                      <div className="flex w-[26mm] shrink-0 flex-col items-center justify-center border-l border-dashed border-stone-200 pl-2">
                        <div className="rounded-md border border-stone-200 bg-white p-1">
                          {qr ? <img src={qr} alt="QR Code" className="h-[16mm] w-[16mm]" /> : <div className="h-[16mm] w-[16mm]" />}
                        </div>
                        <p className="mt-1 text-center text-[4px] leading-tight text-stone-500">
                          Verificação digital
                          <br />
                          {student.matricula}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-stone-100 px-3 py-1">
                      <p className="text-[4.5px] text-stone-400">Documento de identificação interno — não substitui RG/CPF.</p>
                      <p className="text-[4.5px] font-semibold text-brand-700">Axé Gestão</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {!student && (
        <Card className="no-print mt-4">
          <EmptyState icon={<Search className="h-5 w-5" />} title="Selecione um aluno" description="Escolha um aluno na lista para visualizar a carteirinha." />
        </Card>
      )}
    </div>
  )
}
