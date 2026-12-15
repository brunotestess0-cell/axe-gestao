import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeDollarSign,
  CalendarRange,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react'
import { useStore } from '../lib/store'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Modal,
  SearchInput,
  SectionTitle,
  Select,
  StatCard,
  TableWrap,
  Tabs,
  Td,
  Textarea,
  Th,
  cn,
  paymentStatusLabel,
  paymentStatusTone,
  useToast,
} from '../components/ui'
import { HBar, MonthlyBars } from '../components/Charts'
import { PaymentModal } from '../components/PaymentModal'
import {
  PAYMENT_METHOD_LABEL,
  type Expense,
  type Payment,
  type PaymentMethod,
} from '../lib/types'
import {
  brl,
  downloadFile,
  fmtDate,
  lastMonths,
  monthKey,
  monthLabel,
  paymentStatus,
  paymentTotal,
  toCSV,
  todayISO,
  uid,
} from '../lib/format'
import { financeForMonth, overduePayments, planOf } from '../lib/selectors'

type Tab = 'mensalidades' | 'despesas' | 'relatorios'

const emptyExpense = (): Expense => ({
  id: uid('exp'),
  description: '',
  category: 'Estrutura',
  amount: 0,
  date: todayISO(),
  notes: '',
})

export default function Finance() {
  const { db, saveItem, removeItem } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('mensalidades')
  const [ref, setRef] = useState(monthKey())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [payModal, setPayModal] = useState<{ open: boolean; payment: Payment | null }>({ open: false, payment: null })
  const [expenseModal, setExpenseModal] = useState(false)
  const [expenseForm, setExpenseForm] = useState<Expense>(emptyExpense)
  const [editingExpense, setEditingExpense] = useState(false)

  const finance = financeForMonth(db, ref)
  const overdue = overduePayments(db)
  const overdueTotal = overdue.reduce((a, p) => a + paymentTotal(p), 0)

  const monthPayments = useMemo(
    () =>
      db.payments
        .filter((p) => p.reference === ref)
        .filter((p) => {
          const st = paymentStatus(p)
          if (statusFilter !== 'todos' && st !== statusFilter) return false
          const student = db.students.find((s) => s.id === p.studentId)
          const hay = `${student?.name ?? ''} ${student?.matricula ?? ''} ${p.description}`.toLowerCase()
          return hay.includes(search.toLowerCase())
        })
        .sort((a, b) => {
          const sa = db.students.find((s) => s.id === a.studentId)?.name ?? ''
          const sb = db.students.find((s) => s.id === b.studentId)?.name ?? ''
          return sa.localeCompare(sb, 'pt-BR')
        }),
    [db.payments, db.students, ref, statusFilter, search],
  )

  const monthExpenses = db.expenses
    .filter((e) => e.date.slice(0, 7) === ref)
    .sort((a, b) => b.date.localeCompare(a.date))
  const expensesTotal = monthExpenses.reduce((a, e) => a + Number(e.amount || 0), 0)

  const studentOf = (id: string) => db.students.find((s) => s.id === id)
  const studentName = (id: string) => studentOf(id)?.name ?? 'Aluno removido'

  const markPaid = (p: Payment) => {
    const paidAt = todayISO()
    saveItem('payments', { ...p, status: 'pago', paidAt, method: p.method || 'pix' })
    saveItem('events', {
      id: uid('ev'),
      studentId: p.studentId,
      date: paidAt,
      type: 'financeiro',
      title: `Pagamento recebido — ${brl(paymentTotal(p))}`,
      description: `${p.description} (ref. ${p.reference}).`,
    })
    toast('Pagamento registrado como recebido.')
  }

  const deletePayment = (p: Payment) => {
    if (!window.confirm(`Excluir a mensalidade de ${studentName(p.studentId)} (ref. ${p.reference})?`)) return
    removeItem('payments', p.id)
    toast('Mensalidade excluída.', 'info')
  }

  const generateMonth = () => {
    const eligible = db.students.filter((s) => (s.status === 'ativo' || s.status === 'experimental') && s.planId)
    let created = 0
    eligible.forEach((s) => {
      const plan = planOf(db, s.planId)
      if (!plan) return
      const exists = db.payments.some((p) => p.studentId === s.id && p.reference === ref && p.status !== 'cancelado')
      if (exists) return
      const day = Math.min(28, Number(s.joinDate.split('-')[2]) || 10)
      saveItem('payments', {
        id: uid('pay'),
        studentId: s.id,
        reference: ref,
        description: `Mensalidade ${plan.name}`,
        amount: plan.price,
        discount: 0,
        dueDate: `${ref}-${String(day).padStart(2, '0')}`,
        paidAt: '',
        method: '',
        status: 'pendente',
        notes: 'Gerada em lote pelo módulo financeiro.',
        createdAt: todayISO(),
      })
      created++
    })
    if (created === 0) toast('Todas as mensalidades deste mês já foram geradas.', 'info')
    else toast(`${created} mensalidade(s) gerada(s) para ${monthLabel(ref)}.`)
  }

  const openNewExpense = () => {
    setExpenseForm({ ...emptyExpense(), date: `${ref}-05` })
    setEditingExpense(false)
    setExpenseModal(true)
  }
  const openEditExpense = (e: Expense) => {
    setExpenseForm(e)
    setEditingExpense(true)
    setExpenseModal(true)
  }
  const saveExpense = () => {
    if (expenseForm.description.trim().length < 2) return toast('Informe a descrição da despesa.', 'error')
    if (!expenseForm.amount || Number(expenseForm.amount) <= 0) return toast('Informe um valor maior que zero.', 'error')
    saveItem('expenses', { ...expenseForm, amount: Number(expenseForm.amount), description: expenseForm.description.trim() })
    setExpenseModal(false)
    toast(editingExpense ? 'Despesa atualizada.' : 'Despesa lançada com sucesso.')
  }
  const deleteExpense = (e: Expense) => {
    if (!window.confirm(`Excluir a despesa "${e.description}"?`)) return
    removeItem('expenses', e.id)
    toast('Despesa excluída.', 'info')
  }

  const methods = Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]
  const paidMonth = db.payments.filter((p) => p.paidAt?.slice(0, 7) === ref && paymentStatus(p) === 'pago')
  const methodTotals = methods
    .map((m) => ({ method: m, total: paidMonth.filter((p) => p.method === m).reduce((a, p) => a + paymentTotal(p), 0) }))
    .filter((m) => m.total > 0)
    .sort((a, b) => b.total - a.total)
  const methodMax = Math.max(1, ...methodTotals.map((m) => m.total))

  const monthly = lastMonths(12).map((r) => ({ label: monthLabel(r, true), ...financeForMonth(db, r) }))
  const chartData = monthly.map((m) => ({ label: m.label, receita: m.receita, despesas: m.despesas }))

  const debtors = useMemo(() => {
    const map = new Map<string, { total: number; count: number; oldest: string }>()
    overdue.forEach((p) => {
      const cur = map.get(p.studentId) ?? { total: 0, count: 0, oldest: p.dueDate }
      cur.total += paymentTotal(p)
      cur.count += 1
      if (p.dueDate < cur.oldest) cur.oldest = p.dueDate
      map.set(p.studentId, cur)
    })
    return Array.from(map.entries())
      .map(([studentId, data]) => ({ studentId, ...data }))
      .sort((a, b) => b.total - a.total)
  }, [overdue])

  /* ------------------------------ Exportações ----------------------------- */
  const exportPayments = () => {
    const rows = monthPayments.map((p) => {
      const s = studentOf(p.studentId)
      return [
        s?.name ?? '',
        s?.matricula ?? '',
        p.reference,
        p.description,
        fmtDate(p.dueDate),
        p.amount.toFixed(2).replace('.', ','),
        p.discount.toFixed(2).replace('.', ','),
        paymentTotal(p).toFixed(2).replace('.', ','),
        paymentStatusLabel[paymentStatus(p)],
        p.paidAt ? fmtDate(p.paidAt) : '',
        p.method ? PAYMENT_METHOD_LABEL[p.method as PaymentMethod] : '',
      ]
    })
    downloadFile(
      `mensalidades-${ref}.csv`,
      '\uFEFF' +
        toCSV(
          ['Aluno', 'Matrícula', 'Referência', 'Descrição', 'Vencimento', 'Valor', 'Desconto', 'Total', 'Status', 'Pago em', 'Forma'],
          rows,
        ),
      'text/csv;charset=utf-8',
    )
    toast('Relatório de mensalidades exportado em CSV.')
  }

  const exportExpenses = () => {
    downloadFile(
      `despesas-${ref}.csv`,
      '\uFEFF' +
        toCSV(
          ['Descrição', 'Categoria', 'Data', 'Valor', 'Observações'],
          monthExpenses.map((e) => [e.description, e.category, fmtDate(e.date), Number(e.amount).toFixed(2).replace('.', ','), e.notes]),
        ),
      'text/csv;charset=utf-8',
    )
    toast('Relatório de despesas exportado em CSV.')
  }

  const exportOverdue = () => {
    downloadFile(
      `inadimplentes-${todayISO()}.csv`,
      '\uFEFF' +
        toCSV(
          ['Aluno', 'Matrícula', 'Telefone', 'Mensalidades em atraso', 'Total devido', 'Vencimento mais antigo'],
          debtors.map((d) => {
            const s = studentOf(d.studentId)
            return [s?.name ?? '', s?.matricula ?? '', s?.phone ?? '', d.count, d.total.toFixed(2).replace('.', ','), fmtDate(d.oldest)]
          }),
        ),
      'text/csv;charset=utf-8',
    )
    toast('Lista de inadimplentes exportada em CSV.')
  }

  const exportFull = () => {
    const rows = db.payments.map((p) => {
      const s = studentOf(p.studentId)
      return [
        s?.name ?? '',
        s?.matricula ?? '',
        p.reference,
        p.description,
        fmtDate(p.dueDate),
        paymentTotal(p).toFixed(2).replace('.', ','),
        paymentStatusLabel[paymentStatus(p)],
        p.paidAt ? fmtDate(p.paidAt) : '',
        p.method ? PAYMENT_METHOD_LABEL[p.method as PaymentMethod] : '',
      ]
    })
    downloadFile(
      `financeiro-completo-${todayISO()}.csv`,
      '\uFEFF' +
        toCSV(['Aluno', 'Matrícula', 'Referência', 'Descrição', 'Vencimento', 'Total', 'Status', 'Pago em', 'Forma'], rows),
      'text/csv;charset=utf-8',
    )
    toast('Base financeira completa exportada.')
  }

  return (
    <div>
      <SectionTitle
        title="Financeiro"
        description="Mensalidades, despesas e relatórios da academia."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={generateMonth}>
              <Zap className="h-4 w-4" /> Gerar mensalidades
            </Button>
            <Button onClick={() => setPayModal({ open: true, payment: null })}>
              <Plus className="h-4 w-4" /> Nova mensalidade
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-1.5 shadow-sm">
          <CalendarRange className="h-4 w-4 text-stone-400" />
          <input
            type="month"
            value={ref}
            onChange={(e) => setRef(e.target.value || monthKey())}
            className="bg-transparent text-sm font-medium text-ink focus:outline-none"
          />
        </div>
        <span className="text-xs capitalize text-stone-500">{monthLabel(ref)}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Faturado" value={brl(finance.faturado)} hint="cobranças do mês" icon={<Receipt className="h-4 w-4" />} />
        <StatCard label="Recebido" value={brl(finance.receita)} hint={`${Math.round((finance.receita / Math.max(1, finance.faturado)) * 100)}% do faturado`} icon={<ArrowUpRight className="h-4 w-4" />} tone="green" />
        <StatCard label="Em aberto" value={brl(finance.aberto)} hint="a vencer" icon={<Wallet className="h-4 w-4" />} tone="gold" />
        <StatCard label="Atrasado" value={brl(overdueTotal)} hint={`${overdue.length} cobrança(s)`} icon={<ArrowDownRight className="h-4 w-4" />} tone="red" />
        <StatCard label="Despesas" value={brl(finance.despesas)} hint="no mês" icon={<BadgeDollarSign className="h-4 w-4" />} tone="purple" />
        <StatCard label="Saldo" value={brl(finance.saldo)} hint={finance.saldo >= 0 ? 'resultado positivo' : 'resultado negativo'} icon={<TrendingUp className="h-4 w-4" />} tone={finance.saldo >= 0 ? 'green' : 'red'} />
      </div>

      <div className="mt-4">
        <Tabs
          tabs={[
            { id: 'mensalidades', label: 'Mensalidades', count: db.payments.filter((p) => p.reference === ref).length },
            { id: 'despesas', label: 'Despesas', count: monthExpenses.length },
            { id: 'relatorios', label: 'Relatórios' },
          ]}
          value={tab}
          onChange={setTab}
          className="w-full sm:w-auto"
        />
      </div>

      {tab === 'mensalidades' && (
        <Card className="mt-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-4">
            <SearchInput value={search} onChange={setSearch} placeholder="Buscar aluno ou descrição..." className="w-full sm:w-72" />
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-auto">
              <option value="todos">Todos os status</option>
              <option value="pago">Pago</option>
              <option value="pendente">Pendente</option>
              <option value="atrasado">Atrasado</option>
              <option value="cancelado">Cancelado</option>
            </Select>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={exportPayments}>
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            </div>
          </div>
          {monthPayments.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-5 w-5" />}
              title="Nenhuma mensalidade no mês"
              description="Gere as mensalidades dos alunos ativos ou registre um lançamento manual."
              action={
                <div className="flex gap-2">
                  <Button variant="outline" onClick={generateMonth}>
                    <Zap className="h-4 w-4" /> Gerar do mês
                  </Button>
                  <Button onClick={() => setPayModal({ open: true, payment: null })}>
                    <Plus className="h-4 w-4" /> Nova
                  </Button>
                </div>
              }
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Aluno</Th>
                  <Th>Descrição</Th>
                  <Th>Vencimento</Th>
                  <Th>Valor</Th>
                  <Th>Status</Th>
                  <Th>Pagamento</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </thead>
              <tbody>
                {monthPayments.map((p) => {
                  const st = paymentStatus(p)
                  const s = studentOf(p.studentId)
                  return (
                    <tr key={p.id} className="transition hover:bg-stone-50/70">
                      <Td>
                        <button className="text-left" onClick={() => s && navigate(`/alunos/${s.id}`)}>
                          <p className="font-medium text-ink hover:text-brand-700">{s?.name ?? 'Aluno removido'}</p>
                          <p className="text-[11px] text-stone-400">{s?.matricula}</p>
                        </button>
                      </Td>
                      <Td className="text-xs">{p.description}</Td>
                      <Td className="text-xs">{fmtDate(p.dueDate)}</Td>
                      <Td>
                        <p className="font-medium">{brl(paymentTotal(p))}</p>
                        {p.discount > 0 && <p className="text-[10px] text-stone-400">desconto {brl(p.discount)}</p>}
                      </Td>
                      <Td>
                        <Badge tone={paymentStatusTone[st]}>{paymentStatusLabel[st]}</Badge>
                      </Td>
                      <Td className="text-xs">
                        {p.paidAt ? (
                          <>
                            <p>{fmtDate(p.paidAt)}</p>
                            <p className="text-[10px] text-stone-400">{p.method ? PAYMENT_METHOD_LABEL[p.method as PaymentMethod] : ''}</p>
                          </>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          {st !== 'pago' && st !== 'cancelado' && (
                            <Button variant="ghost" size="icon" title="Marcar como pago" className="text-brand-700 hover:bg-brand-50" onClick={() => markPaid(p)}>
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
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </TableWrap>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/60 px-4 py-2.5 text-xs text-stone-500">
            <span>
              {monthPayments.length} lançamento(s) · Recebido: <strong className="text-brand-700">{brl(monthPayments.filter((p) => paymentStatus(p) === 'pago').reduce((a, p) => a + paymentTotal(p), 0))}</strong>
            </span>
            <span>
              Em aberto: <strong className="text-amber-700">{brl(monthPayments.filter((p) => ['pendente', 'atrasado'].includes(paymentStatus(p))).reduce((a, p) => a + paymentTotal(p), 0))}</strong>
            </span>
          </div>
        </Card>
      )}

      {tab === 'despesas' && (
        <Card className="mt-4 overflow-hidden">
          <CardHeader
            title="Despesas do mês"
            subtitle={`Total: ${brl(expensesTotal)}`}
            action={
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={exportExpenses}>
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <Button size="sm" onClick={openNewExpense}>
                  <Plus className="h-3.5 w-3.5" /> Nova despesa
                </Button>
              </div>
            }
          />
          {monthExpenses.length === 0 ? (
            <EmptyState
              icon={<BadgeDollarSign className="h-5 w-5" />}
              title="Nenhuma despesa lançada"
              description="Registre aluguel, energia, materiais e outros custos."
              action={
                <Button onClick={openNewExpense}>
                  <Plus className="h-4 w-4" /> Lançar despesa
                </Button>
              }
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Descrição</Th>
                  <Th>Categoria</Th>
                  <Th>Data</Th>
                  <Th>Valor</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </thead>
              <tbody>
                {monthExpenses.map((e) => (
                  <tr key={e.id} className="transition hover:bg-stone-50/70">
                    <Td>
                      <p className="font-medium text-ink">{e.description}</p>
                      {e.notes && <p className="text-[11px] text-stone-400">{e.notes}</p>}
                    </Td>
                    <Td>
                      <Badge tone="purple">{e.category}</Badge>
                    </Td>
                    <Td className="text-xs">{fmtDate(e.date)}</Td>
                    <Td className="font-medium text-red-600">- {brl(Number(e.amount))}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Editar" onClick={() => openEditExpense(e)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir" className="hover:bg-red-50 hover:text-red-600" onClick={() => deleteExpense(e)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      )}

      {tab === 'relatorios' && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Evolução financeira"
                subtitle="Receitas recebidas e despesas dos últimos 12 meses"
                action={
                  <Button variant="outline" size="sm" onClick={exportFull}>
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar base
                  </Button>
                }
              />
              <div className="p-5">
                <MonthlyBars data={chartData} height={240} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Formas de pagamento" subtitle={`Recebimentos de ${monthLabel(ref, true)}`} />
              <div className="space-y-3.5 p-5">
                {methodTotals.length === 0 && <p className="py-6 text-center text-xs text-stone-500">Nenhum pagamento registrado no mês.</p>}
                {methodTotals.map((m) => (
                  <HBar key={m.method} label={PAYMENT_METHOD_LABEL[m.method]} value={m.total} max={methodMax} formatted={brl(m.total)} />
                ))}
                <div className="border-t border-stone-100 pt-3 text-xs text-stone-500">
                  Total recebido: <strong className="text-ink">{brl(methodTotals.reduce((a, m) => a + m.total, 0))}</strong>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader
                title="Inadimplência"
                subtitle={`${debtors.length} aluno(s) · ${brl(overdueTotal)} em atraso`}
                action={
                  <Button variant="outline" size="sm" onClick={exportOverdue}>
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                }
              />
              {debtors.length === 0 ? (
                <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Nenhuma pendência" description="Todas as mensalidades estão em dia. Axé!" />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {debtors.map((d) => {
                    const s = studentOf(d.studentId)
                    return (
                      <li key={d.studentId} className="flex items-center gap-3 px-5 py-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                          <ArrowDownRight className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <button className="truncate text-sm font-medium text-ink hover:text-brand-700" onClick={() => s && navigate(`/alunos/${s.id}`)}>
                            {s?.name ?? 'Aluno removido'}
                          </button>
                          <p className="text-[11px] text-stone-500">
                            {d.count} mensalidade(s) · desde {fmtDate(d.oldest)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-red-600">{brl(d.total)}</p>
                          {s?.phone && <p className="text-[10px] text-stone-400">{s.phone}</p>}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Resumo dos últimos 12 meses" subtitle="Receita, despesa e resultado por mês" />
              <div className="max-h-[360px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-stone-50/95 backdrop-blur">
                    <tr>
                      <Th>Mês</Th>
                      <Th className="text-right">Receita</Th>
                      <Th className="text-right">Despesas</Th>
                      <Th className="text-right">Saldo</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...monthly].reverse().map((m) => (
                      <tr key={m.ref} className="border-b border-stone-100 last:border-0">
                        <Td className="capitalize">{monthLabel(m.ref, true)}</Td>
                        <Td className="text-right text-brand-700">{brl(m.receita)}</Td>
                        <Td className="text-right text-stone-600">{brl(m.despesas)}</Td>
                        <Td className={cn('text-right font-semibold', m.saldo >= 0 ? 'text-brand-800' : 'text-red-600')}>{brl(m.saldo)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title="Exportações" subtitle="Baixe os relatórios em CSV (compatível com Excel)" />
            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <Button variant="outline" className="justify-start" onClick={exportPayments}>
                <Download className="h-4 w-4" /> Mensalidades do mês
              </Button>
              <Button variant="outline" className="justify-start" onClick={exportExpenses}>
                <Download className="h-4 w-4" /> Despesas do mês
              </Button>
              <Button variant="outline" className="justify-start" onClick={exportOverdue}>
                <Download className="h-4 w-4" /> Inadimplentes
              </Button>
              <Button variant="outline" className="justify-start" onClick={exportFull}>
                <Download className="h-4 w-4" /> Base completa
              </Button>
            </div>
          </Card>
        </div>
      )}

      <PaymentModal open={payModal.open} payment={payModal.payment} onClose={() => setPayModal({ open: false, payment: null })} />

      <Modal
        open={expenseModal}
        onClose={() => setExpenseModal(false)}
        title={editingExpense ? 'Editar despesa' : 'Nova despesa'}
        description="Lance os custos operacionais da academia."
        footer={
          <>
            <Button variant="outline" onClick={() => setExpenseModal(false)}>
              Cancelar
            </Button>
            <Button onClick={saveExpense}>{editingExpense ? 'Salvar alterações' : 'Lançar despesa'}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Descrição" required className="sm:col-span-2">
            <Input value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} placeholder="Ex.: Aluguel do salão" />
          </Field>
          <Field label="Categoria">
            <Select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
              {['Estrutura', 'Equipe', 'Materiais', 'Eventos', 'Marketing', 'Manutenção', 'Outros'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data" required>
            <Input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} />
          </Field>
          <Field label="Valor (R$)" required>
            <Input type="number" min="0" step="0.01" value={expenseForm.amount || ''} onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })} placeholder="0,00" />
          </Field>
          <Field label="Observações" className="sm:col-span-2">
            <Textarea value={expenseForm.notes} onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })} placeholder="Detalhes do gasto (opcional)" className="min-h-[60px]" />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
