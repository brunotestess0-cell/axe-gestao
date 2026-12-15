import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CreditCard, Eye, Pencil, Plus, Trash2, UserPlus, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  SearchInput,
  SectionTitle,
  Select,
  TableWrap,
  Td,
  Th,
  studentStatusTone,
  useToast,
} from '../components/ui'
import type { Student } from '../lib/types'
import { age, brl, fmtDate, isMinor } from '../lib/format'
import { planOf } from '../lib/selectors'

export default function Students() {
  const { db, removeItem } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('todos')
  const [classId, setClassId] = useState('todas')
  const [planId, setPlanId] = useState('todos')
  const [onlyMinors, setOnlyMinors] = useState(false)
  const [toDelete, setToDelete] = useState<Student | null>(null)

  const filtered = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    return db.students
      .filter((s) => {
        const hay = `${s.name} ${s.matricula} ${s.phone} ${s.email}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        if (q && !hay.includes(q)) return false
        if (status !== 'todos' && s.status !== status) return false
        if (classId !== 'todas' && !s.classIds.includes(classId)) return false
        if (planId !== 'todos' && s.planId !== planId) return false
        if (onlyMinors && !isMinor(s.birthDate)) return false
        return true
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [db.students, search, status, classId, planId, onlyMinors])

  const confirmDelete = () => {
    if (!toDelete) return
    const id = toDelete.id
    db.payments.filter((p) => p.studentId === id).forEach((p) => removeItem('payments', p.id))
    db.attendance.filter((a) => a.studentId === id).forEach((a) => removeItem('attendance', a.id))
    db.events.filter((e) => e.studentId === id).forEach((e) => removeItem('events', e.id))
    removeItem('students', id)
    toast(`${toDelete.name} e registros vinculados foram excluídos.`, 'info')
    setToDelete(null)
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('todos')
    setClassId('todas')
    setPlanId('todos')
    setOnlyMinors(false)
  }

  const hasFilters = search || status !== 'todos' || classId !== 'todas' || planId !== 'todos' || onlyMinors

  return (
    <div>
      <SectionTitle
        title="Alunos"
        description={`${db.students.length} aluno(s) cadastrado(s) · ${db.students.filter((s) => s.status === 'ativo').length} ativo(s)`}
        action={
          <Button onClick={() => navigate('/alunos/novo')}>
            <Plus className="h-4 w-4" /> Novo aluno
          </Button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome, matrícula, telefone..." className="xl:col-span-2" />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="todos">Todos os status</option>
            <option value="ativo">Ativos</option>
            <option value="experimental">Experimentais</option>
            <option value="trancado">Trancados</option>
            <option value="inativo">Inativos</option>
          </Select>
          <Select value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Turma">
            <option value="todas">Todas as turmas</option>
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select value={planId} onChange={(e) => setPlanId(e.target.value)} aria-label="Plano">
            <option value="todos">Todos os planos</option>
            {db.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
            <input type="checkbox" checked={onlyMinors} onChange={(e) => setOnlyMinors(e.target.checked)} className="h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500" />
            Somente menores de idade
          </label>
          {hasFilters && (
            <button onClick={clearFilters} className="text-xs font-medium text-brand-700 hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Nenhum aluno encontrado"
            description={hasFilters ? 'Tente ajustar os filtros de busca.' : 'Cadastre o primeiro aluno para começar.'}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              ) : (
                <Button onClick={() => navigate('/alunos/novo')}>
                  <UserPlus className="h-4 w-4" /> Cadastrar aluno
                </Button>
              )
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Aluno</Th>
                <Th>Idade</Th>
                <Th>Plano</Th>
                <Th>Turmas</Th>
                <Th>Responsável</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const a = age(s.birthDate)
                const minor = isMinor(s.birthDate)
                const classes = s.classIds.map((id) => db.classes.find((c) => c.id === id)?.name).filter(Boolean)
                const guardians = s.guardianIds.map((id) => db.guardians.find((g) => g.id === id)?.name.split(' ')[0]).filter(Boolean)
                const plan = planOf(db, s.planId)
                return (
                  <tr key={s.id} className="transition hover:bg-stone-50/70">
                    <Td>
                      <button className="flex items-center gap-3 text-left" onClick={() => navigate(`/alunos/${s.id}`)}>
                        <Avatar name={s.name} photo={s.photo} size={38} />
                        <div>
                          <p className="font-medium text-ink hover:text-brand-700">{s.name}</p>
                          <p className="text-[11px] text-stone-400">
                            Mat. {s.matricula} · {fmtDate(s.joinDate)}
                          </p>
                        </div>
                      </button>
                    </Td>
                    <Td>
                      <span className="text-sm">{a !== null ? `${a} anos` : '—'}</span>
                      {minor && (
                        <Badge tone="blue" className="ml-1.5">
                          menor
                        </Badge>
                      )}
                    </Td>
                    <Td>
                      <p className="text-sm">{plan?.name ?? '—'}</p>
                      {plan && <p className="text-[11px] text-stone-400">{brl(plan.price)}/mês</p>}
                    </Td>
                    <Td>
                      {classes.length ? (
                        <div className="flex max-w-[200px] flex-wrap gap-1">
                          {classes.slice(0, 2).map((c) => (
                            <Badge key={c} tone="gray">
                              {c}
                            </Badge>
                          ))}
                          {classes.length > 2 && <Badge tone="gray">+{classes.length - 2}</Badge>}
                        </div>
                      ) : (
                        <span className="text-xs text-stone-400">Sem turma</span>
                      )}
                    </Td>
                    <Td>
                      {guardians.length ? <span className="text-xs">{guardians.join(', ')}</span> : <span className="text-xs text-stone-400">—</span>}
                    </Td>
                    <Td>
                      <Badge tone={studentStatusTone[s.status]}>{s.status}</Badge>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Ver histórico" onClick={() => navigate(`/alunos/${s.id}`)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Carteirinha" onClick={() => navigate(`/carteirinha/${s.id}`)}>
                          <CreditCard className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Editar" onClick={() => navigate(`/alunos/${s.id}/editar`)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir" className="hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(s)}>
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
      </Card>

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Excluir aluno"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" /> Excluir definitivamente
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          Tem certeza que deseja excluir <strong className="text-ink">{toDelete?.name}</strong>? Todos os pagamentos, registros de frequência e eventos
          vinculados a este aluno também serão removidos. Esta ação não pode ser desfeita.
        </p>
      </Modal>
    </div>
  )
}
