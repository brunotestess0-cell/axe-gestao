import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Cake,
  CalendarDays,
  CircleDollarSign,
  Plus,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { Badge, Button, Card, CardHeader, EmptyState, Progress, SectionTitle, StatCard, cn } from '../components/ui'
import { MonthlyBars } from '../components/Charts'
import {
  activeStudents,
  birthdaysInMonth,
  classesToday,
  enrolledCount,
  financeForMonth,
  overduePayments,
  planOf,
  recentEvents,
  teacherOf,
} from '../lib/selectors'
import { brl, fmtDate, isMinor, lastMonths, monthKey, monthLabel, paymentStatus, paymentTotal } from '../lib/format'
import { EVENT_TYPE_LABEL } from '../lib/types'

export default function Dashboard() {
  const { db } = useStore()
  const navigate = useNavigate()
  const ref = monthKey()
  const finance = financeForMonth(db, ref)
  const prevRef = lastMonths(2)[0]
  const prev = financeForMonth(db, prevRef)
  const growth = prev.receita > 0 ? Math.round(((finance.receita - prev.receita) / prev.receita) * 100) : 0

  const active = activeStudents(db)
  const newThisMonth = db.students.filter((s) => s.joinDate.slice(0, 7) === ref).length
  const overdue = overduePayments(db)
  const overdueTotal = overdue.reduce((a, p) => a + paymentTotal(p), 0)
  const todayClasses = classesToday(db)
  const birthdayList = birthdaysInMonth(db, new Date().getMonth() + 1)
  const minorsWithoutGuardian = db.students.filter((s) => s.status !== 'inativo' && isMinor(s.birthDate) && s.guardianIds.length === 0)
  const fullClasses = db.classes.filter((c) => c.capacity > 0 && enrolledCount(db, c.id) >= c.capacity)

  const monthly = lastMonths(6).map((r) => ({
    label: monthLabel(r, true),
    receita: financeForMonth(db, r).receita,
    despesas: financeForMonth(db, r).despesas,
  }))

  const recentPayments = db.payments
    .filter((p) => paymentStatus(p) === 'pago' && p.paidAt)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    .slice(0, 6)

  const events = recentEvents(db, 5)
  const studentName = (id: string) => db.students.find((s) => s.id === id)?.name ?? 'Aluno removido'

  return (
    <div>
      <SectionTitle
        title={`Axé, ${db.academy.responsible?.split(' ')[0] || 'administrador'}!`}
        description="Visão geral da academia — acompanhe alunos, aulas e finanças."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/carteirinha')} className="hidden sm:inline-flex">
              <Wallet className="h-4 w-4" /> Carteirinha
            </Button>
            <Button onClick={() => navigate('/alunos/novo')}>
              <Plus className="h-4 w-4" /> Novo aluno
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Alunos ativos"
          value={active.length}
          hint={`${newThisMonth} novo(s) neste mês · ${db.students.length} no total`}
          icon={<Users className="h-4 w-4" />}
          onClick={() => navigate('/alunos')}
        />
        <StatCard
          label="Recebido no mês"
          value={brl(finance.receita)}
          hint={
            <span className={cn('inline-flex items-center gap-1', growth >= 0 ? 'text-brand-600' : 'text-red-500')}>
              {growth >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {growth >= 0 ? '+' : ''}
              {growth}% vs {monthLabel(prevRef, true)}
            </span>
          }
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="green"
          onClick={() => navigate('/financeiro')}
        />
        <StatCard
          label="Em atraso"
          value={brl(overdueTotal)}
          hint={`${overdue.length} mensalidade(s) vencida(s)`}
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="red"
          onClick={() => navigate('/financeiro')}
        />
        <StatCard
          label="Saldo do mês"
          value={brl(finance.saldo)}
          hint={`Despesas: ${brl(finance.despesas)}`}
          icon={<Wallet className="h-4 w-4" />}
          tone={finance.saldo >= 0 ? 'gold' : 'red'}
          onClick={() => navigate('/financeiro')}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Receita x Despesas"
            subtitle="Últimos 6 meses — valores efetivamente recebidos"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/financeiro')}>
                Ver relatórios <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <div className="p-5">
            <MonthlyBars data={monthly} />
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-stone-100 pt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-stone-400">Faturado no mês</p>
                <p className="mt-0.5 text-sm font-semibold text-ink">{brl(finance.faturado)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-stone-400">Recebido</p>
                <p className="mt-0.5 text-sm font-semibold text-brand-700">{brl(finance.recebido)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-stone-400">Em aberto</p>
                <p className="mt-0.5 text-sm font-semibold text-amber-600">{brl(finance.aberto + finance.atrasado)}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Aulas de hoje"
            subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/turmas')}>
                Turmas
              </Button>
            }
          />
          {todayClasses.length === 0 ? (
            <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Sem aulas hoje" description="Aproveite para organizar a graduação dos alunos." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {todayClasses.map((c) => {
                const count = enrolledCount(db, c.id)
                return (
                  <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-brand-50 py-1.5 text-brand-800">
                      <span className="text-xs font-bold leading-none">{c.startTime}</span>
                      <span className="mt-0.5 text-[9px] leading-none text-brand-600">{c.endTime}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{c.name}</p>
                      <p className="truncate text-[11px] text-stone-500">{teacherOf(db, c.teacherId)?.nickname || teacherOf(db, c.teacherId)?.name || 'Sem professor'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-ink">
                        {count}/{c.capacity}
                      </p>
                      <p className="text-[10px] text-stone-400">alunos</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="border-t border-stone-100 p-3">
            <Button variant="secondary" className="w-full" onClick={() => navigate('/frequencia')}>
              <Clock className="h-4 w-4" /> Registrar chamada
            </Button>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Alertas da gestão" subtitle="Pontos que precisam de atenção" />
          <div className="space-y-3 p-5">
            {overdue.length > 0 && (
              <div className="rounded-xl border border-red-100 bg-red-50/60 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                  <AlertTriangle className="h-4 w-4" /> {overdue.length} mensalidade(s) em atraso
                </div>
                <p className="mt-1 text-[11px] text-red-600/80">
                  Total de {brl(overdueTotal)}. {overdue.slice(0, 3).map((p) => studentName(p.studentId).split(' ')[0]).join(', ')}
                  {overdue.length > 3 ? ' e outros' : ''}.
                </p>
                <button className="mt-2 text-[11px] font-semibold text-red-700 underline-offset-2 hover:underline" onClick={() => navigate('/financeiro')}>
                  Cobrar agora →
                </button>
              </div>
            )}
            {minorsWithoutGuardian.length > 0 && (
              <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                  <ShieldAlert className="h-4 w-4" /> {minorsWithoutGuardian.length} menor(es) sem responsável
                </div>
                <p className="mt-1 text-[11px] text-amber-700/80">Cadastre o responsável legal para regularizar a matrícula.</p>
                <button className="mt-2 text-[11px] font-semibold text-amber-800 underline-offset-2 hover:underline" onClick={() => navigate('/alunos')}>
                  Resolver →
                </button>
              </div>
            )}
            {fullClasses.length > 0 && (
              <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
                  <Users className="h-4 w-4" /> {fullClasses.length} turma(s) lotada(s)
                </div>
                <p className="mt-1 text-[11px] text-sky-700/80">{fullClasses.map((c) => c.name).join(', ')}.</p>
              </div>
            )}
            {overdue.length === 0 && minorsWithoutGuardian.length === 0 && fullClasses.length === 0 && (
              <div className="flex flex-col items-center py-6 text-center">
                <Badge tone="green">Tudo em ordem</Badge>
                <p className="mt-2 text-xs text-stone-500">Nenhum alerta no momento. Axé!</p>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Aniversariantes"
            subtitle={new Date().toLocaleDateString('pt-BR', { month: 'long' })}
            action={<Cake className="h-4 w-4 text-gold-500" />}
          />
          {birthdayList.length === 0 ? (
            <EmptyState icon={<Cake className="h-5 w-5" />} title="Nenhum aniversariante" description="Neste mês não há aniversários registrados." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {birthdayList.slice(0, 5).map((s) => {
                const day = s.birthDate.split('-')[2]
                return (
                  <li key={s.id} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-gold-50 text-gold-800">
                      <span className="text-xs font-bold leading-none">{day}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                      <p className="text-[11px] text-stone-500">{planOf(db, s.planId)?.name ?? 'Sem plano'}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Últimos pagamentos"
            subtitle="Recebimentos recentes"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/financeiro')}>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          {recentPayments.length === 0 ? (
            <EmptyState icon={<CircleDollarSign className="h-5 w-5" />} title="Sem pagamentos" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentPayments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{studentName(p.studentId)}</p>
                    <p className="text-[11px] text-stone-500">
                      {monthLabel(p.reference, true)} · {fmtDate(p.paidAt)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-brand-700">{brl(paymentTotal(p))}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Movimentações recentes"
            subtitle="Histórico de eventos dos alunos"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/alunos')}>
                Ver alunos
              </Button>
            }
          />
          {events.length === 0 ? (
            <EmptyState title="Nenhuma movimentação" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {events.map((e) => {
                const st = db.students.find((s) => s.id === e.studentId)
                return (
                  <li key={e.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-400" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{e.title}</p>
                      <p className="truncate text-[11px] text-stone-500">
                        {st?.name ?? '—'} · {fmtDate(e.date)}
                      </p>
                    </div>
                    <Badge tone="gold">{EVENT_TYPE_LABEL[e.type]}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Ocupação das turmas" subtitle="Vagas preenchidas" />
          <div className="space-y-3.5 p-5">
            {db.classes.filter((c) => c.status === 'ativo').map((c) => {
              const count = enrolledCount(db, c.id)
              const pct = c.capacity ? (count / c.capacity) * 100 : 0
              return (
                <div key={c.id}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="truncate pr-2 text-stone-600">{c.name}</span>
                    <span className="shrink-0 font-medium text-stone-500">
                      {count}/{c.capacity}
                    </span>
                  </div>
                  <Progress value={pct} tone={pct >= 100 ? 'red' : pct >= 80 ? 'amber' : 'green'} />
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
