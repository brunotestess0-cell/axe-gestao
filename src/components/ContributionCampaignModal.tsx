import { useEffect, useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea, useToast } from './ui'
import { CONTRIBUTION_CATEGORIES, CONTRIBUTION_CATEGORY_LABEL } from '../lib/contributions'
import { addDays, todayISO } from '../lib/format'
import type { CampaignStatus, ContributionCampaign, ContributionCategory } from '../lib/types'

export interface CampaignValues {
  title: string
  category: ContributionCategory
  description: string
  goalAmount: number
  deadline: string
  status: CampaignStatus
}

interface Props {
  open: boolean
  onClose: () => void
  campaign?: ContributionCampaign | null
  onSave: (values: CampaignValues) => void
}

export default function ContributionCampaignModal({ open, onClose, campaign, onSave }: Props) {
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<ContributionCategory>('batizado')
  const [description, setDescription] = useState('')
  const [goal, setGoal] = useState('')
  const [deadline, setDeadline] = useState('')
  const [status, setStatus] = useState<CampaignStatus>('aberta')

  useEffect(() => {
    if (!open) return
    setTitle(campaign?.title ?? '')
    setCategory(campaign?.category ?? 'batizado')
    setDescription(campaign?.description ?? '')
    setGoal(campaign ? String(campaign.goalAmount ?? '') : '')
    setDeadline(campaign?.deadline ?? addDays(todayISO(), 30))
    setStatus(campaign?.status ?? 'aberta')
  }, [open, campaign])

  const submit = () => {
    if (title.trim().length < 3) return toast('Informe o motivo/título da campanha.', 'error')
    const goalAmount = Number(goal.replace(',', '.'))
    if (!goalAmount || goalAmount <= 0) return toast('Informe uma meta válida maior que zero.', 'error')
    if (!deadline) return toast('Informe o prazo da campanha.', 'error')
    onSave({ title: title.trim(), category, description: description.trim(), goalAmount, deadline, status })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={campaign ? 'Editar campanha' : 'Nova campanha de contribuição'}
      description="Defina o motivo, a categoria, a meta de arrecadação e o prazo."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit}>{campaign ? 'Salvar alterações' : 'Criar campanha'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Motivo / título da campanha" required htmlFor="camp-title">
            <Input id="camp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Batizado 2026, Viagem para o encontro..." />
          </Field>
          <Field label="Categoria" required htmlFor="camp-category">
            <Select id="camp-category" value={category} onChange={(e) => setCategory(e.target.value as ContributionCategory)}>
              {CONTRIBUTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CONTRIBUTION_CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Meta de arrecadação (R$)" required htmlFor="camp-goal">
            <Input id="camp-goal" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ex.: 5000" />
          </Field>
          <Field label="Prazo" required htmlFor="camp-deadline">
            <Input id="camp-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </Field>
          <Field label="Status" htmlFor="camp-status">
            <Select id="camp-status" value={status} onChange={(e) => setStatus(e.target.value as CampaignStatus)}>
              <option value="aberta">Aberta (recebendo contribuições)</option>
              <option value="encerrada">Encerrada</option>
            </Select>
          </Field>
        </div>
        <Field label="Descrição / detalhes" htmlFor="camp-desc">
          <Textarea id="camp-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Para que será usado o valor arrecadado? Como as pessoas podem doar?" rows={3} />
        </Field>
      </div>
    </Modal>
  )
}
