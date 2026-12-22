import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Gift, Lock, Pencil, Plus, Search, Target, Trash2, TrendingUp, Users, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Field, Input, SectionTitle, Select, TableWrap, Td, Textarea, Th, useToast } from '../components/ui'
import ContributionCampaignModal, { type CampaignValues } from '../components/ContributionCampaignModal'
import {
  campaignDisplayStatus,
  campaignRaised,
  CONTRIBUTION_CATEGORY_LABEL,
  deadlineLabel,
  DONOR_TYPE_LABEL,
  DONOR_TYPES,
  donationsOfCampaign,
  isCampaignOpen,
  progressPercent,
  uniqueDonors,
} from '../lib/contributions'
import { brl, fmtDate, sortByName, todayISO, uid } from '../lib/format'
import { PAYMENT_METHOD_LABEL, type Contribution, type DonorType, type PaymentMethod } from '../lib/types'

const donorTone: Record<DonorType, 'blue' | 'purple' | 'amber' | 'gold' | 'gray'> = {
  aluno: 'blue',
  professor: 'purple',
  responsavel: 'amber',
  patrocinio: 'gold',
  anonimo: 'gray',
  terceiro: 'gray',
}

const newDonationForm = () => ({
  donorType: 'aluno' as DonorType,
  donorId: '',
  donorNameManual: '',
  amount: '',
  date: todayISO(),
  method: 'pix' as PaymentMethod | '',
  notes: '',
})

