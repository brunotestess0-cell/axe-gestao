import { useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, Check, Plus, Save, ShieldAlert, Trash2, UserPlus } from 'lucide-react'
import { useStore } from '../lib/store'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Modal,
  SectionTitle,
  Select,
  Switch,
  Textarea,
  useToast,
} from '../components/ui'
import { BELTS, WEEKDAYS_SHORT, type Guardian, type Student, type StudentStatus } from '../lib/types'
import { brl, isMinor, maskCPF, maskPhone, monthKey, nextMatricula, todayISO, uid } from '../lib/format'

const emptyStudent = (matricula: string): Student => ({
  id: uid('s'),
  matricula,
  name: '',
  birthDate: '',
  gender: '',
  cpf: '',
  rg: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  photo: '',
  planId: '',
  status: 'ativo',
  joinDate: todayISO(),
  belt: 'Iniciante',
  guardianIds: [],
  classIds: [],
  emergencyContact: '',
  emergencyPhone: '',
  healthNotes: '',
  notes: '',
  createdAt: new Date().toISOString(),
})

const emptyGuardian = (): Guardian => ({
  id: uid('g'),
  name: '',
  cpf: '',
  phone: '',
  email: '',
  relationship: 'Mãe',
  address: '',
  notes: '',
  createdAt: todayISO(),
})

