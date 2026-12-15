import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { useStore } from '../lib/store'
import { Button, Field, Input, Modal, Select, Textarea, useToast } from './ui'
import { PAYMENT_METHOD_LABEL, type Payment, type PaymentMethod } from '../lib/types'
import { brl, monthKey, paymentTotal, todayISO, uid } from '../lib/format'

type Situation = 'aberto' | 'pago' | 'cancelado'

interface FormState {
  studentId: string
  reference: string
  description: string
  amount: string
  discount: string
  dueDate: string
  situation: Situation
  paidAt: string
  method: PaymentMethod | ''
  notes: string
}

const emptyForm = (studentId = ''): FormState => ({
  studentId,
  reference: monthKey(),
  description: '',
  amount: '',
  discount: '0',
  dueDate: `${monthKey()}-10`,
  situation: 'aberto',
  paidAt: todayISO(),
  method: 'pix',
  notes: '',
})

export function PaymentModal({
  open,
  onClose,
  payment,
  defaultStudentId,
}: {
  open: boolean
  onClose: () => void
  payment?: Payment | null
  defaultStudentId?: string
}) {
  const { db, saveItem } = useStore()
  const toast = useToast()
  const [form, setForm] = useState<FormState>(emptyForm(defaultStudentId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (payment) {
      const situation: Situation = payment.status === 'cancelado' ? 'cancelado' : payment.status === 'pago' || payment.paidAt ? 'pago' : 'aberto'
      setForm({
        studentId: payment.studentId,
        reference: payment.reference,
        description: payment.description,
        amount: String(payment.amount),
        discount: String(payment.discount),
        dueDate: payment.dueDate,
        situation,
        paidAt: payment.paidAt || todayISO(),
        method: payment.method || 'pix',
        notes: payment.notes,
      })
    } else {
      setForm(emptyForm(defaultStudentId))
    }
  }, [open, payment, defaultStudentId])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))

  const onStudentChange = (studentId: string) => {
    const st = db.students.find((s) => s.id === studentId)
    const plan = db.plans.find((p) => p.id === st?.planId)
    setForm((f) => ({
      ...f,
      studentId,
      amount: plan ? String(plan.price) : f.amount,
      description: plan && !f.description ? `Mensalidade ${plan.name}` : f.description,
    }))
  }

  const total = paymentTotal({ amount: Number(form.amount) || 0, discount: Number(form.discount) || 0 })

  const submit = () => {
    if (!form.studentId) return setError('Selecione o aluno.')
    if (!form.reference) return setError('Informe o mês de referência.')
    if (!form.amount || Number(form.amount) <= 0) return setError('Informe um valor maior que zero.')
    if (!form.dueDate) return setError('Informe a data de vencimento.')
    if (form.situation === 'pago' && !form.paidAt) return setError('Informe a data do pagamento.')

    const isPaid = form.situation === 'pago'
    const next: Payment = {
      id: payment?.id ?? uid('pay'),
      studentId: form.studentId,
      reference: form.reference,
      description: form.description.trim() || 'Mensalidade',
      amount: Number(form.amount),
      discount: Number(form.discount) || 0,
      dueDate: form.dueDate,
      paidAt: isPaid ? form.paidAt : '',
      method: isPaid ? form.method || 'pix' : '',
      status: form.situation === 'cancelado' ? 'cancelado' : isPaid ? 'pago' : 'pendente',
      notes: form.notes,
      createdAt: payment?.createdAt ?? todayISO(),
    }
    saveItem('payments', next)

    const wasPaid = payment ? payment.status === 'pago' || !!payment.paidAt : false
    if (isPaid && !wasPaid) {
      saveItem('events', {
        id: uid('ev'),
        studentId: form.studentId,
        date: next.paidAt,
        type: 'financeiro',
        title: `Pagamento recebido — ${brl(total)}`,
        description: `${next.description} (ref. ${next.reference}) via ${PAYMENT_METHOD_LABEL[next.method as PaymentMethod] ?? '—'}.`,
      })
    }
    toast(payment ? 'Mensalidade atualizada.' : 'Mensalidade registrada com sucesso.')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={payment ? 'Editar mensalidade' : 'Nova mensalidade'}
      description={payment ? 'Altere os dados do lançamento financeiro.' : 'Registre uma cobrança ou um pagamento avulso.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit}>
            <Save className="h-4 w-4" /> {payment ? 'Salvar alterações' : 'Registrar mensalidade'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Aluno" required className="sm:col-span-2">
          <Select value={form.studentId} onChange={(e) => onStudentChange(e.target.value)} disabled={!!payment}>
            <option value="">Selecione o aluno</option>
            {[...db.students]
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.matricula}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Mês de referência" required>
          <Input type="month" value={form.reference} onChange={(e) => set('reference', e.target.value)} />
        </Field>
        <Field label="Vencimento" required>
          <Input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
        </Field>
        <Field label="Descrição" className="sm:col-span-2">
          <Input value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Ex.: Mensalidade Plano Adulto" />
        </Field>
        <Field label="Valor (R$)" required>
          <Input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0,00" />
        </Field>
        <Field label="Desconto (R$)">
          <Input type="number" min="0" step="0.01" value={form.discount} onChange={(e) => set('discount', e.target.value)} />
        </Field>
        <Field label="Situação" className="sm:col-span-2">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['aberto', 'Em aberto'],
                ['pago', 'Pago'],
                ['cancelado', 'Cancelado'],
              ] as [Situation, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => set('situation', value)}
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  form.situation === value
                    ? value === 'pago'
                      ? 'border-brand-500 bg-brand-50 text-brand-800'
                      : value === 'cancelado'
                        ? 'border-stone-400 bg-stone-100 text-stone-700'
                        : 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-stone-200 text-stone-500 hover:bg-stone-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </Field>
        {form.situation === 'pago' && (
          <>
            <Field label="Data do pagamento" required>
              <Input type="date" value={form.paidAt} onChange={(e) => set('paidAt', e.target.value)} />
            </Field>
            <Field label="Forma de pagamento">
              <Select value={form.method} onChange={(e) => set('method', e.target.value as PaymentMethod)}>
                {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
        <Field label="Observações" className="sm:col-span-2">
          <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Ex.: pagamento parcial, acordo, etc." className="min-h-[60px]" />
        </Field>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
        <span className="text-xs font-medium text-brand-800">Total a receber</span>
        <span className="text-lg font-semibold text-brand-900">{brl(total)}</span>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}
    </Modal>
  )
}
