import { useMemo, useState } from 'react'
import { Clock, DoorOpen, GraduationCap, MapPin, Pencil, Plus, Trash2, UserRound, Users } from 'lucide-react'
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
  SearchInput,
  SectionTitle,
  Select,
  Textarea,
  useToast,
} from '../components/ui'
import { WEEKDAYS, WEEKDAYS_SHORT, type PersonStatus, type Turma } from '../lib/types'
import { sortByName, uid } from '../lib/format'
import { enrolledCount, scheduleLabel } from '../lib/selectors'

const emptyClass = (): Turma => ({
  id: uid('c'),
  name: '',
  teacherId: '',
  weekdays: [],
  startTime: '19:00',
  endTime: '20:30',
  level: 'Todos os níveis',
  capacity: 20,
  room: 'Salão principal',
  status: 'ativo',
  notes: '',
})

export default function Classes() {
  const { db, saveItem, removeItem } = useStore()
  const toast = useToast()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<Turma>(emptyClass)
  const [editing, setEditing] = useState(false)
  const [enrollFor, setEnrollFor] = useState<Turma | null>(null)
  const [enrollSearch, setEnrollSearch] = useState('')
  const [selected, setSelected] = useState<string[]>([])

  const classes = [...db.classes].sort((a, b) => (a.weekdays[0] ?? 9) - (b.weekdays[0] ?? 9) || a.startTime.localeCompare(b.startTime))

  const openNew = () => {
    setForm(emptyClass())
    setEditing(false)
    setModal(true)
  }
  const openEdit = (c: Turma) => {
    setForm(c)
    setEditing(true)
    setModal(true)
  }

  const toggleWeekday = (d: number) =>
    setForm((f) => ({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d].sort() }))

  const save = () => {
    if (form.name.trim().length < 3) return toast('Informe o nome da turma.', 'error')
    if (!form.teacherId) return toast('Selecione o professor responsável.', 'error')
    if (form.weekdays.length === 0) return toast('Selecione ao menos um dia da semana.', 'error')
    if (form.startTime >= form.endTime) return toast('O horário final deve ser depois do inicial.', 'error')
    saveItem('classes', { ...form, name: form.name.trim() })
    setModal(false)
    toast(editing ? 'Turma atualizada.' : 'Turma criada com sucesso.')
  }

  const remove = (c: Turma) => {
    const count = enrolledCount(db, c.id)
    if (!window.confirm(`Excluir a turma "${c.name}"?${count ? ` ${count} aluno(s) serão desvinculados.` : ''}`)) return
    db.students.forEach((s) => {
      if (s.classIds.includes(c.id)) saveItem('students', { ...s, classIds: s.classIds.filter((id) => id !== c.id) })
    })
    db.attendance.filter((a) => a.classId === c.id).forEach((a) => removeItem('attendance', a.id))
    removeItem('classes', c.id)
    toast('Turma excluída.', 'info')
  }

  const openEnroll = (c: Turma) => {
    setEnrollFor(c)
    setSelected(db.students.filter((s) => s.classIds.includes(c.id)).map((s) => s.id))
    setEnrollSearch('')
  }

  const enrollStudents = sortByName(db.students).filter((s) => `${s.name} ${s.matricula}`.toLowerCase().includes(enrollSearch.toLowerCase()))

  const saveEnroll = () => {
    if (!enrollFor) return
    const classId = enrollFor.id
    db.students.forEach((s) => {
      const has = s.classIds.includes(classId)
      const should = selected.includes(s.id)
      if (has !== should) {
        saveItem('students', { ...s, classIds: should ? [...s.classIds, classId] : s.classIds.filter((id) => id !== classId) })
      }
    })
    toast('Matrículas da turma atualizadas.')
    setEnrollFor(null)
  }

  const weekly = useMemo(
    () =>
      WEEKDAYS.map((day, idx) => ({
        day,
        short: WEEKDAYS_SHORT[idx],
        items: classes.filter((c) => c.status === 'ativo' && c.weekdays.includes(idx)).sort((a, b) => a.startTime.localeCompare(b.startTime)),
      })),
    [classes],
  )

  return (
    <div>
      <SectionTitle
        title="Turmas e horários"
        description={`${db.classes.length} turma(s) · ${db.classes.filter((c) => c.status === 'ativo').length} ativa(s)`}
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Nova turma
          </Button>
        }
      />

      <Card className="mb-4">
        <CardHeader title="Grade semanal" subtitle="Visão geral dos horários da academia" />
        <div className="overflow-x-auto p-4">
          <div className="grid min-w-[820px] grid-cols-7 gap-2">
            {weekly.map((col) => (
              <div key={col.day} className="rounded-xl bg-stone-50 p-2">
                <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-stone-500">{col.short}</p>
                <div className="space-y-1.5">
                  {col.items.length === 0 && <p className="px-1 py-3 text-center text-[10px] text-stone-400">Sem aulas</p>}
                  {col.items.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => openEdit(c)}
                      className="w-full rounded-lg border border-brand-100 bg-white p-2 text-left shadow-sm transition hover:border-brand-300 hover:shadow"
                    >
                      <p className="text-[9px] font-bold text-brand-700">
                        {c.startTime}–{c.endTime}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] font-medium leading-tight text-ink">{c.name}</p>
                      <p className="mt-0.5 truncate text-[9px] text-stone-400">{db.teachers.find((t) => t.id === c.teacherId)?.nickname || '—'}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {classes.length === 0 ? (
        <Card>
          <EmptyState
            icon={<GraduationCap className="h-5 w-5" />}
            title="Nenhuma turma cadastrada"
            description="Crie as turmas com dias da semana, horários e professor responsável."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Criar turma
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((c) => {
            const teacher = db.teachers.find((t) => t.id === c.teacherId)
            const count = enrolledCount(db, c.id)
            const pct = c.capacity ? (count / c.capacity) * 100 : 0
            const students = db.students.filter((s) => s.classIds.includes(c.id) && s.status !== 'inativo')
            return (
              <Card key={c.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{c.name}</p>
                    <p className="mt-0.5 text-[11px] text-stone-500">{c.level}</p>
                  </div>
                  <Badge tone={c.status === 'ativo' ? 'green' : 'gray'}>{c.status}</Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.weekdays.map((d) => (
                    <Badge key={d} tone="green">
                      {WEEKDAYS_SHORT[d]}
                    </Badge>
                  ))}
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-stone-600">
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-stone-400" /> {c.startTime} às {c.endTime}
                  </p>
                  <p className="flex items-center gap-2">
                    <UserRound className="h-3.5 w-3.5 text-stone-400" /> {teacher?.nickname || teacher?.name || 'Sem professor'}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-stone-400" /> {c.room || 'Sem sala definida'}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-stone-500">
                    <span>Ocupação</span>
                    <span className="font-medium">
                      {count}/{c.capacity} alunos
                    </span>
                  </div>
                  <Progress value={pct} tone={pct >= 100 ? 'red' : pct >= 80 ? 'amber' : 'green'} />
                </div>

                {students.length > 0 && (
                  <div className="mt-3 flex items-center">
                    <div className="flex -space-x-2">
                      {students.slice(0, 5).map((s) => (
                        <Avatar key={s.id} name={s.name} photo={s.photo} size={26} />
                      ))}
                    </div>
                    {students.length > 5 && <span className="ml-2 text-[11px] text-stone-500">+{students.length - 5}</span>}
                    <button className="ml-auto text-[11px] font-semibold text-brand-700 hover:underline" onClick={() => openEnroll(c)}>
                      Gerenciar alunos
                    </button>
                  </div>
                )}

                <div className="mt-auto flex justify-end gap-1 border-t border-stone-100 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => openEnroll(c)}>
                    <Users className="h-3.5 w-3.5" /> Alunos
                  </Button>
                  <Button variant="ghost" size="icon" title="Editar" onClick={() => openEdit(c)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" title="Excluir" className="hover:bg-red-50 hover:text-red-600" onClick={() => remove(c)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal turma */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Editar turma' : 'Nova turma'}
        description="Defina dias, horários, professor e capacidade."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>{editing ? 'Salvar alterações' : 'Criar turma'}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome da turma" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Capoeira Infantil" />
          </Field>
          <Field label="Professor responsável" required>
            <Select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">Selecione</option>
              {db.teachers.filter((t) => t.status === 'ativo').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nickname ? `${t.nickname} (${t.name})` : t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nível / público">
            <Input value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} placeholder="Ex.: Iniciante, Infantil..." />
          </Field>
          <Field label="Dias da semana" required className="sm:col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day, idx) => {
                const active = form.weekdays.includes(idx)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleWeekday(idx)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active ? 'border-brand-600 bg-brand-600 text-white' : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {WEEKDAYS_SHORT[idx]}
                  </button>
                )
              })}
            </div>
          </Field>
          <Field label="Horário de início" required>
            <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </Field>
          <Field label="Horário de término" required>
            <Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </Field>
          <Field label="Vagas / capacidade">
            <Input type="number" min="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
          </Field>
          <Field label="Sala / local">
            <Input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="Ex.: Salão principal" />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PersonStatus })}>
              <option value="ativo">Ativa</option>
              <option value="inativo">Inativa</option>
            </Select>
          </Field>
          <Field label="Observações" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Informações sobre a turma" className="min-h-[60px]" />
          </Field>
        </div>
        <p className="mt-3 text-[11px] text-stone-400">{scheduleLabel(form)}</p>
      </Modal>

      {/* Modal alunos da turma */}
      <Modal
        open={!!enrollFor}
        onClose={() => setEnrollFor(null)}
        title={`Alunos — ${enrollFor?.name ?? ''}`}
        description="Marque os alunos que fazem parte desta turma."
        footer={
          <>
            <Button variant="outline" onClick={() => setEnrollFor(null)}>
              Cancelar
            </Button>
            <Button onClick={saveEnroll}>Salvar matrículas ({selected.length})</Button>
          </>
        }
      >
        <SearchInput value={enrollSearch} onChange={setEnrollSearch} placeholder="Buscar aluno por nome ou matrícula..." />
        <div className="mt-3 max-h-[380px] space-y-1 overflow-y-auto">
          {enrollStudents.map((s) => {
            const checked = selected.includes(s.id)
            return (
              <label
                key={s.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                  checked ? 'border-brand-300 bg-brand-50/70' : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => setSelected((prev) => (checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]))}
                  className="h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500"
                />
                <Avatar name={s.name} photo={s.photo} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                  <p className="text-[11px] text-stone-500">
                    {s.matricula} · {s.status}
                  </p>
                </div>
              </label>
            )
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-500">
          <DoorOpen className="h-3.5 w-3.5" /> Capacidade: {enrollFor?.capacity} alunos · Selecionados: {selected.length}
        </div>
      </Modal>
    </div>
  )
}
