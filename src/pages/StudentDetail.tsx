import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Cake,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Droplets,
  FileText,
  GraduationCap,
  HeartHandshake,
  History,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Receipt,
  Save,
  ShieldAlert,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useStore } from '../lib/store'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Modal,
  Progress,
  Select,
  Tabs,
  Textarea,
  cn,
  paymentStatusLabel,
  paymentStatusTone,
  studentStatusTone,
  useToast,
} from '../components/ui'
import { PaymentModal } from '../components/PaymentModal'
import { EVENT_TYPE_LABEL, type EventType, type Payment, type StudentEvent } from '../lib/types'
import { age, brl, fmtDate, fmtDateTime, isMinor, paymentStatus, paymentTotal, todayISO, uid } from '../lib/format'
import { attendanceOfStudent, attendanceStats, planOf, scheduleLabel, studentPayments } from '../lib/selectors'

type Tab = 'resumo' | 'historico' | 'pagamentos' | 'frequencia'

const EVENT_ICON: Record<EventType, React.ReactNode> = {
  matricula: <FileText className="h-3.5 w-3.5" />,
  graduacao: <GraduationCap className="h-3.5 w-3.5" />,
  exame: <GraduationCap className="h-3.5 w-3.5" />,
  evento: <CalendarClock className="h-3.5 w-3.5" />,
  ocorrencia: <ShieldAlert className="h-3.5 w-3.5" />,
  observacao: <FileText className="h-3.5 w-3.5" />,
  financeiro: <Wallet className="h-3.5 w-3.5" />,
}

const EVENT_TONE: Record<EventType, string> = {
  matricula: 'bg-brand-100 text-brand-700',
  graduacao: 'bg-gold-100 text-gold-800',
  exame: 'bg-gold-100 text-gold-800',
  evento: 'bg-sky-100 text-sky-700',
  ocorrencia: 'bg-red-100 text-red-700',
  observacao: 'bg-stone-100 text-stone-600',
  financeiro: 'bg-emerald-100 text-emerald-700',
}

const InfoRow = ({ icon, label, value }: { icon?: React.ReactNode; label: string; value?: React.ReactNode }) => (
  <div className="flex items-start gap-2.5">
    {icon && <span className="mt-0.5 text-stone-400">{icon}</span>}
    <div className="min-w-0">
      <p className="text-[10px] font-medium uppercase tracking-wide text-stone-400">{label}</p>
      <p className="break-words text-sm text-ink">{value || <span className="text-stone-400">Não informado</span>}</p>
    </div>
  </div>
)

