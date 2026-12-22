import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CalendarDays, Eye, Gift, Pencil, Plus, Target, Trash2, TrendingUp, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import { Badge, Button, Card, EmptyState, SearchInput, SectionTitle, Select, StatCard, useToast } from '../components/ui'
import ContributionCampaignModal, { type CampaignValues } from '../components/ContributionCampaignModal'
import {
  campaignDisplayStatus,
  campaignRaised,
  CONTRIBUTION_CATEGORY_LABEL,
  deadlineLabel,
  donationsOfCampaign,
  progressPercent,
  uniqueDonors,
  type CampaignDisplayStatus,
} from '../lib/contributions'
import { brl, fmtDate, todayISO, uid } from '../lib/format'
import { isContributionsTablesMissing } from '../lib/storage'
import type { ContributionCampaign } from '../lib/types'

const statusBadge: Record<CampaignDisplayStatus, { label: string; tone: 'green' | 'gold' | 'red' | 'gray' }> = {
  aberta: { label: 'Aberta', tone: 'green' },
  'meta-atingida': { label: 'Meta atingida', tone: 'gold' },
  'prazo-vencido': { label: 'Prazo vencido', tone: 'red' },
  encerrada: { label: 'Encerrada', tone: 'gray' },
}

export default function Contributions() {
  const navigate = useNavigate()
  const { db, mode, saveItem, removeItem } = useStore()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todas' | 'aberta' | 'encerrada'>('todas')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ContributionCampaign | null>(null)

  const tablesMissing = mode === 'supabase' && isContributionsTablesMissing()

  const campaigns = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...db.contributionCampaigns]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((c) => {
        const matchesSearch =
          !q || `${c.title} ${c.description} ${CONTRIBUTION_CATEGORY_LABEL[c.category]}`.toLowerCase().includes(q)
        const matchesStatus = statusFilter === 'todas' || c.status === statusFilter
        return matchesSearch && matchesStatus
      })
  }, [db.contributionCampaigns, search, statusFilter])

  const totalRaised = db.donations.reduce((acc, d) => acc + Number(d.amount || 0), 0)
  const openCampaigns = db.contributionCampaigns.filter((c) => c.status === 'aberta')
  const openGoal = openCampaigns.reduce((acc, c) => acc + Number(c.goalAmount || 0), 0)

  const openNew = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (c: ContributionCampaign) => {
    setEditing(c)
    setModalOpen(true)
  }

  const handleSave = (values: CampaignValues) => {
    if (editing) {
      saveItem('contributionCampaigns', { ...editing, ...values })
      toast('Campanha atualizada com sucesso.')
    } else {
      saveItem('contributionCampaigns', { id: uid('camp-'), ...values, createdAt: todayISO() })
      toast('Campanha criada! Já pode receber contribuições.')
    }
    setModalOpen(false)
    setEditing(null)
  }

  const remove = (c: ContributionCampaign) => {
    const linked = donationsOfCampaign(db, c.id)
    if (linked.length > 0) {
      toast(`Não é possível excluir: ${c.title} já recebeu ${linked.length} contribuição(ões) totalizando ${brl(linked.reduce((a, d) => a + Number(d.amount || 0), 0))}.`, 'error')
      return
    }
    if (!window.confirm(`Excluir a campanha "${c.title}"?`)) return
    removeItem('contributionCampaigns', c.id)
    toast('Campanha excluída.', 'info')
  }

  return (
    <div>
      <SectionTitle
        title="Contribuições"
        description="Campanhas de arrecadação para batizado, troca de corda, viagens, ações sociais e mais — com meta, prazo e registro de doadores."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Nova campanha
          </Button>
        }
      />

      {tablesMissing && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Tabelas de contribuições ainda não criadas no Supabase.</strong> Execute o script{' '}
            <code className="rounded bg-white/70 px-1 py-0.5 font-mono">supabase/contribuicoes-module.sql</code> no SQL Editor do seu
            projeto Supabase e recarregue a página. Até lá, os salvamentos destas campanhas não serão persistidos na nuvem.
          </span>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Campanhas abertas" value={openCampaigns.length} icon={<Gift className="h-5 w-5" />} tone="green" />
        <StatCard label="Total arrecadado" value={brl(totalRaised)} icon={<TrendingUp className="h-5 w-5" />} tone="blue" />
        <StatCard label="Meta das abertas" value={brl(openGoal)} icon={<Target className="h-5 w-5" />} tone="gold" />
        <StatCard label="Doadores" value={uniqueDonors(db.donations)} icon={<Users className="h-5 w-5" />} tone="purple" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar campanha por motivo..." className="w-full sm:w-80" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'todas' | 'aberta' | 'encerrada')} className="w-full sm:w-44">
          <option value="todas">Todas</option>
          <option value="aberta">Abertas</option>
          <option value="encerrada">Encerradas</option>
        </Select>
        <span className="ml-auto text-xs text-stone-400">
          {campaigns.length} de {db.contributionCampaigns.length} campanha(s)
        </span>
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Gift className="h-6 w-6" />}
            title="Nenhuma campanha encontrada"
            description={
              db.contributionCampaigns.length === 0
                ? 'Crie a primeira campanha (batizado, troca de corda, viagem...) e comece a registrar as contribuições.'
                : 'Ajuste a busca ou o filtro e tente novamente.'
            }
            action={
              <Button onClick={openNew} size="sm">
                <Plus className="h-4 w-4" /> Nova campanha
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((c) => {
            const raised = campaignRaised(db, c.id)
            const percent = progressPercent(c, raised)
            const status = campaignDisplayStatus(c, raised)
            const badge = statusBadge[status]
            const donorCount = uniqueDonors(donationsOfCampaign(db, c.id))
            return (
              <Card key={c.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="gold">{CONTRIBUTION_CATEGORY_LABEL[c.category]}</Badge>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  {percent >= 100 && <Badge tone="green">Meta atingida</Badge>}
                </div>
                <button onClick={() => navigate(`/contribuicoes/${c.id}`)} className="mt-2.5 text-left">
                  <p className="text-sm font-semibold text-ink hover:text-brand-700">{c.title}</p>
                </button>
                {c.description && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">{c.description}</p>}

                <div className="mt-4">
                  <div className="flex items-end justify-between text-xs">
                    <span className="font-semibold text-brand-800">{brl(raised)}</span>
                    <span className="text-stone-400">de {brl(c.goalAmount)}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all ${percent >= 100 ? 'bg-gold-400' : status === 'prazo-vencido' || status === 'encerrada' ? 'bg-stone-300' : 'bg-brand-600'}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {percent}% arrecadado · faltam {brl(Math.max(0, c.goalAmount - raised))}
                  </p>
                </div>

                <div className="mt-3 space-y-1 text-xs text-stone-500">
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-stone-400" />
                    <span className={status === 'prazo-vencido' ? 'font-medium text-red-600' : ''}>
                      {deadlineLabel(c)} · até {fmtDate(c.deadline)}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-stone-400" />
                    {donorCount} doador(es) · {donationsOfCampaign(db, c.id).length} contribuição(ões)
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-stone-100 pt-3.5">
                  <Button size="sm" className="flex-1" onClick={() => navigate(`/contribuicoes/${c.id}`)}>
                    <Eye className="h-4 w-4" /> Ver campanha
                  </Button>
                  <Button variant="outline" size="icon" title="Editar campanha" onClick={() => openEdit(c)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" title="Excluir campanha" className="hover:bg-red-50 hover:text-red-600" onClick={() => remove(c)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ContributionCampaignModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        campaign={editing}
        onSave={handleSave}
      />
    </div>
  )
}
