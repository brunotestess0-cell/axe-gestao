import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarCheck2, CalendarClock, CheckCheck, CheckCircle2, GraduationCap, History, Save, UserX, XCircle } from 'lucide-react'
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
  Progress,
  SectionTitle,
  Select,
  cn,
  useToast,
} from '../components/ui'
import type { AttendanceStatus } from '../lib/types'
import { fmtDate, todayISO, uid } from '../lib/format'
import { attendanceStats, scheduleLabel } from '../lib/selectors'

const OPTIONS: { value: AttendanceStatus; label: string; icon: React.ReactNode; active: string }[] = [
  { value: 'presente', label: 'Presente', icon: <CheckCircle2 className="h-3.5 w-3.5" />, active: 'bg-brand-600 text-white border-brand-600' },
  { value: 'falta', label: 'Falta', icon: <XCircle className="h-3.5 w-3.5" />, active: 'bg-red-500 text-white border-red-500' },
  { value: 'justificada', label: 'Justificada', icon: <UserX className="h-3.5 w-3.5" />, active: 'bg-amber-500 text-white border-amber-500' },
]

export default function Attendance() {
  const { db, saveItem } = useStore()
  const toast = useToast()
  const navigate = useNavigate()
  const activeClasses = db.classes.filter((c) => c.status === 'ativo')
  const [classId, setClassId] = useState(activeClasses[0]?.id ?? '')
  const [date, setDate] = useState(todayISO())
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})

  const turma = db.classes.find((c) => c.id === classId)
  const roster = useMemo(
    () =>
      db.students
        .filter((s) => s.classIds.includes(classId) && s.status !== 'inativo')
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [db.students, classId],
  )

  const existing = useMemo(() => db.attendance.filter((a) => a.classId === classId && a.date === date), [db.attendance, classId, date])

  useEffect(() => {
    const next: Record<string, AttendanceStatus> = {}
    roster.forEach((s) => {
      const rec = existing.find((a) => a.studentId === s.id)
      next[s.id] = rec?.status ?? 'presente'
    })
    setMarks(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, date, roster.length, existing.length, db.students])

  const setMark = (studentId: string, status: AttendanceStatus) => setMarks((m) => ({ ...m, [studentId]: status }))
  const counts = {
    presente: Object.values(marks).filter((v) => v === 'presente').length,
    falta: Object.values(marks).filter((v) => v === 'falta').length,
    justificada: Object.values(marks).filter((v) => v === 'justificada').length,
  }

  const classHistory = db.attendance.filter((a) => a.classId === classId)
  const stats = attendanceStats(classHistory)

  const save = () => {
    if (!turma) return
    let saved = 0
    roster.forEach((s) => {
      const status = marks[s.id] ?? 'presente'
      const rec = existing.find((a) => a.studentId === s.id)
      if (rec && rec.status === status) return
      saveItem('attendance', {
        id: rec?.id ?? uid('att'),
        classId,
        studentId: s.id,
        date,
        status,
        notes: rec?.notes ?? '',
      })
      saved++
    })
    toast(saved ? `Chamada salva: ${saved} registro(s) atualizado(s).` : 'A chamada já estava atualizada.', saved ? 'success' : 'info')
  }

  const recentGroups = useMemo(() => {
    const map = new Map<string, { classId: string; date: string; presentes: number; total: number }>()
    db.attendance.forEach((a) => {
      const key = `${a.classId}|${a.date}`
      const cur = map.get(key) ?? { classId: a.classId, date: a.date, presentes: 0, total: 0 }
      cur.total++
      if (a.status === 'presente') cur.presentes++
      map.set(key, cur)
    })
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  }, [db.attendance])

  return (
    <div>
      <SectionTitle
        title="Frequência"
        description="Registre a chamada das turmas e acompanhe a presença dos alunos."
        action={
          <Button variant="outline" onClick={() => navigate('/turmas')}>
            <GraduationCap className="h-4 w-4" /> Gerenciar turmas
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Chamada" subtitle="Selecione a turma e a data da aula" />
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <Field label="Turma">
                <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  {activeClasses.length === 0 && <option value="">Nenhuma turma ativa</option>}
                  {activeClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Data da aula">
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
            </div>
            {turma && (
              <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-4 py-2.5 text-[11px] text-stone-500">
                <CalendarClock className="h-3.5 w-3.5" /> {scheduleLabel(turma)} · {roster.length} aluno(s) matriculado(s)
                {existing.length > 0 && (
                  <Badge tone="green" className="ml-auto">
                    <History className="h-3 w-3" /> chamada já registrada
                  </Badge>
                )}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 font-medium text-brand-700">
                  <CheckCircle2 className="h-3 w-3" /> {counts.presente} presente(s)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-1 font-medium text-red-600">
                  <XCircle className="h-3 w-3" /> {counts.falta} falta(s)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 font-medium text-amber-700">
                  <UserX className="h-3 w-3" /> {counts.justificada} justificada(s)
                </span>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setMarks(Object.fromEntries(roster.map((s) => [s.id, 'presente' as AttendanceStatus])))}>
                  <CheckCheck className="h-3.5 w-3.5" /> Todos presentes
                </Button>
                <Button size="sm" onClick={save} disabled={roster.length === 0}>
                  <Save className="h-3.5 w-3.5" /> Salvar chamada
                </Button>
              </div>
            </div>

            {roster.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck2 className="h-5 w-5" />}
                title="Nenhum aluno nesta turma"
                description="Vincule alunos à turma para poder registrar a chamada."
                action={<Button onClick={() => navigate('/turmas')}>Gerenciar turmas</Button>}
              />
            ) : (
              <ul className="divide-y divide-stone-100">
                {roster.map((s) => {
                  const mark = marks[s.id] ?? 'presente'
                  const exists = existing.find((a) => a.studentId === s.id)
                  return (
                    <li key={s.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} photo={s.photo} size={36} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                          <p className="text-[11px] text-stone-400">
                            {s.matricula} · {s.belt}
                            {exists && <span className="ml-1.5 text-brand-600">· registrado</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1.5 pl-12 sm:pl-0">
                        {OPTIONS.map((o) => (
                          <button
                            key={o.value}
                            onClick={() => setMark(s.id, o.value)}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition',
                              mark === o.value ? o.active : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50',
                            )}
                          >
                            {o.icon}
                            <span className="hidden sm:inline">{o.label}</span>
                          </button>
                        ))}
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
            <CardHeader title="Presença da turma" subtitle={turma?.name ?? 'Selecione uma turma'} />
            <div className="p-5">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-semibold text-ink">{stats.taxa}%</span>
                <span className="text-[11px] text-stone-500">{stats.total} registro(s)</span>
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
            <CardHeader title="Últimas chamadas" subtitle="Registros mais recentes" />
            {recentGroups.length === 0 ? (
              <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="Nenhuma chamada" description="As chamadas salvas aparecerão aqui." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {recentGroups.map((g) => (
                  <li key={`${g.classId}-${g.date}`}>
                    <button
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-stone-50"
                      onClick={() => {
                        setClassId(g.classId)
                        setDate(g.date)
                      }}
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <CalendarCheck2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-ink">{db.classes.find((c) => c.id === g.classId)?.name ?? 'Turma'}</p>
                        <p className="text-[10px] text-stone-500">{fmtDate(g.date)}</p>
                      </div>
                      <Badge tone={g.presentes / Math.max(1, g.total) >= 0.75 ? 'green' : 'amber'}>
                        {g.presentes}/{g.total}
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