export default function StudentDetail() {
  const { id } = useParams()
  const { db, saveItem, removeItem } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('resumo')
  const [payModal, setPayModal] = useState<{ open: boolean; payment: Payment | null }>({ open: false, payment: null })
  const [eventModal, setEventModal] = useState(false)
  const [eventForm, setEventForm] = useState<{ type: EventType; date: string; title: string; description: string }>({
    type: 'observacao',
    date: todayISO(),
    title: '',
    description: '',
  })

  const student = useMemo(() => db.students.find((s) => s.id === id), [db.students, id])

  if (!student) {
    return (
      <Card>
        <EmptyState
          icon={<UserRound className="h-5 w-5" />}
          title="Aluno não encontrado"
          description="O cadastro pode ter sido removido."
          action={<Button onClick={() => navigate('/alunos')}>Voltar para alunos</Button>}
        />
      </Card>
    )
  }

  const plan = planOf(db, student.planId)
  const studentAge = age(student.birthDate)
  const minor = isMinor(student.birthDate)
  const payments = studentPayments(db, student.id)
  const attendance = attendanceOfStudent(db, student.id)
  const stats = attendanceStats(attendance)
  const events = db.events.filter((e) => e.studentId === student.id).sort((a, b) => b.date.localeCompare(a.date))
  const paidTotal = payments.filter((p) => paymentStatus(p) === 'pago').reduce((a, p) => a + paymentTotal(p), 0)
  const openTotal = payments.filter((p) => ['pendente', 'atrasado'].includes(paymentStatus(p))).reduce((a, p) => a + paymentTotal(p), 0)
  const nextOverdue = payments.filter((p) => paymentStatus(p) === 'atrasado')
  const classes = db.classes.filter((c) => student.classIds.includes(c.id))
  const guardians = db.guardians.filter((g) => student.guardianIds.includes(g.id))

  const markPaid = (p: Payment) => {
    const paidAt = todayISO()
    saveItem('payments', { ...p, status: 'pago', paidAt, method: p.method || 'pix' })
    saveItem('events', {
      id: uid('ev'),
      studentId: student.id,
      date: paidAt,
      type: 'financeiro',
      title: `Pagamento recebido — ${brl(paymentTotal(p))}`,
      description: `${p.description} (ref. ${p.reference}).`,
    })
    toast('Pagamento registrado como recebido.')
  }

  const deletePayment = (p: Payment) => {
    if (!window.confirm(`Excluir a mensalidade "${p.description}" (ref. ${p.reference})?`)) return
    removeItem('payments', p.id)
    toast('Mensalidade excluída.', 'info')
  }

  const deleteEvent = (ev: StudentEvent) => {
    if (!window.confirm(`Excluir o registro "${ev.title}" do histórico?`)) return
    removeItem('events', ev.id)
    toast('Registro removido do histórico.', 'info')
  }

  const saveEvent = () => {
    if (eventForm.title.trim().length < 3) {
      toast('Informe um título para o registro.', 'error')
      return
    }
    saveItem('events', {
      id: uid('ev'),
      studentId: student.id,
      date: eventForm.date || todayISO(),
      type: eventForm.type,
      title: eventForm.title.trim(),
      description: eventForm.description.trim(),
    })
    setEventModal(false)
    setEventForm({ type: 'observacao', date: todayISO(), title: '', description: '' })
    setTab('historico')
    toast('Registro adicionado ao histórico do aluno.')
  }

  return (
    <div>
      <button onClick={() => navigate('/alunos')} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Voltar para alunos
      </button>

      {/* Cabeçalho do aluno */}
      <Card className="overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-brand-800 via-brand-600 to-gold-400" />
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={student.name} photo={student.photo} size={84} className="rounded-2xl ring-4 ring-brand-50" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">{student.name}</h1>
                <Badge tone={studentStatusTone[student.status]}>{student.status}</Badge>
                {minor && <Badge tone="blue">menor de idade</Badge>}
              </div>
              <p className="mt-1 text-sm text-stone-500">
                Matrícula <span className="font-medium text-stone-700">{student.matricula}</span> · {studentAge ?? '—'} anos · Desde {fmtDate(student.joinDate)}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Badge tone="gold">{student.belt}</Badge>
                {plan && <Badge tone="green">{plan.name}</Badge>}
                {classes.map((c) => (
                  <Badge key={c.id} tone="gray">
                    {c.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(`/alunos/${student.id}/editar`)}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </Button>
            <Button variant="gold" size="sm" onClick={() => navigate(`/carteirinha/${student.id}`)}>
              <CreditCard className="h-3.5 w-3.5" /> Carteirinha
            </Button>
            <Button size="sm" onClick={() => setPayModal({ open: true, payment: null })}>
              <Plus className="h-3.5 w-3.5" /> Mensalidade
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setEventModal(true)}>
              <History className="h-3.5 w-3.5" /> Novo registro
            </Button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto border-t border-stone-100 px-4 py-2 sm:px-6">
          {(
            [
              ['resumo', 'Resumo'],
              ['historico', `Histórico (${events.length})`],
              ['pagamentos', `Pagamentos (${payments.length})`],
              ['frequencia', `Frequência (${attendance.length})`],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition',
                tab === t ? 'bg-brand-50 text-brand-800' : 'text-stone-500 hover:bg-stone-50 hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* RESUMO */}
      {tab === 'resumo' && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <CardHeader title="Dados pessoais" subtitle="Informações cadastrais" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-4 p-5 sm:grid-cols-3">
                <InfoRow icon={<Cake className="h-4 w-4" />} label="Nascimento" value={student.birthDate ? `${fmtDate(student.birthDate)} (${studentAge} anos)` : ''} />
                <InfoRow label="Sexo" value={student.gender === 'M' ? 'Masculino' : student.gender === 'F' ? 'Feminino' : student.gender === 'O' ? 'Outro' : ''} />
                <InfoRow label="CPF" value={student.cpf} />
                <InfoRow label="RG" value={student.rg} />
                <InfoRow icon={<Phone className="h-4 w-4" />} label="Telefone" value={student.phone} />
                <InfoRow icon={<Mail className="h-4 w-4" />} label="E-mail" value={student.email} />
                <div className="col-span-2 sm:col-span-3">
                  <InfoRow icon={<MapPin className="h-4 w-4" />} label="Endereço" value={[student.address, student.city].filter(Boolean).join(' — ')} />
                </div>
                <InfoRow label="Contato de emergência" value={student.emergencyContact} />
                <InfoRow label="Telefone de emergência" value={student.emergencyPhone} />
              </div>
            </Card>

            <Card>
              <CardHeader title="Saúde e observações" subtitle="Visível apenas para a administração" />
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <div className="rounded-xl bg-stone-50 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <Droplets className="h-3.5 w-3.5 text-red-500" /> Restrições de saúde
                  </p>
                  <p className="mt-2 text-sm text-stone-600">{student.healthNotes || 'Nenhuma restrição informada.'}</p>
                </div>
                <div className="rounded-xl bg-stone-50 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <FileText className="h-3.5 w-3.5 text-brand-600" /> Observações gerais
                  </p>
                  <p className="mt-2 text-sm text-stone-600">{student.notes || 'Nenhuma observação registrada.'}</p>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader title="Turmas matriculadas" subtitle={`${classes.length} turma(s)`} />
              {classes.length === 0 ? (
                <EmptyState icon={<GraduationCap className="h-5 w-5" />} title="Nenhuma turma vinculada" description="Edite o aluno para inscrevê-lo em uma turma." />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {classes.map((c) => {
                    const teacher = db.teachers.find((t) => t.id === c.teacherId)
                    return (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{c.name}</p>
                          <p className="text-[11px] text-stone-500">{scheduleLabel(c)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-medium text-stone-700">{teacher?.nickname || teacher?.name || 'Sem professor'}</p>
                          <p className="text-[11px] text-stone-400">{c.room}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Resumo financeiro" subtitle="Situação das mensalidades" />
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between rounded-xl bg-brand-50 px-3.5 py-2.5">
                  <span className="text-xs text-brand-800">Total pago</span>
                  <span className="text-sm font-semibold text-brand-900">{brl(paidTotal)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5">
                  <span className="text-xs text-amber-800">Em aberto / atrasado</span>
                  <span className="text-sm font-semibold text-amber-900">{brl(openTotal)}</span>
                </div>
                {nextOverdue.length > 0 && (
                  <div className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-[11px] text-red-700">
                    <strong>{nextOverdue.length} mensalidade(s) em atraso.</strong> Vencimento mais antigo: {fmtDate(nextOverdue[nextOverdue.length - 1].dueDate)}.
                  </div>
                )}
                <Button variant="outline" className="w-full" onClick={() => setTab('pagamentos')}>
                  <Receipt className="h-4 w-4" /> Ver todos os pagamentos
                </Button>
              </div>
            </Card>

            <Card>
              <CardHeader title="Frequência" subtitle={`${stats.total} aula(s) registrada(s)`} />
              <div className="p-5">
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-semibold text-ink">{stats.taxa}%</span>
                  <span className="text-[11px] text-stone-500">taxa de presença</span>
                </div>
                <div className="mt-2">
                  <Progress value={stats.taxa} tone={stats.taxa >= 75 ? 'green' : stats.taxa >= 50 ? 'amber' : 'red'} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-brand-50 py-2">
                    <p className="text-sm font-semibold text-brand-800">{stats.presentes}</p>
                    <p className="text-[10px] text-brand-700">Presenças</p>
                  </div>
                  <div className="rounded-lg bg-red-50 py-2">
                    <p className="text-sm font-semibold text-red-700">{stats.faltas}</p>
                    <p className="text-[10px] text-red-600">Faltas</p>
                  </div>
                  <div className="rounded-lg bg-amber-50 py-2">
                    <p className="text-sm font-semibold text-amber-700">{stats.justificadas}</p>
                    <p className="text-[10px] text-amber-600">Justificadas</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Responsáveis"
                subtitle={minor ? 'Obrigatório para menores' : 'Contatos vinculados'}
                action={
                  <Button variant="ghost" size="sm" onClick={() => navigate('/responsaveis')}>
                    Gerenciar
                  </Button>
                }
              />
              {guardians.length === 0 ? (
                <div className="p-4">
                  {minor ? (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> Aluno menor sem responsável vinculado. Edite o cadastro para regularizar.
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500">Nenhum responsável vinculado.</p>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {guardians.map((g) => (
                    <li key={g.id} className="flex items-start gap-3 px-5 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                        <HeartHandshake className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">{g.name}</p>
                        <p className="text-[11px] text-stone-500">
                          {g.relationship} · {g.phone}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* HISTÓRICO */}
      {tab === 'historico' && (
        <Card className="mt-4">
          <CardHeader
            title="Histórico individual"
            subtitle="Linha do tempo completa do aluno na academia"
            action={
              <Button size="sm" onClick={() => setEventModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Novo registro
              </Button>
            }
          />
          {events.length === 0 ? (
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="Nenhum registro no histórico"
              description="Adicione graduações, batizados, ocorrências e observações para construir a trajetória do aluno."
              action={
                <Button onClick={() => setEventModal(true)}>
                  <Plus className="h-4 w-4" /> Adicionar primeiro registro
                </Button>
              }
            />
          ) : (
            <ol className="relative ml-5 border-l border-stone-200 py-5 pl-6 pr-5">
              {events.map((ev) => (
                <li key={ev.id} className="relative pb-6 last:pb-0">
                  <span
                    className={cn(
                      'absolute -left-[37px] flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white',
                      EVENT_TONE[ev.type],
                    )}
                  >
                    {EVENT_ICON[ev.type]}
                  </span>
                  <div className="group flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{ev.title}</p>
                        <Badge tone="gray">{EVENT_TYPE_LABEL[ev.type]}</Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-stone-400">{fmtDate(ev.date)}</p>
                      {ev.description && <p className="mt-1.5 max-w-2xl text-sm text-stone-600">{ev.description}</p>}
                    </div>
                    <button
                      onClick={() => deleteEvent(ev)}
                      className="rounded-lg p-1.5 text-stone-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                      title="Excluir registro"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {/* PAGAMENTOS */}
      {tab === 'pagamentos' && (
        <Card className="mt-4 overflow-hidden">
          <CardHeader
            title="Mensalidades e pagamentos"
            subtitle={`${brl(paidTotal)} pagos · ${brl(openTotal)} em aberto`}
            action={
              <Button size="sm" onClick={() => setPayModal({ open: true, payment: null })}>
                <Plus className="h-3.5 w-3.5" /> Nova mensalidade
              </Button>
            }
          />
          {payments.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-5 w-5" />}
              title="Nenhum lançamento financeiro"
              description="Registre a primeira mensalidade deste aluno."
              action={
                <Button onClick={() => setPayModal({ open: true, payment: null })}>
                  <Plus className="h-4 w-4" /> Nova mensalidade
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] uppercase tracking-wide text-stone-500">
                    <th className="px-5 py-2.5 font-semibold">Referência</th>
                    <th className="px-4 py-2.5 font-semibold">Descrição</th>
                    <th className="px-4 py-2.5 font-semibold">Vencimento</th>
                    <th className="px-4 py-2.5 font-semibold">Valor</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Pago em</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => {
                    const st = paymentStatus(p)
                    return (
                      <tr key={p.id} className="border-b border-stone-100 last:border-0 hover:bg-stone-50/60">
                        <td className="px-5 py-3 font-medium text-ink">{p.reference}</td>
                        <td className="px-4 py-3">{p.description}</td>
                        <td className="px-4 py-3">{fmtDate(p.dueDate)}</td>
                        <td className="px-4 py-3 font-medium">{brl(paymentTotal(p))}</td>
                        <td className="px-4 py-3">
                          <Badge tone={paymentStatusTone[st]}>{paymentStatusLabel[st]}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-stone-500">{p.paidAt ? fmtDate(p.paidAt) : '—'}</td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            {st !== 'pago' && st !== 'cancelado' && (
                              <Button variant="ghost" size="icon" title="Marcar como pago" onClick={() => markPaid(p)} className="text-brand-700 hover:bg-brand-50">
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" title="Editar" onClick={() => setPayModal({ open: true, payment: p })}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Excluir" className="hover:bg-red-50 hover:text-red-600" onClick={() => deletePayment(p)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* FREQUÊNCIA */}
      {tab === 'frequencia' && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'Taxa de presença', value: `${stats.taxa}%`, cls: 'text-brand-800' },
              { label: 'Presenças', value: stats.presentes, cls: 'text-brand-700' },
              { label: 'Faltas', value: stats.faltas, cls: 'text-red-600' },
              { label: 'Faltas justificadas', value: stats.justificadas, cls: 'text-amber-600' },
            ].map((k) => (
              <Card key={k.label} className="p-4">
                <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">{k.label}</p>
                <p className={cn('mt-1 text-2xl font-semibold', k.cls)}>{k.value}</p>
              </Card>
            ))}
          </div>
          <Card className="overflow-hidden">
            <CardHeader title="Registros de frequência" subtitle="Chamadas das turmas em que o aluno está matriculado" />
            {attendance.length === 0 ? (
              <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="Sem registros de frequência" description="As chamadas realizadas na página Frequência aparecerão aqui." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] uppercase tracking-wide text-stone-500">
                      <th className="px-5 py-2.5 font-semibold">Data</th>
                      <th className="px-4 py-2.5 font-semibold">Turma</th>
                      <th className="px-4 py-2.5 font-semibold">Situação</th>
                      <th className="px-5 py-2.5 font-semibold">Observação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.slice(0, 60).map((a) => (
                      <tr key={a.id} className="border-b border-stone-100 last:border-0">
                        <td className="px-5 py-2.5 font-medium text-ink">{fmtDate(a.date)}</td>
                        <td className="px-4 py-2.5">{db.classes.find((c) => c.id === a.classId)?.name ?? '—'}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={a.status === 'presente' ? 'green' : a.status === 'justificada' ? 'amber' : 'red'}>
                            {a.status === 'presente' ? 'Presente' : a.status === 'justificada' ? 'Justificada' : 'Falta'}
                          </Badge>
                        </td>
                        <td className="px-5 py-2.5 text-xs text-stone-500">{a.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Modais */}
      <PaymentModal open={payModal.open} payment={payModal.payment} defaultStudentId={student.id} onClose={() => setPayModal({ open: false, payment: null })} />

      <Modal
        open={eventModal}
        onClose={() => setEventModal(false)}
        title="Novo registro no histórico"
        description={`Adicionar uma movimentação para ${student.name.split(' ')[0]}.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEventModal(false)}>
              Cancelar
            </Button>
            <Button onClick={saveEvent}>
              <Save className="h-4 w-4" /> Salvar registro
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tipo de registro" required>
            <Select value={eventForm.type} onChange={(e) => setEventForm({ ...eventForm, type: e.target.value as EventType })}>
              {(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => (
                <option key={t} value={t}>
                  {EVENT_TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data" required>
            <Input type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} />
          </Field>
          <Field label="Título" required className="sm:col-span-2">
            <Input
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
              placeholder="Ex.: Batizado 2026 — troca de corda para Corda Azul"
            />
          </Field>
          <Field label="Descrição" className="sm:col-span-2">
            <Textarea
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              placeholder="Detalhes sobre o registro (opcional)"
            />
          </Field>
        </div>
        <p className="mt-3 text-[11px] text-stone-400">Cadastro criado em {fmtDateTime(student.createdAt)}</p>
      </Modal>
    </div>
  )
}