export default function ContributionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db, saveItem, removeItem } = useStore()
  const toast = useToast()

  const campaign = db.contributionCampaigns.find((c) => c.id === id)
  const [search, setSearch] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState(newDonationForm)
  const [editingDonation, setEditingDonation] = useState<Contribution | null>(null)

  const students = useMemo(() => sortByName(db.students), [db.students])
  const teachers = useMemo(() => sortByName(db.teachers), [db.teachers])
  const guardians = useMemo(() => sortByName(db.guardians), [db.guardians])

  if (!campaign) {
    return (
      <div>
        <SectionTitle title="Contribuições" description="Campanha não encontrada." action={<Button variant="outline" onClick={() => navigate('/contribuicoes')}><ArrowLeft className="h-4 w-4" /> Voltar</Button>} />
        <Card>
          <EmptyState icon={<Gift className="h-6 w-6" />} title="Campanha não encontrada" description="Ela pode ter sido excluída. Volte para a lista de campanhas." action={<Button onClick={() => navigate('/contribuicoes')}>Ver campanhas</Button>} />
        </Card>
      </div>
    )
  }

  const allDonations = donationsOfCampaign(db, campaign.id)
  const raised = campaignRaised(db, campaign.id)
  const percent = progressPercent(campaign, raised)
  const displayStatus = campaignDisplayStatus(campaign, raised)
  const open = isCampaignOpen(campaign)
  const filteredDonations = allDonations.filter((d) => !search.trim() || d.donorName.toLowerCase().includes(search.trim().toLowerCase()))

  const resetForm = () => {
    setForm(newDonationForm())
    setEditingDonation(null)
  }

  const changeDonorType = (type: DonorType) => {
    const firstId =
      type === 'aluno' ? students[0]?.id ?? '' : type === 'professor' ? teachers[0]?.id ?? '' : type === 'responsavel' ? guardians[0]?.id ?? '' : ''
    setForm((f) => ({ ...f, donorType: type, donorId: firstId, donorNameManual: '' }))
  }

  const startEditDonation = (d: Contribution) => {
    if (!open) return toast('Campanha encerrada: reabra para editar contribuições.', 'error')
    setEditingDonation(d)
    setForm({
      donorType: d.donorType,
      donorId: d.donorId ?? '',
      donorNameManual: ['patrocinio', 'terceiro'].includes(d.donorType) ? d.donorName : '',
      amount: String(d.amount),
      date: d.date || todayISO(),
      method: d.method,
      notes: d.notes ?? '',
    })
  }

  const submitDonation = () => {
    if (!open) return toast('Esta campanha não está recebendo contribuições no momento.', 'error')
    const amount = Number(form.amount.replace(',', '.'))
    if (!amount || amount <= 0) return toast('Informe um valor válido maior que zero.', 'error')
    if (!form.date) return toast('Informe a data da contribuição.', 'error')

    let donorId = ''
    let donorName = ''
    if (form.donorType === 'aluno') {
      const s = students.find((x) => x.id === form.donorId) ?? students[0]
      if (!s) return toast('Cadastre um aluno antes de registrar a contribuição.', 'error')
      donorId = s.id
      donorName = s.name
    } else if (form.donorType === 'professor') {
      const t = teachers.find((x) => x.id === form.donorId) ?? teachers[0]
      if (!t) return toast('Cadastre um professor antes de registrar a contribuição.', 'error')
      donorId = t.id
      donorName = t.name
    } else if (form.donorType === 'responsavel') {
      const g = guardians.find((x) => x.id === form.donorId) ?? guardians[0]
      if (!g) return toast('Cadastre um responsável antes de registrar a contribuição.', 'error')
      donorId = g.id
      donorName = g.name
    } else if (form.donorType === 'anonimo') {
      donorName = 'Anônimo'
    } else {
      donorName = form.donorNameManual.trim()
      if (donorName.length < 2) {
        return toast(
          form.donorType === 'patrocinio' ? 'Informe o nome do patrocinador/empresa.' : 'Informe o nome do doador.',
          'error',
        )
      }
    }

    const base: Contribution = {
      id: editingDonation?.id ?? uid('don-'),
      campaignId: campaign.id,
      donorType: form.donorType,
      donorId,
      donorName,
      amount,
      date: form.date,
      method: form.method,
      notes: form.notes.trim(),
      createdAt: editingDonation?.createdAt ?? todayISO(),
    }
    saveItem('donations', base)
    toast(editingDonation ? 'Contribuição atualizada.' : `Contribuição de ${brl(amount)} registrada. Obrigado!`)
    resetForm()
  }

  const handleCampaignSave = (values: CampaignValues) => {
    saveItem('contributionCampaigns', { ...campaign, ...values })
    setEditOpen(false)
    toast('Campanha atualizada.')
  }

  const toggleCampaignStatus = () => {
    const next = campaign.status === 'aberta' ? 'encerrada' : 'aberta'
    saveItem('contributionCampaigns', { ...campaign, status: next })
    toast(next === 'aberta' ? 'Campanha reaberta.' : 'Campanha encerrada.', 'info')
  }

  const removeDonation = (d: Contribution) => {
    if (!open) return toast('Campanha encerrada: reabra para excluir contribuições.', 'error')
    if (!window.confirm(`Excluir a contribuição de ${d.donorName} (${brl(d.amount)})?`)) return
    removeItem('donations', d.id)
    if (editingDonation?.id === d.id) resetForm()
    toast('Contribuição excluída.', 'info')
  }

  const statusMeta =
    displayStatus === 'aberta'
      ? { label: 'Aberta', tone: 'green' as const }
      : displayStatus === 'meta-atingida'
        ? { label: 'Meta atingida', tone: 'gold' as const }
        : displayStatus === 'prazo-vencido'
          ? { label: 'Prazo vencido', tone: 'red' as const }
          : { label: 'Encerrada', tone: 'gray' as const }

  return (
    <div>
      <SectionTitle
        title={campaign.title}
        description="Campanha de contribuição"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/contribuicoes')}>
              <ArrowLeft className="h-4 w-4" /> Campanhas
            </Button>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Editar campanha
            </Button>
          </div>
        }
      />

      <Card className="mb-4 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="gold">{CONTRIBUTION_CATEGORY_LABEL[campaign.category]}</Badge>
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-stone-500">
            <CalendarDays className="h-4 w-4 text-stone-400" />
            <span className={displayStatus === 'prazo-vencido' ? 'font-medium text-red-600' : ''}>
              {deadlineLabel(campaign)} · até {fmtDate(campaign.deadline)}
            </span>
          </span>
        </div>

        {campaign.description && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-600">{campaign.description}</p>}

        <div className="mt-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <p className="text-2xl font-semibold tracking-tight text-brand-800">
              {brl(raised)} <span className="text-sm font-normal text-stone-400">arrecadados de {brl(campaign.goalAmount)}</span>
            </p>
            <p className="text-sm font-medium text-ink">{percent}%</p>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-stone-100">
            <div className={`h-full rounded-full transition-all ${percent >= 100 ? 'bg-gold-400' : 'bg-brand-600'}`} style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-stone-500">
            Faltam {brl(Math.max(0, campaign.goalAmount - raised))} para a meta · {uniqueDonors(allDonations)} doador(es) · {allDonations.length} contribuição(ões)
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
          <Button variant="outline" size="sm" onClick={toggleCampaignStatus}>
            {campaign.status === 'aberta' ? 'Encerrar campanha' : 'Reabrir campanha'}
          </Button>
          {!open && displayStatus === 'prazo-vencido' && (
            <span className="inline-flex items-center text-xs text-stone-500">
              <Lock className="mr-1 h-3.5 w-3.5" /> Para receber novas contribuições, edite o prazo da campanha.
            </span>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit">
          <CardHeader
            title={editingDonation ? 'Editar contribuição' : 'Registrar contribuição'}
            subtitle={open ? 'Quem doou, quanto e quando?' : 'Campanha não está recebendo contribuições'}
          />
          {!open ? (
            <div className="p-5">
              <p className="flex items-start gap-2 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                {campaign.status === 'encerrada'
                  ? 'Esta campanha está encerrada. Reabra-a para registrar novas contribuições.'
                  : 'O prazo desta campanha já venceu. Edite a campanha para definir um novo prazo.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 p-5">
              <Field label="Tipo de doador" required htmlFor="don-type">
                <Select id="don-type" value={form.donorType} onChange={(e) => changeDonorType(e.target.value as DonorType)}>
                  {DONOR_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {DONOR_TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
              </Field>

              {form.donorType === 'aluno' && (
                <Field label="Aluno (do sistema)" required htmlFor="don-student">
                  <Select id="don-student" value={form.donorId} onChange={(e) => setForm((f) => ({ ...f, donorId: e.target.value }))}>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {s.matricula}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {form.donorType === 'professor' && (
                <Field label="Professor (do sistema)" required htmlFor="don-teacher">
                  <Select id="don-teacher" value={form.donorId} onChange={(e) => setForm((f) => ({ ...f, donorId: e.target.value }))}>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nickname ? `${t.nickname} — ${t.name}` : t.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {form.donorType === 'responsavel' && (
                <Field label="Responsável (do sistema)" required htmlFor="don-guardian">
                  <Select id="don-guardian" value={form.donorId} onChange={(e) => setForm((f) => ({ ...f, donorId: e.target.value }))}>
                    {guardians.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} — {g.relationship}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {form.donorType === 'patrocinio' && (
                <Field label="Patrocinador / empresa" required htmlFor="don-sponsor" hint="Registro manual: informe apenas o nome do patrocinador.">
                  <Input id="don-sponsor" value={form.donorNameManual} onChange={(e) => setForm((f) => ({ ...f, donorNameManual: e.target.value }))} placeholder="Nome da empresa/patrocinador" />
                </Field>
              )}

              {form.donorType === 'terceiro' && (
                <Field label="Nome do doador" required htmlFor="don-third" hint="Registro manual para quem não está no sistema: informe apenas o nome.">
                  <Input id="don-third" value={form.donorNameManual} onChange={(e) => setForm((f) => ({ ...f, donorNameManual: e.target.value }))} placeholder="Nome completo do doador" />
                </Field>
              )}

              {form.donorType === 'anonimo' && (
                <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-xs leading-relaxed text-stone-500">
                  A contribuição será registrada como <strong>Anônimo</strong> (sem nome do doador).
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Field label="Valor (R$)" required htmlFor="don-amount">
                  <Input id="don-amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} placeholder="Ex.: 150" />
                </Field>
                <Field label="Data" required htmlFor="don-date">
                  <Input id="don-date" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                </Field>
              </div>

              <Field label="Forma de pagamento" htmlFor="don-method">
                <Select id="don-method" value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value as PaymentMethod | '' }))}>
                  <option value="">Não informado</option>
                  {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABEL[m]}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Observações" htmlFor="don-notes">
                <Textarea id="don-notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Observação opcional..." rows={2} />
              </Field>

              <div className="flex gap-2">
                <Button className="flex-1" onClick={submitDonation}>
                  <Plus className="h-4 w-4" /> {editingDonation ? 'Salvar contribuição' : 'Registrar contribuição'}
                </Button>
                {editingDonation && (
                  <Button variant="outline" onClick={resetForm}>
                    <X className="h-4 w-4" /> Cancelar
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Contribuições recebidas"
            subtitle={`${allDonations.length} registro(s) · ${brl(raised)} arrecadados`}
            action={
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar doador..." className="pl-9" />
              </div>
            }
          />
          {filteredDonations.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-6 w-6" />}
              title="Nenhuma contribuição ainda"
              description={allDonations.length === 0 ? 'Registre a primeira doação ao lado e acompanhe a meta crescer.' : 'Nenhum doador encontrado para esta busca.'}
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Doador</Th>
                  <Th>Tipo</Th>
                  <Th>Data</Th>
                  <Th>Forma</Th>
                  <Th>Valor</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </thead>
              <tbody>
                {filteredDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50/70">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={d.donorName} size={32} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{d.donorName}</p>
                          {d.notes && <p className="truncate text-[11px] text-stone-400">{d.notes}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={donorTone[d.donorType]}>{DONOR_TYPE_LABEL[d.donorType]}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{fmtDate(d.date)}</Td>
                    <Td className="text-xs">{d.method ? PAYMENT_METHOD_LABEL[d.method] : '—'}</Td>
                    <Td className="whitespace-nowrap font-semibold text-brand-800">{brl(d.amount)}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Editar contribuição" disabled={!open} onClick={() => startEditDonation(d)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir contribuição" disabled={!open} className="hover:bg-red-50 hover:text-red-600" onClick={() => removeDonation(d)}>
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
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-stone-400">
        <Target className="h-3.5 w-3.5" /> Meta: {brl(campaign.goalAmount)} · Criada em {fmtDate(campaign.createdAt)}
      </p>

      <ContributionCampaignModal open={editOpen} onClose={() => setEditOpen(false)} campaign={campaign} onSave={handleCampaignSave} />
    </div>
  )
}
