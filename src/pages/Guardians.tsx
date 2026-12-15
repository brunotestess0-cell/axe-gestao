import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartHandshake, Mail, MapPin, Pencil, Phone, Plus, ShieldAlert, Trash2 } from 'lucide-react'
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
  SearchInput,
  SectionTitle,
  Select,
  TableWrap,
  Td,
  Textarea,
  Th,
  useToast,
} from '../components/ui'
import type { Guardian } from '../lib/types'
import { isMinor, maskCPF, maskPhone, sortByName, todayISO, uid } from '../lib/format'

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

export default function Guardians() {
  const { db, saveItem, removeItem } = useStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<Guardian>(emptyGuardian)
  const [editing, setEditing] = useState(false)
  const [detail, setDetail] = useState<Guardian | null>(null)

  const guardians = sortByName(db.guardians).filter((g) =>
    `${g.name} ${g.phone} ${g.email} ${g.cpf}`.toLowerCase().includes(search.toLowerCase()),
  )

  const linked = (guardianId: string) => db.students.filter((s) => s.guardianIds.includes(guardianId))

  const openNew = () => {
    setForm(emptyGuardian())
    setEditing(false)
    setModal(true)
  }
  const openEdit = (g: Guardian) => {
    setForm(g)
    setEditing(true)
    setModal(true)
  }

  const save = () => {
    if (form.name.trim().length < 3) return toast('Informe o nome completo do responsável.', 'error')
    saveItem('guardians', { ...form, name: form.name.trim() })
    setModal(false)
    toast(editing ? 'Responsável atualizado.' : 'Responsável cadastrado com sucesso.')
  }

  const remove = (g: Guardian) => {
    const students = linked(g.id)
    const orphanMinors = students.filter((s) => isMinor(s.birthDate) && s.guardianIds.length <= 1)
    if (orphanMinors.length > 0) {
      toast(`Não é possível excluir: ${orphanMinors.map((s) => s.name).join(', ')} ficaria(m) sem responsável.`, 'error')
      return
    }
    if (!window.confirm(`Excluir o responsável ${g.name}? Os vínculos com ${students.length} aluno(s) serão removidos.`)) return
    students.forEach((s) => saveItem('students', { ...s, guardianIds: s.guardianIds.filter((id) => id !== g.id) }))
    removeItem('guardians', g.id)
    setDetail(null)
    toast('Responsável excluído.', 'info')
  }

  return (
    <div>
      <SectionTitle
        title="Responsáveis"
        description={`${db.guardians.length} responsável(is) cadastrado(s) · obrigatório para alunos menores de 18 anos`}
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Novo responsável
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome, telefone, e-mail ou CPF..." className="w-full sm:w-96" />
        <Badge tone="blue">
          <ShieldAlert className="h-3 w-3" /> {db.students.filter((s) => isMinor(s.birthDate) && s.status !== 'inativo' && s.guardianIds.length === 0).length} menor(es) sem responsável
        </Badge>
      </div>

      {guardians.length === 0 ? (
        <Card>
          <EmptyState
            icon={<HeartHandshake className="h-5 w-5" />}
            title="Nenhum responsável cadastrado"
            description="Cadastre pais, mães e tutores legais dos alunos menores de idade."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Cadastrar responsável
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <TableWrap>
            <thead>
              <tr>
                <Th>Responsável</Th>
                <Th>Parentesco</Th>
                <Th>Contato</Th>
                <Th>Alunos vinculados</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {guardians.map((g) => {
                const students = linked(g.id)
                return (
                  <tr key={g.id} className="transition hover:bg-stone-50/70">
                    <Td>
                      <button className="flex items-center gap-3 text-left" onClick={() => setDetail(g)}>
                        <Avatar name={g.name} size={38} />
                        <div>
                          <p className="font-medium text-ink hover:text-brand-700">{g.name}</p>
                          <p className="text-[11px] text-stone-400">{g.cpf || 'CPF não informado'}</p>
                        </div>
                      </button>
                    </Td>
                    <Td>
                      <Badge tone="gold">{g.relationship}</Badge>
                    </Td>
                    <Td>
                      <p className="flex items-center gap-1.5 text-xs">
                        <Phone className="h-3 w-3 text-stone-400" /> {g.phone || '—'}
                      </p>
                      {g.email && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-stone-500">
                          <Mail className="h-3 w-3 text-stone-400" /> {g.email}
                        </p>
                      )}
                    </Td>
                    <Td>
                      {students.length === 0 ? (
                        <span className="text-xs text-stone-400">Nenhum aluno</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {students.map((s) => (
                            <Link key={s.id} to={`/alunos/${s.id}`}>
                              <Badge tone="green" className="hover:bg-brand-100">
                                {s.name.split(' ')[0]}
                              </Badge>
                            </Link>
                          ))}
                        </div>
                      )}
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Ver detalhes" onClick={() => setDetail(g)}>
                          <HeartHandshake className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Editar" onClick={() => openEdit(g)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir" className="hover:bg-red-50 hover:text-red-600" onClick={() => remove(g)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </TableWrap>
        </Card>
      )}

      {/* Modal cadastro */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Editar responsável' : 'Novo responsável'}
        description="Dados do responsável legal pelo aluno."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>{editing ? 'Salvar alterações' : 'Cadastrar responsável'}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome completo" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome do responsável" />
          </Field>
          <Field label="Parentesco">
            <Select value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
              <option>Mãe</option>
              <option>Pai</option>
              <option>Avó/Avô</option>
              <option>Tio/Tia</option>
              <option>Irmão(ã) maior</option>
              <option>Tutor(a) legal</option>
              <option>Outro</option>
            </Select>
          </Field>
          <Field label="CPF">
            <Input value={form.cpf} onChange={(e) => setForm({ ...form, cpf: maskCPF(e.target.value) })} placeholder="000.000.000-00" />
          </Field>
          <Field label="Telefone / WhatsApp">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: maskPhone(e.target.value) })} placeholder="(11) 90000-0000" />
          </Field>
          <Field label="E-mail">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="responsavel@email.com" />
          </Field>
          <Field label="Endereço" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Rua, número, bairro, cidade" />
          </Field>
          <Field label="Observações" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Ex.: autorizado a buscar o aluno, responsável financeiro..." className="min-h-[60px]" />
          </Field>
        </div>
      </Modal>

      {/* Modal detalhes */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.name ?? ''}
        description="Ficha do responsável"
        footer={
          <>
            <Button variant="outline" onClick={() => setDetail(null)}>
              Fechar
            </Button>
            {detail && (
              <Button onClick={() => { const g = detail; setDetail(null); openEdit(g) }}>
                <Pencil className="h-4 w-4" /> Editar
              </Button>
            )}
          </>
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={detail.name} size={56} />
              <div>
                <p className="text-sm font-semibold text-ink">{detail.name}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone="gold">{detail.relationship}</Badge>
                  <Badge tone="gray">Desde {detail.createdAt}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-stone-50 p-4 text-xs text-stone-600 sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-stone-400" /> {detail.phone || 'Telefone não informado'}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-stone-400" /> {detail.email || 'E-mail não informado'}
              </p>
              <p className="flex items-center gap-2 sm:col-span-2">
                <MapPin className="h-3.5 w-3.5 text-stone-400" /> {detail.address || 'Endereço não informado'}
              </p>
            </div>
            {detail.notes && <p className="rounded-xl bg-gold-50 p-3 text-xs text-gold-900">{detail.notes}</p>}
            <div>
              <p className="mb-2 text-xs font-semibold text-stone-600">Alunos vinculados</p>
              {linked(detail.id).length === 0 ? (
                <p className="text-xs text-stone-400">Nenhum aluno vinculado.</p>
              ) : (
                <ul className="space-y-1.5">
                  {linked(detail.id).map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/alunos/${s.id}`}
                        onClick={() => setDetail(null)}
                        className="flex items-center gap-3 rounded-xl border border-stone-200 p-2.5 transition hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <Avatar name={s.name} photo={s.photo} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{s.name}</p>
                          <p className="text-[11px] text-stone-500">{s.matricula}</p>
                        </div>
                        {isMinor(s.birthDate) && <Badge tone="blue">menor</Badge>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
