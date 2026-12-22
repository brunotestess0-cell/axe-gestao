import type { Contribution, ContributionCampaign, ContributionCategory, DB, DonorType } from './types'
import { todayISO } from './format'

export const CONTRIBUTION_CATEGORY_LABEL: Record<ContributionCategory, string> = {
  batizado: 'Batizado',
  'troca-corda': 'Troca de corda',
  reuniao: 'Reunião',
  'data-comemorativa': 'Data comemorativa',
  viagem: 'Viagem',
  roupa: 'Roupa / indumentária',
  'acao-social': 'Ação social',
  outro: 'Outro',
}

export const CONTRIBUTION_CATEGORIES = Object.keys(CONTRIBUTION_CATEGORY_LABEL) as ContributionCategory[]

export const DONOR_TYPE_LABEL: Record<DonorType, string> = {
  aluno: 'Aluno',
  professor: 'Professor',
  responsavel: 'Responsável',
  patrocinio: 'Patrocínio',
  anonimo: 'Anônimo',
  terceiro: 'Terceiro (manual)',
}

export const DONOR_TYPES = Object.keys(DONOR_TYPE_LABEL) as DonorType[]

export const donationsOfCampaign = (db: DB, campaignId: string): Contribution[] =>
  db.donations
    .filter((d) => d.campaignId === campaignId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

export const campaignRaised = (db: DB, campaignId: string): number =>
  db.donations.filter((d) => d.campaignId === campaignId).reduce((acc, d) => acc + Number(d.amount || 0), 0)

export const progressPercent = (campaign: ContributionCampaign, raised: number): number => {
  if (!campaign.goalAmount || campaign.goalAmount <= 0) return 0
  return Math.min(100, Math.round((raised / campaign.goalAmount) * 100))
}

/** Dias restantes até o prazo (negativo = vencida). Null quando sem prazo. */
export const daysUntilDeadline = (campaign: ContributionCampaign): number | null => {
  if (!campaign.deadline) return null
  const start = new Date(todayISO() + 'T00:00:00')
  const end = new Date(campaign.deadline + 'T00:00:00')
  if (Number.isNaN(end.getTime())) return null
  return Math.round((end.getTime() - start.getTime()) / 86400000)
}

/** A campanha aceita novas contribuições? (aberta e dentro do prazo) */
export const isCampaignOpen = (campaign: ContributionCampaign): boolean => {
  if (campaign.status !== 'aberta') return false
  const days = daysUntilDeadline(campaign)
  return days === null || days >= 0
}

export type CampaignDisplayStatus = 'aberta' | 'encerrada' | 'prazo-vencido' | 'meta-atingida'

export function campaignDisplayStatus(campaign: ContributionCampaign, raised: number): CampaignDisplayStatus {
  if (campaign.status === 'encerrada') return 'encerrada'
  if (campaign.goalAmount > 0 && raised >= campaign.goalAmount) return 'meta-atingida'
  const days = daysUntilDeadline(campaign)
  if (days !== null && days < 0) return 'prazo-vencido'
  return 'aberta'
}

/** Texto curto do prazo para os cartões ("termina em X dias", "termina hoje"...). */
export function deadlineLabel(campaign: ContributionCampaign): string {
  const days = daysUntilDeadline(campaign)
  if (days === null) return 'Sem prazo definido'
  if (days < 0) return days === -1 ? 'Prazo vencido ontem' : `Prazo vencido há ${-days} dias`
  if (days === 0) return 'Termina hoje'
  if (days === 1) return 'Termina amanhã'
  return `Termina em ${days} dias`
}

export const donorKey = (d: Contribution): string =>
  d.donorType === 'anonimo' ? 'anonimo' : d.donorId || d.donorName.trim().toLowerCase()

export const uniqueDonors = (donations: Contribution[]): number => new Set(donations.map(donorKey)).size