export default function StudentForm() {
  const { id } = useParams()
  const { db, saveItem, saveMany } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)

  const existing = useMemo(() => db.students.find((s) => s.id === id), [db.students, id])
  const isNew = !existing
  const [form, setForm] = useState<Student>(() => existing ?? emptyStudent(nextMatricula(db.students.map((s) => s.matricula))))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [guardianModal, setGuardianModal] = useState(false)
  const [newGuardian, setNewGuardian] = useState<Guardian>(emptyGuardian)
  const [generateBill, setGenerateBill] = useState(true)

  const set = <K extends keyof Student>(key: K, value: Student[K]) => setForm((f) => ({ ...f, [key]: value }))
  const minor = isMinor(form.birthDate)

  const plan = db.plans.find((p) => p.id === form.planId)

  const handlePhoto = (file?: File) => {
    if (!file) return
    if (file.size > 2_500_000) {
      toast('Imagem muito grande. Escolha um arquivo de até 2,5 MB.', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => set('photo', String(reader.result))
    reader.readAsDataURL(file)
  }

  const toggleClass = (classId: string) =>
    setForm((f) => ({
      ...f,
      classIds: f.classIds.includes(classId) ? f.classIds.filter((c) => c !== classId) : [...f.classIds, classId],
    }))

  const toggleGuardian = (guardianId: string) =>
    setForm((f) => ({
      ...f,
      guardianIds: f.guardianIds.includes(guardianId) ? f.guardianIds.filter((g) => g !== guardianId) : [...f.guardianIds, guardianId],
    }))

  const validate = () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 3) e.name = 'Informe o nome completo do aluno.'
    if (!form.birthDate) e.birthDate = 'Informe a data de nascimento.'
    else if (form.birthDate > todayISO()) e.birthDate = 'A data não pode ser futura.'
    if (form.status === 'ativo' && !form.planId) e.planId = 'Selecione um plano para alunos ativos.'
    if (minor && form.guardianIds.length === 0) e.guardians = 'Aluno menor de idade exige um responsável cadastrado.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!validate()) {
      toast('Revise os campos destacados antes de salvar.', 'error')
      return
    }
    const student: Student = {
      ...form,
      name: form.name.trim(),
      matricula: form.matricula.trim() || nextMatricula(db.students.map((s) => s.matricula)),
    }
    saveItem('students', student)

    if (isNew) {
      saveItem('events', {
        id: uid('ev'),
        studentId: student.id,
        date: todayISO(),
        type: 'matricula',
        title: 'Matrícula realizada',
        description: `Ingressou na academia${plan ? ` no plano ${plan.name}` : ''}.`,
      })

      const wantsBill = generateBill && plan && student.status !== 'inativo'
      if (wantsBill) {
        const day = Math.min(28, Number(student.joinDate.split('-')[2]) || 10)
        saveItem('payments', {
          id: uid('pay'),
          studentId: student.id,
          reference: monthKey(),
          description: `Mensalidade ${plan.name}`,
          amount: plan.price,
          discount: 0,
          dueDate: `${monthKey()}-${String(day).padStart(2, '0')}`,
          paidAt: '',
          method: '',
          status: 'pendente',
          notes: 'Mensalidade gerada automaticamente no cadastro.',
          createdAt: todayISO(),
        })
      }
      toast(`${student.name} cadastrado(a) com sucesso!`)
    } else {
      saveItem('events', {
        id: uid('ev'),
        studentId: student.id,
        date: todayISO(),
        type: 'observacao',
        title: 'Cadastro atualizado',
        description: 'Dados cadastrais revisados pela administração.',
      })
      toast('Cadastro atualizado com sucesso.')
    }
    navigate(`/alunos/${student.id}`)
  }

  const saveGuardian = () => {
    if (newGuardian.name.trim().length < 3) {
      toast('Informe o nome do responsável.', 'error')
      return
    }
    saveItem('guardians', newGuardian)
    setForm((f) => ({ ...f, guardianIds: [...f.guardianIds, newGuardian.id] }))
    setNewGuardian(emptyGuardian())
    setGuardianModal(false)
    toast('Responsável cadastrado e vinculado ao aluno.')
  }

  const activeClasses = db.classes.filter((c) => c.status === 'ativo')

  return (
    <form onSubmit={submit} className="pb-24">
      <SectionTitle
        title={isNew ? 'Novo aluno' : `Editar aluno`}
        description={isNew ? 'Preencha os dados para realizar a matrícula.' : `Atualizando o cadastro de ${existing?.name}.`}
        action={
          <Button type="button" variant="outline" onClick={() => navigate(isNew ? '/alunos' : `/alunos/${form.id}`)}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
        }
      />

      {minor && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sky-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-xs">
            <p className="font-semibold">Aluno menor de idade</p>
            <p className="mt-0.5 text-sky-800/80">É obrigatório vincular ao menos um responsável legal. Você pode cadastrar um novo responsável diretamente nesta tela.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader title="Dados pessoais" subtitle="Informações de identificação do aluno" />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-6">
              <div className="sm:col-span-6">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-100 to-brand-200 text-xl font-semibold text-brand-800 ring-1 ring-brand-200">
                      {form.photo ? <img src={form.photo} alt="Foto do aluno" className="h-full w-full object-cover" /> : form.name ? form.name.slice(0, 2).toUpperCase() : <Camera className="h-6 w-6" />}
                    </div>
                    {form.photo && (
                      <button
                        type="button"
                        onClick={() => set('photo', '')}
                        className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow"
                        title="Remover foto"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <div>
                    <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                      <Camera className="h-3.5 w-3.5" /> {form.photo ? 'Trocar foto' : 'Adicionar foto'}
                    </Button>
                    <p className="mt-1.5 text-[11px] text-stone-400">JPG ou PNG, até 2,5 MB. A foto aparece na carteirinha.</p>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handlePhoto(e.target.files?.[0])} />
                  </div>
                </div>
              </div>

              <Field label="Nome completo" required className="sm:col-span-4" htmlFor="name">
                <Input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Ex.: João Pedro da Silva" />
                {errors.name && <p className="text-[11px] font-medium text-red-600">{errors.name}</p>}
              </Field>
              <Field label="Data de nascimento" required className="sm:col-span-2" htmlFor="birth">
                <Input id="birth" type="date" value={form.birthDate} max={todayISO()} onChange={(e) => set('birthDate', e.target.value)} />
                {errors.birthDate && <p className="text-[11px] font-medium text-red-600">{errors.birthDate}</p>}
              </Field>
              <Field label="Sexo" className="sm:col-span-2">
                <Select value={form.gender} onChange={(e) => set('gender', e.target.value as Student['gender'])}>
                  <option value="">Não informado</option>
                  <option value="M">Masculino</option>
                  <option value="F">Feminino</option>
                  <option value="O">Outro</option>
                </Select>
              </Field>
              <Field label="CPF" className="sm:col-span-2">
                <Input value={form.cpf} onChange={(e) => set('cpf', maskCPF(e.target.value))} placeholder="000.000.000-00" />
              </Field>
              <Field label="RG" className="sm:col-span-2">
                <Input value={form.rg} onChange={(e) => set('rg', e.target.value)} placeholder="00.000.000-0" />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Contato e endereço" subtitle="Como falar com o aluno ou responsável" />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Telefone / WhatsApp">
                <Input value={form.phone} onChange={(e) => set('phone', maskPhone(e.target.value))} placeholder="(11) 90000-0000" />
              </Field>
              <Field label="E-mail">
                <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="aluno@email.com" />
              </Field>
              <Field label="Endereço" className="sm:col-span-2">
                <Input value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Rua, número, bairro" />
              </Field>
              <Field label="Cidade / UF">
                <Input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="São Paulo — SP" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Contato de emergência">
                  <Input value={form.emergencyContact} onChange={(e) => set('emergencyContact', e.target.value)} placeholder="Nome" />
                </Field>
                <Field label="Telefone de emergência">
                  <Input value={form.emergencyPhone} onChange={(e) => set('emergencyPhone', maskPhone(e.target.value))} placeholder="(11) 90000-0000" />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Saúde e observações" subtitle="Informações importantes para as aulas" />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Restrições de saúde / alergias" hint="Ex.: asma, lesões, alergias, medicações.">
                <Textarea value={form.healthNotes} onChange={(e) => set('healthNotes', e.target.value)} placeholder="Nenhuma restrição informada" />
              </Field>
              <Field label="Observações gerais" hint="Notas internas da academia.">
                <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Informações adicionais sobre o aluno" />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Matrícula e plano" subtitle="Vínculo do aluno com a academia" />
            <div className="grid grid-cols-1 gap-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Matrícula">
                  <Input value={form.matricula} onChange={(e) => set('matricula', e.target.value)} />
                </Field>
                <Field label="Status">
                  <Select value={form.status} onChange={(e) => set('status', e.target.value as StudentStatus)}>
                    <option value="ativo">Ativo</option>
                    <option value="experimental">Experimental</option>
                    <option value="trancado">Trancado</option>
                    <option value="inativo">Inativo</option>
                  </Select>
                </Field>
              </div>
              <Field label="Data de ingresso">
                <Input type="date" value={form.joinDate} onChange={(e) => set('joinDate', e.target.value)} />
              </Field>
              <Field label="Plano" required={form.status === 'ativo'} htmlFor="plan">
                <Select id="plan" value={form.planId} onChange={(e) => set('planId', e.target.value)}>
                  <option value="">Sem plano</option>
                  {db.plans.filter((p) => p.active).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {brl(p.price)}
                    </option>
                  ))}
                </Select>
                {errors.planId && <p className="text-[11px] font-medium text-red-600">{errors.planId}</p>}
                {plan && <p className="text-[11px] text-stone-400">{plan.description}</p>}
              </Field>
              <Field label="Graduação / corda">
                <Select value={form.belt} onChange={(e) => set('belt', e.target.value)}>
                  {BELTS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </Select>
              </Field>
              {isNew && form.status !== 'inativo' && plan && (
                <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                  <Switch checked={generateBill} onChange={setGenerateBill} label="Gerar primeira mensalidade" />
                  <p className="mt-1 pl-11 text-[11px] text-brand-700/80">
                    {brl(plan.price)} com vencimento no dia {Math.min(28, Number(form.joinDate.split('-')[2]) || 10)} deste mês.
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Turmas" subtitle={`${form.classIds.length} turma(s) selecionada(s)`} />
            <div className="max-h-72 space-y-2 overflow-y-auto p-4">
              {activeClasses.length === 0 && <p className="text-xs text-stone-500">Nenhuma turma cadastrada ainda.</p>}
              {activeClasses.map((c) => {
                const checked = form.classIds.includes(c.id)
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                      checked ? 'border-brand-300 bg-brand-50/60' : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleClass(c.id)} className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{c.name}</p>
                      <p className="text-[11px] text-stone-500">
                        {c.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(' · ')} · {c.startTime}–{c.endTime}
                      </p>
                    </div>
                  </label>
                )
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Responsáveis"
              subtitle={minor ? 'Obrigatório para menores de idade' : 'Opcional para maiores'}
              action={
                <Button type="button" size="sm" variant="secondary" onClick={() => setGuardianModal(true)}>
                  <UserPlus className="h-3.5 w-3.5" /> Novo
                </Button>
              }
            />
            <div className="space-y-2 p-4">
              {db.guardians.length === 0 && <p className="text-xs text-stone-500">Nenhum responsável cadastrado.</p>}
              {db.guardians.map((g) => {
                const checked = form.guardianIds.includes(g.id)
                return (
                  <label
                    key={g.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                      checked ? 'border-brand-300 bg-brand-50/60' : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleGuardian(g.id)} className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{g.name}</p>
                      <p className="text-[11px] text-stone-500">
                        {g.relationship} · {g.phone}
                      </p>
                    </div>
                    {checked && <Check className="h-4 w-4 text-brand-600" />}
                  </label>
                )
              })}
              {errors.guardians && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600">{errors.guardians}</p>}
            </div>
          </Card>
        </div>
      </div>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <p className="hidden text-xs text-stone-500 sm:block">
            {isNew ? 'Novo cadastro' : 'Editando cadastro'} {form.name && `· ${form.name}`}
          </p>
          <div className="flex flex-1 justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => navigate(isNew ? '/alunos' : `/alunos/${form.id}`)}>
              Cancelar
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" /> {isNew ? 'Cadastrar aluno' : 'Salvar alterações'}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={guardianModal}
        onClose={() => setGuardianModal(false)}
        title="Novo responsável"
        description="Cadastre o responsável legal e vincule ao aluno automaticamente."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setGuardianModal(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={saveGuardian}>
              <Plus className="h-4 w-4" /> Cadastrar responsável
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome completo" required className="sm:col-span-2">
            <Input value={newGuardian.name} onChange={(e) => setNewGuardian({ ...newGuardian, name: e.target.value })} placeholder="Nome do responsável" />
          </Field>
          <Field label="Parentesco">
            <Select value={newGuardian.relationship} onChange={(e) => setNewGuardian({ ...newGuardian, relationship: e.target.value })}>
              <option>Mãe</option>
              <option>Pai</option>
              <option>Avó/Avô</option>
              <option>Tio/Tia</option>
              <option>Irmão(ã) maior</option>
              <option>Outro</option>
            </Select>
          </Field>
          <Field label="CPF">
            <Input value={newGuardian.cpf} onChange={(e) => setNewGuardian({ ...newGuardian, cpf: maskCPF(e.target.value) })} placeholder="000.000.000-00" />
          </Field>
          <Field label="Telefone / WhatsApp">
            <Input value={newGuardian.phone} onChange={(e) => setNewGuardian({ ...newGuardian, phone: maskPhone(e.target.value) })} placeholder="(11) 90000-0000" />
          </Field>
          <Field label="E-mail">
            <Input value={newGuardian.email} onChange={(e) => setNewGuardian({ ...newGuardian, email: e.target.value })} placeholder="responsavel@email.com" />
          </Field>
          <Field label="Endereço" className="sm:col-span-2">
            <Input value={newGuardian.address} onChange={(e) => setNewGuardian({ ...newGuardian, address: e.target.value })} placeholder="Rua, número, bairro" />
          </Field>
        </div>
        <div className="mt-3">
          <Badge tone="gold">O responsável ficará disponível para outros alunos</Badge>
        </div>
      </Modal>
    </form>
  )
}
