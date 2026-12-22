import type {
  AppUser,
  Attendance,
  Contribution,
  ContributionCampaign,
  DB,
  Expense,
  Guardian,
  Payment,
  Plan,
  Student,
  StudentEvent,
  Teacher,
  Turma,
} from './types'
import { addDays, addMonths, monthKey, todayISO } from './format'

/** Gerador pseudo-aleatório determinístico para a demo ficar estável. */
const rng = (() => {
  let seed = 20260101
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
})()

const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)]

const dateYearsAgo = (years: number, monthOffset = 0) => {
  const d = new Date()
  d.setFullYear(d.getFullYear() - years)
  d.setMonth(d.getMonth() + monthOffset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const dateThisYear = (month: number, day: number) =>
  `${new Date().getFullYear()}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

export function buildSeed(): DB {
  const academy = {
    name: 'Academia Raízes do Axé',
    group: 'Grupo de Capoeira Angola Raízes do Axé',
    cnpj: '12.345.678/0001-90',
    phone: '(11) 98888-7766',
    email: 'contato@raizesdoaxe.com.br',
    address: 'Rua da Ginga, 123 — Bairro Liberdade',
    city: 'São Paulo — SP',
    responsible: 'Mestre Ginga',
    logo: '',
    site: 'https://raizesdoaxe.com.br',
    cardValidityMonths: 12,
    cardFooter: 'Válida em todo o território nacional mediante apresentação de documento oficial.',
  }

  const plans: Plan[] = [
    { id: 'pl1', name: 'Mensal Adulto', price: 180, description: '2 aulas por semana (adulto)', active: true },
    { id: 'pl2', name: 'Mensal Infantil', price: 140, description: '2 aulas por semana (até 14 anos)', active: true },
    { id: 'pl3', name: 'Plano Família', price: 300, description: 'Até 3 alunos da mesma família', active: true },
    { id: 'pl4', name: 'Plano Avulso', price: 60, description: 'Aula experimental / avulsa', active: true },
  ]

  const teachers: Teacher[] = [
    {
      id: 't1',
      name: 'Carlos Eduardo da Silva',
      nickname: 'Mestre Ginga',
      phone: '(11) 98888-7766',
      email: 'mestre@raizesdoaxe.com.br',
      belt: 'Mestre',
      bio: 'Mestre formado há 25 anos, fundador do grupo. Especialista em Capoeira Angola e musicalidade.',
      status: 'ativo',
      createdAt: '2015-02-10',
    },
    {
      id: 't2',
      name: 'Fernanda Oliveira Santos',
      nickname: 'Contramestra Iara',
      phone: '(11) 97777-1122',
      email: 'iara@raizesdoaxe.com.br',
      belt: 'Corda Roxa',
      bio: 'Contramestra, responsável pelas turmas infantis e pelo projeto social do grupo.',
      status: 'ativo',
      createdAt: '2018-03-01',
    },
    {
      id: 't3',
      name: 'Rafael Souza Lima',
      nickname: 'Professor Corisco',
      phone: '(11) 96666-3344',
      email: 'corisco@raizesdoaxe.com.br',
      belt: 'Corda Marrom',
      bio: 'Professor das turmas iniciantes, focado em fundamentos, ginga e floreios.',
      status: 'ativo',
      createdAt: '2020-08-15',
    },
  ]

  const classes: Turma[] = [
    {
      id: 'c1',
      name: 'Capoeira Infantil',
      teacherId: 't2',
      weekdays: [1, 3],
      startTime: '17:00',
      endTime: '18:00',
      level: 'Infantil (6 a 12 anos)',
      capacity: 20,
      room: 'Sala 1',
      status: 'ativo',
      notes: 'Turma com foco em coordenação, musicalidade e disciplina.',
    },
    {
      id: 'c2',
      name: 'Capoeira Adulto — Iniciante',
      teacherId: 't3',
      weekdays: [2, 4],
      startTime: '19:00',
      endTime: '20:30',
      level: 'Iniciante',
      capacity: 25,
      room: 'Salão principal',
      status: 'ativo',
      notes: 'Fundamentos, ginga, esquivas e primeiras sequências.',
    },
    {
      id: 'c3',
      name: 'Capoeira Adulto — Avançado',
      teacherId: 't1',
      weekdays: [1, 3],
      startTime: '20:00',
      endTime: '21:30',
      level: 'Avançado',
      capacity: 18,
      room: 'Salão principal',
      status: 'ativo',
      notes: 'Jogo, floreios, instrumentos e preparação para batizado.',
    },
    {
      id: 'c4',
      name: 'Samba de Roda e Maculelê',
      teacherId: 't1',
      weekdays: [5],
      startTime: '19:00',
      endTime: '20:30',
      level: 'Todos os níveis',
      capacity: 30,
      room: 'Salão principal',
      status: 'ativo',
      notes: 'Turma cultural aberta a toda a comunidade.',
    },
    {
      id: 'c5',
      name: 'Capoeira Kids — Manhã',
      teacherId: 't2',
      weekdays: [6],
      startTime: '09:00',
      endTime: '10:00',
      level: 'Infantil (4 a 8 anos)',
      capacity: 15,
      room: 'Sala 2',
      status: 'ativo',
      notes: 'Iniciação lúdica para os pequenos.',
    },
  ]

  const guardians: Guardian[] = [
    {
      id: 'g1',
      name: 'Patrícia Almeida Rocha',
      cpf: '321.654.987-00',
      phone: '(11) 95555-1010',
      email: 'patricia.rocha@email.com',
      relationship: 'Mãe',
      address: 'Rua das Flores, 45 — Vila Mariana, São Paulo — SP',
      notes: 'Responsável financeira.',
      createdAt: '2023-01-10',
    },
    {
      id: 'g2',
      name: 'Marcos Vinícius Rocha',
      cpf: '456.789.123-00',
      phone: '(11) 94444-2020',
      email: 'marcos.rocha@email.com',
      relationship: 'Pai',
      address: 'Rua das Flores, 45 — Vila Mariana, São Paulo — SP',
      notes: '',
      createdAt: '2023-01-10',
    },
    {
      id: 'g3',
      name: 'Luciana Ferreira Gomes',
      cpf: '789.123.456-00',
      phone: '(11) 93333-3030',
      email: 'luciana.gomes@email.com',
      relationship: 'Mãe',
      address: 'Av. Paulista, 900 — Bela Vista, São Paulo — SP',
      notes: 'Autorizada a buscar o aluno na academia.',
      createdAt: '2024-02-05',
    },
    {
      id: 'g4',
      name: 'Anderson Pereira Gomes',
      cpf: '159.357.486-00',
      phone: '(11) 92222-4040',
      email: 'anderson.gomes@email.com',
      relationship: 'Pai',
      address: 'Av. Paulista, 900 — Bela Vista, São Paulo — SP',
      notes: '',
      createdAt: '2024-02-05',
    },
  ]

  type SeedStudent = {
    name: string
    birth: string
    planId: string
    status: Student['status']
    join: string
    belt: string
    classIds: string[]
    guardianIds?: string[]
    phone?: string
    email?: string
    gender: 'M' | 'F'
    notes?: string
  }

  const seedStudents: SeedStudent[] = [
    {
      name: 'João Pedro Almeida Rocha',
      birth: dateYearsAgo(12, -4),
      planId: 'pl2',
      status: 'ativo',
      join: dateYearsAgo(2, -3),
      belt: 'Corda Verde',
      classIds: ['c1'],
      guardianIds: ['g1', 'g2'],
      phone: '(11) 95555-1010',
      email: 'patricia.rocha@email.com',
      gender: 'M',
      notes: 'Aluno dedicado, participa dos batizados. Autorizado a sair sozinho? Não — aguardar responsável.',
    },
    {
      name: 'Maria Clara Almeida Rocha',
      birth: dateYearsAgo(9, -1),
      planId: 'pl2',
      status: 'ativo',
      join: dateYearsAgo(1, -6),
      belt: 'Corda Crua',
      classIds: ['c1', 'c5'],
      guardianIds: ['g1', 'g2'],
      phone: '(11) 95555-1010',
      gender: 'F',
    },
    {
      name: 'Thiago Ferreira Gomes',
      birth: dateYearsAgo(15, -8),
      planId: 'pl2',
      status: 'ativo',
      join: dateYearsAgo(1, -2),
      belt: 'Corda Amarela',
      classIds: ['c1', 'c2'],
      guardianIds: ['g3', 'g4'],
      phone: '(11) 93333-3030',
      gender: 'M',
    },
    {
      name: 'Ana Beatriz Costa',
      birth: dateYearsAgo(24, -5),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(3, -9),
      belt: 'Corda Azul',
      classIds: ['c2', 'c3'],
      phone: '(11) 91234-5678',
      email: 'ana.costa@email.com',
      gender: 'F',
    },
    {
      name: 'Lucas Martins Oliveira',
      birth: dateYearsAgo(28, -2),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(2, -7),
      belt: 'Corda Azul e Amarela',
      classIds: ['c3'],
      phone: '(11) 92345-6789',
      email: 'lucas.oliveira@email.com',
      gender: 'M',
    },
    {
      name: 'Camila Rodrigues Santos',
      birth: dateYearsAgo(31, -11),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(4, -1),
      belt: 'Corda Roxa',
      classIds: ['c2', 'c3', 'c4'],
      phone: '(11) 93456-7890',
      email: 'camila.santos@email.com',
      gender: 'F',
      notes: 'Auxilia nas aulas infantis como monitora.',
    },
    {
      name: 'Pedro Henrique Lima',
      birth: dateYearsAgo(22, -3),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(1, -4),
      belt: 'Corda Verde e Amarela',
      classIds: ['c2'],
      phone: '(11) 94567-8901',
      email: 'pedro.lima@email.com',
      gender: 'M',
    },
    {
      name: 'Juliana Alves Pereira',
      birth: dateYearsAgo(26, -6),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(2, -10),
      belt: 'Corda Azul e Verde',
      classIds: ['c3', 'c4'],
      phone: '(11) 95678-9012',
      email: 'juliana.pereira@email.com',
      gender: 'F',
    },
    {
      name: 'Gabriel Souza Rocha',
      birth: dateYearsAgo(19, -9),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(0, -8),
      belt: 'Corda Verde',
      classIds: ['c2'],
      phone: '(11) 96789-0123',
      email: 'gabriel.rocha@email.com',
      gender: 'M',
    },
    {
      name: 'Larissa Nunes Barbosa',
      birth: dateYearsAgo(35, -4),
      planId: 'pl1',
      status: 'trancado',
      join: dateYearsAgo(3, -2),
      belt: 'Corda Amarela',
      classIds: ['c2'],
      phone: '(11) 97890-1234',
      email: 'larissa.barbosa@email.com',
      gender: 'F',
      notes: 'Trancado por viagem de trabalho — retorno previsto em 3 meses.',
    },
    {
      name: 'Matheus Carvalho Dias',
      birth: dateYearsAgo(17, -1),
      planId: 'pl2',
      status: 'ativo',
      join: dateYearsAgo(1, -11),
      belt: 'Corda Verde e Amarela',
      classIds: ['c2', 'c3'],
      phone: '(11) 98901-2345',
      email: 'matheus.dias@email.com',
      gender: 'M',
    },
    {
      name: 'Beatriz Fernandes Melo',
      birth: dateYearsAgo(29, -7),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(2, -5),
      belt: 'Corda Azul',
      classIds: ['c3', 'c4'],
      phone: '(11) 99012-3456',
      email: 'beatriz.melo@email.com',
      gender: 'F',
    },
    {
      name: 'Rafael Augusto Teixeira',
      birth: dateYearsAgo(41, -2),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(5, -6),
      belt: 'Corda Marrom',
      classIds: ['c2', 'c3', 'c4'],
      phone: '(11) 90123-4567',
      email: 'rafael.teixeira@email.com',
      gender: 'M',
      notes: 'Toca berimbau e atabaque. Apoia eventos do grupo.',
    },
    {
      name: 'Sofia Moreira Castro',
      birth: dateYearsAgo(7, -10),
      planId: 'pl2',
      status: 'experimental',
      join: dateYearsAgo(0, -1),
      belt: 'Iniciante',
      classIds: ['c5'],
      guardianIds: ['g3'],
      phone: '(11) 93333-3030',
      gender: 'F',
      notes: 'Aula experimental — aguardando matrícula definitiva.',
    },
    {
      name: 'Diego Santos Barros',
      birth: dateYearsAgo(33, -5),
      planId: 'pl1',
      status: 'inativo',
      join: dateYearsAgo(3, -3),
      belt: 'Corda Verde',
      classIds: [],
      phone: '(11) 91234-0000',
      email: 'diego.barros@email.com',
      gender: 'M',
      notes: 'Mudou de cidade.',
    },
    {
      name: 'Vitória Cardoso Ribeiro',
      birth: dateYearsAgo(23, -3),
      planId: 'pl1',
      status: 'ativo',
      join: dateYearsAgo(0, -5),
      belt: 'Corda Crua',
      classIds: ['c2'],
      phone: '(11) 92345-1111',
      email: 'vitoria.ribeiro@email.com',
      gender: 'F',
    },
  ]

  const students: Student[] = seedStudents.map((s, i) => ({
    id: `s${i + 1}`,
    matricula: `${s.join.slice(0, 4)}-${String(i + 1).padStart(4, '0')}`,
    name: s.name,
    birthDate: s.birth,
    gender: s.gender,
    cpf: '',
    rg: '',
    phone: s.phone ?? '',
    email: s.email ?? '',
    address: i % 3 === 0 ? 'Rua das Acácias, 210 — Centro' : i % 3 === 1 ? 'Rua do Mercado, 58 — Liberdade' : 'Av. Brasil, 1500 — Jardins',
    city: 'São Paulo — SP',
    photo: '',
    planId: s.planId,
    status: s.status,
    joinDate: s.join,
    belt: s.belt,
    guardianIds: s.guardianIds ?? [],
    classIds: s.classIds,
    emergencyContact: s.guardianIds ? 'Responsável legal' : 'Familiar',
    emergencyPhone: s.phone ?? '',
    healthNotes: i === 4 ? 'Asma leve — evitar exercícios de alta intensidade sem aquecimento.' : '',
    notes: s.notes ?? '',
    createdAt: s.join,
  }))

  // ---- Mensalidades dos últimos 8 meses ----
  const payments: Payment[] = []
  const months = Array.from({ length: 8 }, (_, idx) => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - (7 - idx))
    return monthKey(d)
  })
  const currentMonth = monthKey()
  const methods: Payment['method'][] = ['pix', 'pix', 'pix', 'dinheiro', 'cartao', 'transferencia']

  students.forEach((st, sIdx) => {
    const plan = plans.find((p) => p.id === st.planId)
    if (!plan || st.status === 'inativo') return
    months.forEach((ref, mIdx) => {
      const joinMonth = st.joinDate.slice(0, 7)
      if (ref < joinMonth) return
      if (st.status === 'trancado' && mIdx > 4) return
      const dueDate = `${ref}-10`
      const paid = ref === currentMonth ? rng() > 0.45 : rng() > 0.12
      const overdue = !paid && ref < currentMonth
      const discount = sIdx === 2 && mIdx % 4 === 0 ? 20 : 0
      const method = paid ? pick(methods) : ''
      payments.push({
        id: `pay-${st.id}-${ref}`,
        studentId: st.id,
        reference: ref,
        description: `Mensalidade ${plan.name}`,
        amount: plan.price,
        discount,
        dueDate,
        paidAt: paid ? addDays(dueDate, -Math.floor(rng() * 8) + 2) : '',
        method,
        status: paid ? 'pago' : overdue ? 'atrasado' : 'pendente',
        notes: '',
        createdAt: `${ref}-01`,
      })
    })
  })

  // ---- Despesas dos últimos 8 meses ----
  const expenses: Expense[] = []
  const expenseTemplates = [
    { description: 'Aluguel do salão', category: 'Estrutura', amount: 2200 },
    { description: 'Energia elétrica', category: 'Estrutura', amount: 380 },
    { description: 'Água e internet', category: 'Estrutura', amount: 190 },
    { description: 'Pagamento professores', category: 'Equipe', amount: 1800 },
    { description: 'Materiais (cordas, uniformes)', category: 'Materiais', amount: 320 },
    { description: 'Instrumentos e manutenção', category: 'Materiais', amount: 150 },
  ]
  months.forEach((ref, i) => {
    expenseTemplates.forEach((t, j) => {
      if (j === 5 && i % 2 !== 0) return
      expenses.push({
        id: `exp-${ref}-${j}`,
        description: t.description,
        category: t.category,
        amount: Math.round(t.amount * (0.92 + rng() * 0.18)),
        date: `${ref}-0${(j % 5) + 3}`,
        notes: '',
      })
    })
  })

  // ---- Frequência das últimas 5 semanas ----
  const attendance: Attendance[] = []
  for (let w = 4; w >= 0; w--) {
    classes.forEach((cls) => {
      const enrolled = students.filter((s) => s.classIds.includes(cls.id) && s.status !== 'inativo')
      cls.weekdays.forEach((wd) => {
        const base = new Date()
        base.setDate(base.getDate() - w * 7)
        const diff = (base.getDay() - wd + 7) % 7
        const d = new Date(base)
        d.setDate(base.getDate() - diff)
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        if (iso > todayISO()) return
        enrolled.forEach((st) => {
          const r = rng()
          attendance.push({
            id: `att-${cls.id}-${st.id}-${iso}`,
            classId: cls.id,
            studentId: st.id,
            date: iso,
            status: r > 0.22 ? 'presente' : r > 0.1 ? 'falta' : 'justificada',
            notes: '',
          })
        })
      })
    })
  }

  // ---- Histórico ----
  const events: StudentEvent[] = []
  students.forEach((st) => {
    events.push({
      id: `ev-${st.id}-mat`,
      studentId: st.id,
      date: st.joinDate,
      type: 'matricula',
      title: 'Matrícula realizada',
      description: `Ingressou na turma com plano ${plans.find((p) => p.id === st.planId)?.name ?? '—'}.`,
    })
  })
  const gradData: [string, string, string][] = [
    ['s1', dateYearsAgo(0, -7), 'Corda Verde'],
    ['s4', dateYearsAgo(0, -4), 'Corda Azul'],
    ['s6', dateYearsAgo(0, -9), 'Corda Roxa'],
    ['s13', dateYearsAgo(0, -2), 'Corda Azul'],
    ['s5', dateYearsAgo(1, -3), 'Corda Azul e Amarela'],
  ]
  gradData.forEach(([sid, date, belt], i) => {
    events.push({
      id: `ev-grad-${i}`,
      studentId: sid,
      date,
      type: 'graduacao',
      title: `Graduação — ${belt}`,
      description: 'Aprovado no batizado anual do grupo.',
    })
  })
  events.push({
    id: 'ev-oc-1',
    studentId: 's7',
    date: addDays(todayISO(), -5),
    type: 'ocorrencia',
    title: 'Atraso recorrente',
    description: 'Conversado com o aluno sobre pontualidade. Sem novas ocorrências.',
  })
  events.push({
    id: 'ev-obs-1',
    studentId: 's13',
    date: todayISO(),
    type: 'observacao',
    title: 'Aula experimental',
    description: 'Muito participativa. Responsável demonstrou interesse em efetivar a matrícula.',
  })

  // ---- Usuários do sistema (demonstração local; senhas = SHA-256) ----
  // admin@axe.com/capoeira123 · mestre@raizesdoaxe.com.br/professor123
  // financeiro@axe.com/financeiro123 · recepcao@axe.com/aluno123
  const users: AppUser[] = [
    {
      id: 'u-demo-admin',
      name: 'Administrador do Sistema',
      email: 'admin@axe.com',
      phone: '(11) 98888-7766',
      profile: 'administrador',
      status: 'ativo',
      permissions: ['dashboard', 'alunos', 'carteirinha', 'frequencia', 'turmas', 'professores', 'responsaveis', 'financeiro', 'configuracoes', 'usuarios'],
      authId: '',
      teacherId: '',
      passwordHash: '5af34824c7b69c4e7c2b92ca5635fcf2dbf060c6f30099c8fbf2a46d9ea9071b',
      createdAt: '2024-01-05T09:00:00.000Z',
      lastAccessAt: new Date().toISOString(),
    },
    {
      id: 'u-demo-prof',
      name: 'Carlos Eduardo da Silva',
      email: 'mestre@raizesdoaxe.com.br',
      phone: '(11) 98888-7766',
      profile: 'professor',
      status: 'ativo',
      permissions: ['dashboard', 'alunos', 'carteirinha', 'frequencia', 'turmas', 'professores', 'contribuicoes'],
      authId: '',
      teacherId: 't1',
      passwordHash: 'bc1f12dae4eded5bc6a976a10aff2b93f36b5b26dcdd22da485b2fecd4b3b119',
      createdAt: '2024-01-06T09:00:00.000Z',
      lastAccessAt: addDays(todayISO(), -1) + 'T18:42:00.000Z',
    },
    {
      id: 'u-demo-fin',
      name: 'Responsável Financeiro',
      email: 'financeiro@axe.com',
      phone: '(11) 97777-1122',
      profile: 'financeiro',
      status: 'ativo',
      permissions: ['dashboard', 'alunos', 'contribuicoes', 'financeiro'],
      authId: '',
      teacherId: '',
      passwordHash: '18aaf426c24faf79a69d66ab71e66d2a8e6e4d593af11863ab6f41ca04833848',
      createdAt: '2024-02-01T09:00:00.000Z',
      lastAccessAt: addDays(todayISO(), -3) + 'T08:15:00.000Z',
    },
    {
      id: 'u-demo-rec',
      name: 'Recepção da Academia',
      email: 'recepcao@axe.com',
      phone: '(11) 96666-3344',
      profile: 'usuario',
      status: 'ativo',
      permissions: ['dashboard', 'alunos', 'carteirinha'],
      authId: '',
      teacherId: '',
      passwordHash: 'fd5675ae2e933b4070e682938203dcbb978966909cf03f3d9c4f271ad1b3107b',
      createdAt: '2024-03-10T09:00:00.000Z',
      lastAccessAt: addDays(todayISO(), -6) + 'T14:20:00.000Z',
    },
  ]

  // ---- Contribuições (campanhas + doações de demonstração) ----
  const contributionCampaigns: ContributionCampaign[] = [
    {
      id: 'camp1',
      title: 'Batizado e Troca de Cordas 2026',
      category: 'batizado',
      description: 'Arrecadação para o batizado anual: aluguel do espaço, cordas, diplomas e lanche comunitário.',
      goalAmount: 5000,
      deadline: addDays(todayISO(), 25),
      status: 'aberta',
      createdAt: addDays(todayISO(), -10),
    },
    {
      id: 'camp2',
      title: 'Uniformes para alunos do projeto social',
      category: 'roupa',
      description: 'Compra de abadás e cordas para os alunos do projeto social do grupo.',
      goalAmount: 2500,
      deadline: addDays(todayISO(), 45),
      status: 'aberta',
      createdAt: addDays(todayISO(), -4),
    },
    {
      id: 'camp3',
      title: 'Cestas básicas — Ação Social',
      category: 'acao-social',
      description: 'Montagem de cestas básicas para famílias da comunidade atendida pelo grupo.',
      goalAmount: 3000,
      deadline: addDays(todayISO(), -5),
      status: 'encerrada',
      createdAt: addDays(todayISO(), -30),
    },
  ]

  const donations: Contribution[] = [
    { id: 'don1', campaignId: 'camp1', donorType: 'aluno', donorId: 's6', donorName: 'Camila Rodrigues Santos', amount: 200, date: addDays(todayISO(), -8), method: 'pix', notes: 'Para o lanche do batizado.', createdAt: addDays(todayISO(), -8) },
    { id: 'don2', campaignId: 'camp1', donorType: 'professor', donorId: 't1', donorName: 'Carlos Eduardo da Silva', amount: 500, date: addDays(todayISO(), -7), method: 'pix', notes: '', createdAt: addDays(todayISO(), -7) },
    { id: 'don3', campaignId: 'camp1', donorType: 'responsavel', donorId: 'g1', donorName: 'Patrícia Almeida Rocha', amount: 300, date: addDays(todayISO(), -6), method: 'dinheiro', notes: 'Pai e mãe dos alunos João e Maria.', createdAt: addDays(todayISO(), -6) },
    { id: 'don4', campaignId: 'camp1', donorType: 'patrocinio', donorId: '', donorName: 'Padaria Central', amount: 1500, date: addDays(todayISO(), -5), method: 'transferencia', notes: 'Patrocínio para aluguel do espaço.', createdAt: addDays(todayISO(), -5) },
    { id: 'don5', campaignId: 'camp1', donorType: 'anonimo', donorId: '', donorName: 'Anônimo', amount: 150, date: addDays(todayISO(), -3), method: 'pix', notes: '', createdAt: addDays(todayISO(), -3) },
    { id: 'don6', campaignId: 'camp1', donorType: 'terceiro', donorId: '', donorName: 'Seu Zé do Berimbau', amount: 120, date: addDays(todayISO(), -2), method: 'dinheiro', notes: 'Amigo do grupo, sem cadastro.', createdAt: addDays(todayISO(), -2) },
    { id: 'don7', campaignId: 'camp2', donorType: 'aluno', donorId: 's12', donorName: 'Beatriz Fernandes Melo', amount: 180, date: addDays(todayISO(), -3), method: 'pix', notes: '', createdAt: addDays(todayISO(), -3) },
    { id: 'don8', campaignId: 'camp2', donorType: 'patrocinio', donorId: '', donorName: 'Loja Esporte Total', amount: 1000, date: addDays(todayISO(), -2), method: 'transferencia', notes: 'Uniformes do projeto social.', createdAt: addDays(todayISO(), -2) },
    { id: 'don9', campaignId: 'camp3', donorType: 'professor', donorId: 't2', donorName: 'Fernanda Oliveira Santos', amount: 400, date: addDays(todayISO(), -20), method: 'pix', notes: '', createdAt: addDays(todayISO(), -20) },
    { id: 'don10', campaignId: 'camp3', donorType: 'terceiro', donorId: '', donorName: 'Mercado Bom Preço', amount: 800, date: addDays(todayISO(), -18), method: 'boleto', notes: 'Doação em produtos', createdAt: addDays(todayISO(), -18) },
    { id: 'don11', campaignId: 'camp3', donorType: 'anonimo', donorId: '', donorName: 'Anônimo', amount: 250, date: addDays(todayISO(), -15), method: 'dinheiro', notes: '', createdAt: addDays(todayISO(), -15) },
  ]

  return {
    academy,
    plans,
    guardians,
    students,
    teachers,
    classes,
    payments,
    expenses,
    attendance,
    events,
    users,
    contributionCampaigns,
    donations,
    updatedAt: new Date().toISOString(),
  }
}

export const emptyDB = (): DB => ({
  academy: {
    name: 'Minha Academia de Capoeira',
    group: '',
    cnpj: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    responsible: '',
    logo: '',
    site: '',
    cardValidityMonths: 12,
    cardFooter: 'Válida mediante apresentação de documento oficial.',
  },
  plans: [],
  guardians: [],
  students: [],
  teachers: [],
  classes: [],
  payments: [],
  expenses: [],
  attendance: [],
  events: [],
  users: [],
  contributionCampaigns: [],
  donations: [],
  updatedAt: new Date().toISOString(),
})
