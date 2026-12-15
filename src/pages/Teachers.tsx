import { useState } from 'react'
import { Mail, Pencil, Phone, Plus, Search, Trash2, UserRound, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  SearchInput,
  SectionTitle,
  Select,
  Textarea,
  useToast,
} from '../components/ui'
import { BELTS, type PersonStatus, type Teacher } from '../lib/types'
import { maskPhone, sortByName, todayISO, uid } from '../lib/format'

const emptyTeacher = (): Teacher => ({
  id: uid('t'),
  name: '',
  nickname: '',
  phone: '',
  email: '',
  belt: 'Corda Verde',
  bio: '',
  status: 'ativo',
  createdAt: todayISO(),
})

export default function Teachers() {
  const { db, saveItem, removeItem } = useStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState<Teacher>(emptyTeacher)
  const [editing, setEditing] = useState(false)

  const teachers = sortByName(db.teachers).filter((t) => `${t.name} ${t.nickname}`.toLowerCase().includes(search.toLowerCase()))

  const openNew = () => {
    setForm(emptyTeacher())
    setEditing(false)
    setModal(true)
  }
  const openEdit = (t: Teacher) => {
    setForm(t)
    setEditing(true)
    setModal(true)
  }

  const save = () => {
    if (form.name.trim().length < 3) {
      toast('Informe o nome completo do professor.', 'error')
      return
    }
    saveItem('teachers', { ...form, name: form.name.trim(), nickname: form.nickname.trim() })
    setModal(false)
    toast(editing ? 'Professor atualizado.' : 'Professor cadastrado com sucesso.')
  }

  const remove = (t: Teacher) => {
    const linked = db.classes.filter((c) => c.teacherId === t.id)
    if (linked.length > 0) {
      toast(`Não é possível excluir: ${t.nickname || t.name} é responsável por ${linked.length} turma(s).`, 'error')
      return
    }
    if (!window.confirm(`Excluir o professor ${t.name}?`)) return
    removeItem('teachers', t.id)
    toast('Professor excluído.', 'info')
  }

  return (
    <div>
      <SectionTitle
        title="Professores"
        description={`${db.teachers.length} professor(es) · ${db.teachers.filter((t) => t.status === 'ativo').length} ativo(s)`}
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Novo professor
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar professor..." className="w-full sm:w-72" />
      </div>

      {teachers.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserRound className="h-5 w-5" />}
            title="Nenhum professor cadastrado"
            description="Cadastre os mestres, contramestres e professores da academia."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Cadastrar professor
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teachers.map((t) => {
            const classes = db.classes.filter((c) => c.teacherId === t.id)
            return (
              <Card key={t.id} className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={t.name} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-ink">{t.nickname || t.name}</p>
                      <Badge tone={t.status === 'ativo' ? 'green' : 'gray'}>{t.status}</Badge>
                    </div>
                    <p className="truncate text-xs text-stone-500">{t.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <Badge tone="gold">{t.belt}</Badge>
                      <Badge tone="gray">{classes.length} turma(s)</Badge>
                    </div>
                  </div>
                </div>

                {t.bio && <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-stone-500">{t.bio}</p>}

                <div className="mt-3 space-y-1 text-xs text-stone-600">
                  {t.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-stone-400" /> {t.phone}
                    </p>
                  )}
                  {t.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-stone-400" /> {t.email}
                    </p>
                  )}
                </div>

                {classes.length > 0 && (
                  <div className="mt-3 rounded-xl bg-stone-50 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                      <Users className="h-3 w-3" /> Turmas
                    </p>
                    <p className="text-[11px] text-stone-600">{classes.map((c) => c.name).join(' · ')}</p>
                  </div>
                )}

                <div className="mt-4 flex justify-end gap-2 border-t border-stone-100 pt-3">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => remove(t)}>
                    <Trash2 className="h-3.5 w-3.5" /> Excluir
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Editar professor' : 'Novo professor'}
        description="Dados do mestre, contramestre ou professor de capoeira."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(false)}>
              Cancelar
            </Button>
            <Button onClick={save}>{editing ? 'Salvar alterações' : 'Cadastrar professor'}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome completo" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Carlos Eduardo da Silva" />
          </Field>
          <Field label="Apelido / alcunha" hint="Como é conhecido na roda.">
            <Input value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder="Ex.: Mestre Ginga" />
          </Field>
          <Field label="Graduação">
            <Select value={form.belt} onChange={(e) => setForm({ ...form, belt: e.target.value })}>
              {BELTS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Telefone / WhatsApp">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: maskPhone(e.target.value) })} placeholder="(11) 90000-0000" />
          </Field>
          <Field label="E-mail">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="professor@email.com" />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PersonStatus })}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </Select>
          </Field>
          <Field label="Biografia / especialidades" className="sm:col-span-2">
            <Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Formação, instrumentos, tempo de capoeira..." />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
