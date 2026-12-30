import type { DB, Payment, Student, Turma } from './types'
import { WEEKDAYS_SHORT } from './types'
import { monthKey, paymentStatus, paymentTotal, todayISO } from './format'

export const activeStudents = (db: DB) => db.students.filter((s) => s.status === 'ativo' || s.status === 'experimental')

export const planOf = (db: DB, planId: string) => db.plans.find((p) => p.id === planId)

export const teacherOf = (db: DB, id: string) => db.teachers.find((t) => t.id === id)

export const guardianNames = (db: DB, student: Student) =>
  student.guardianIds
    .map((id) => db.guardians.find((g) => g.id === id)?.name)
    .filter(Boolean)
    .join(', ')

/** Total efetivamente recebido (por data de pagamento) em um mês YYYY-MM */
export const receivedInMonth = (db: DB, ref: string) =>
  db.payments
    .filter((p) => p.paidAt && p.paidAt.slice(0, 7) === ref && paymentStatus(p) === 'pago')
    .reduce((acc, p) => acc + paymentTotal(p), 0)

/** Total de despesas em um mês YYYY-MM */
export const expensesInMonth = (db: DB, ref: string) =>
  db.expenses.filter((e) => e.date.slice(0, 7) === ref).reduce((acc, e) => acc + Number(e.amount || 0), 0)

export interface MonthFinance {
  ref: string
  receita: number
  despesas: number
  saldo: number
  faturado: number
  recebido: number
  aberto: number
  atrasado: number
  clientes: number
}

export const financeForMonth = (db: DB, ref: string): MonthFinance => {
  const bills = db.payments.filter((p) => p.reference === ref && p.status !== 'cancelado')
  let faturado = 0
  let recebido = 0
  let aberto = 0
  let atrasado = 0
  for (const p of bills) {
    const st = paymentStatus(p)
    const total = paymentTotal(p)
    faturado += total
    if (st === 'pago') recebido += total
    else if (st === 'atrasado') atrasado += total
    else if (st === 'pendente') aberto += total
  }
  const receita = receivedInMonth(db, ref)
  const despesas = expensesInMonth(db, ref)
  return {
    ref,
    receita,
    despesas,
    saldo: receita - despesas,
    faturado,
    recebido,
    aberto,
    atrasado,
    clientes: db.students.filter((s) => s.status !== 'inativo').length,
  }
}

/** Mensalidades em atraso (vencidas e não pagas) */
export const overduePayments = (db: DB): Payment[] =>
  db.payments
    .filter((p) => paymentStatus(p) === 'atrasado')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

export const studentPayments = (db: DB, studentId: string) =>
  db.payments.filter((p) => p.studentId === studentId).sort((a, b) => b.reference.localeCompare(a.reference))

/** Meses (1–12) do ano com mensalidade paga pelo aluno — para o controle na carteirinha. */
export const paidMonthsForStudent = (db: DB, studentId: string, year = new Date().getFullYear()): number[] => {
  const months = new Set<number>()
  for (const p of db.payments) {
    if (p.studentId !== studentId || paymentStatus(p) !== 'pago') continue
    if (!p.reference?.startsWith(String(year))) continue
    const m = Number(p.reference.slice(5, 7))
    if (m >= 1 && m <= 12) months.add(m)
  }
  return [...months].sort((a, b) => a - b)
}

export const attendanceOfStudent = (db: DB, studentId: string) =>
  db.attendance.filter((a) => a.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date))

export const attendanceStats = (records: { status: string }[]) => {
  const total = records.length
  const presentes = records.filter((r) => r.status === 'presente').length
  const faltas = records.filter((r) => r.status === 'falta').length
  const justificadas = records.filter((r) => r.status === 'justificada').length
  return { total, presentes, faltas, justificadas, taxa: total ? Math.round((presentes / total) * 100) : 0 }
}

export const scheduleLabel = (turma: Turma) =>
  `${turma.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(', ')} · ${turma.startTime} às ${turma.endTime}`

export const classesToday = (db: DB, date = new Date()) => {
  const wd = date.getDay()
  return db.classes
    .filter((c) => c.status === 'ativo' && c.weekdays.includes(wd))
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
}

export const enrolledCount = (db: DB, classId: string) =>
  db.students.filter((s) => s.classIds.includes(classId) && s.status !== 'inativo').length

export const birthdaysInMonth = (db: DB, month: number) =>
  db.students
    .filter((s) => s.status !== 'inativo' && Number(s.birthDate.split('-')[1]) === month)
    .sort((a, b) => Number(a.birthDate.split('-')[2]) - Number(b.birthDate.split('-')[2]))

export const recentEvents = (db: DB, limit = 6) =>
  [...db.events].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit)

export const nextDueDateFor = (student: Student) => {
  const ref = monthKey()
  const day = Math.min(10, Number(student.joinDate.split('-')[2]) || 10)
  return `${ref}-${String(day).padStart(2, '0')}`
}

export const currentMonthRef = () => monthKey()

export const isPast = (iso: string) => iso < todayISO()
