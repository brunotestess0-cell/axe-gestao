export type ID = string

export type StudentStatus = 'ativo' | 'inativo' | 'trancado' | 'experimental'
export type PaymentStatus = 'pago' | 'pendente' | 'atrasado' | 'cancelado'
export type PaymentMethod = 'pix' | 'dinheiro' | 'cartao' | 'transferencia' | 'boleto' | 'outro'
export type AttendanceStatus = 'presente' | 'falta' | 'justificada'
export type EventType = 'matricula' | 'graduacao' | 'exame' | 'evento' | 'ocorrencia' | 'observacao' | 'financeiro'
export type PersonStatus = 'ativo' | 'inativo'

export interface Academy {
  name: string
  group: string
  cnpj: string
  phone: string
  email: string
  address: string
  city: string
  responsible: string
  logo?: string
  site?: string
  cardValidityMonths: number
  cardFooter: string
}

export interface Plan {
  id: ID
  name: string
  price: number
  description: string
  active: boolean
}

export interface Guardian {
  id: ID
  name: string
  cpf: string
  phone: string
  email: string
  relationship: string
  address: string
  notes: string
  createdAt: string
}

export interface Student {
  id: ID
  matricula: string
  name: string
  birthDate: string
  gender: 'M' | 'F' | 'O' | ''
  cpf: string
  rg: string
  phone: string
  email: string
  address: string
  city: string
  photo: string
  planId: string
  status: StudentStatus
  joinDate: string
  belt: string
  guardianIds: ID[]
  classIds: ID[]
  emergencyContact: string
  emergencyPhone: string
  healthNotes: string
  notes: string
  createdAt: string
}

export interface Teacher {
  id: ID
  name: string
  phone: string
  email: string
  belt: string
  nickname: string
  bio: string
  status: PersonStatus
  createdAt: string
}

export interface Turma {
  id: ID
  name: string
  teacherId: ID
  weekdays: number[]
  startTime: string
  endTime: string
  level: string
  capacity: number
  room: string
  status: PersonStatus
  notes: string
}

export interface Payment {
  id: ID
  studentId: ID
  reference: string
  description: string
  amount: number
  discount: number
  dueDate: string
  paidAt: string
  method: PaymentMethod | ''
  status: PaymentStatus
  notes: string
  createdAt: string
}

export interface Expense {
  id: ID
  description: string
  category: string
  amount: number
  date: string
  notes: string
}

export interface Attendance {
  id: ID
  classId: ID
  studentId: ID
  date: string
  status: AttendanceStatus
  notes: string
}

export interface StudentEvent {
  id: ID
  studentId: ID
  date: string
  type: EventType
  title: string
  description: string
}

export interface DB {
  academy: Academy
  plans: Plan[]
  guardians: Guardian[]
  students: Student[]
  teachers: Teacher[]
  classes: Turma[]
  payments: Payment[]
  expenses: Expense[]
  attendance: Attendance[]
  events: StudentEvent[]
  updatedAt: string
}

export type CollectionKey =
  | 'plans'
  | 'guardians'
  | 'students'
  | 'teachers'
  | 'classes'
  | 'payments'
  | 'expenses'
  | 'attendance'
  | 'events'

export const BELTS = [
  'Iniciante',
  'Corda Crua',
  'Corda Verde',
  'Corda Verde e Amarela',
  'Corda Amarela',
  'Corda Azul',
  'Corda Azul e Amarela',
  'Corda Azul e Verde',
  'Corda Roxa',
  'Corda Marrom',
  'Corda Vermelha',
  'Corda Branca',
  'Mestre',
] as const

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: 'PIX',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  transferencia: 'Transferência',
  boleto: 'Boleto',
  outro: 'Outro',
}

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  matricula: 'Matrícula',
  graduacao: 'Graduação',
  exame: 'Exame / Batizado',
  evento: 'Evento',
  ocorrencia: 'Ocorrência',
  observacao: 'Observação',
  financeiro: 'Financeiro',
}
