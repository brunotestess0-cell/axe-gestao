import { useRef, useState } from 'react'
import {
  Building2,
  Cloud,
  CloudOff,
  Database,
  Download,
  HardDriveDownload,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Modal,
  SectionTitle,
  Select,
  Switch,
  TableWrap,
  Td,
  Textarea,
  Th,
  useToast,
} from '../components/ui'
import type { Academy, Plan } from '../lib/types'
import { brl, downloadFile, todayISO, uid } from '../lib/format'
import { emptyDB } from '../lib/seed'
import { isSupabaseConfigured, testSupabaseConnection } from '../lib/storage'

const emptyPlan = (): Plan => ({ id: uid('pl'), name: '', price: 0, description: '', active: true })

export default function Settings() {
  const { db, updateAcademy, saveItem, removeItem, replaceDB, resetDemo, mode } = useStore()
  const { user, mode: authMode, signOut } = useAuth()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const logoRef = useRef<HTMLInputElement>(null)
  const [academy, setAcademy] = useState<Academy>(db.academy)
  const [planModal, setPlanModal] = useState(false)
  const [planForm, setPlanForm] = useState<Plan>(emptyPlan)
  const [editingPlan, setEditingPlan] = useState(false)
  const [testing, setTesting] = useState(false)

  const set = <K extends keyof Academy>(key: K, value: Academy[K]) => setAcademy((a) => ({ ...a, [key]: value }))

  const saveAcademy = () => {
    if (academy.name.trim().length < 3) return toast('Informe o nome da academia.', 'error')
    updateAcademy({ ...academy, name: academy.name.trim() })
    toast('Configurações da academia salvas.')
  }

  const handleLogo = (file?: File) => {
    if (!file) return
    if (file.size > 1_500_000) return toast('Logo muito grande. Use uma imagem de até 1,5 MB.', 'error')
    const reader = new FileReader()
    reader.onload = () => set('logo', String(reader.result))
    reader.readAsDataURL(file)
  }

  const openNewPlan = () => {
    setPlanForm(emptyPlan())
    setEditingPlan(false)
    setPlanModal(true)
  }
  const openEditPlan = (p: Plan) => {
    setPlanForm(p)
    setEditingPlan(true)
    setPlanModal(true)
  }
  const savePlan = () => {
    if (planForm.name.trim().length < 2) return toast('Informe o nome do plano.', 'error')
    if (Number(planForm.price) < 0) return toast('Valor inválido.', 'error')
    saveItem('plans', { ...planForm, name: planForm.name.trim(), price: Number(planForm.price) })
    setPlanModal(false)
    toast(editingPlan ? 'Plano atualizado.' : 'Plano criado com sucesso.')
  }
  const deletePlan = (p: Plan) => {
    const linked = db.students.filter((s) => s.planId === p.id).length
    if (linked > 0) return toast(`Não é possível excluir: ${linked} aluno(s) usam este plano.`, 'error')
    if (!window.confirm(`Excluir o plano "${p.name}"?`)) return
    removeItem('plans', p.id)
    toast('Plano excluído.', 'info')
  }

  const exportBackup = () => {
    downloadFile(`backup-axe-${todayISO()}.json`, JSON.stringify(db, null, 2), 'application/json')
    toast('Backup completo exportado.')
  }

  const importBackup = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.payments)) throw new Error('formato inválido')
        replaceDB(parsed)
        setAcademy(parsed.academy)
        toast('Backup importado com sucesso.')
      } catch {
        toast('Arquivo inválido. Selecione um backup gerado pelo sistema.', 'error')
      }
    }
    reader.readAsText(file)
    if (fileRef.current) fileRef.current.value = ''
  }

  const clearAll = () => {
    if (!window.confirm('ATENÇÃO: apagar todos os dados da academia? Esta ação remove alunos, pagamentos, turmas e configurações.')) return
    if (!window.confirm('Confirme novamente: deseja realmente zerar o sistema? Considere exportar um backup antes.')) return
    const blank = emptyDB()
    replaceDB(blank)
    setAcademy(blank.academy)
    toast('Sistema zerado. Você pode começar um novo cadastro.', 'info')
  }

  const reset = () => {
    if (!window.confirm('Restaurar os dados de demonstração? Os dados atuais serão substituídos.')) return
    resetDemo()
    toast('Dados de demonstração restaurados.', 'info')
  }

  const testConnection = async () => {
    setTesting(true)
    const res = await testSupabaseConnection()
    setTesting(false)
    toast(res.message, res.ok ? 'success' : 'error')
  }

  return (
    <div>
      <SectionTitle title="Configurações" description="Dados da academia, planos, backup e integração com Supabase." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader title="Dados da academia" subtitle="Aparecem na carteirinha, relatórios e no sistema" action={<Building2 className="h-4 w-4 text-stone-400" />} />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                    {academy.logo ? <img src={academy.logo} alt="Logo" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
                  </div>
                  <div>
                    <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()}>
                      <Upload className="h-3.5 w-3.5" /> {academy.logo ? 'Trocar logo' : 'Enviar logo'}
                    </Button>
                    {academy.logo && (
                      <button onClick={() => set('logo', '')} className="ml-2 text-xs text-red-600 hover:underline">
                        Remover
                      </button>
                    )}
                    <p className="mt-1 text-[11px] text-stone-400">PNG ou JPG até 1,5 MB.</p>
                    <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleLogo(e.target.files?.[0])} />
                  </div>
                </div>
              </div>
              <Field label="Nome da academia" required className="sm:col-span-2">
                <Input value={academy.name} onChange={(e) => set('name', e.target.value)} />
              </Field>
              <Field label="Grupo / associação" className="sm:col-span-2">
                <Input value={academy.group} onChange={(e) => set('group', e.target.value)} />
              </Field>
              <Field label="Responsável / mestre">
                <Input value={academy.responsible} onChange={(e) => set('responsible', e.target.value)} placeholder="Ex.: Mestre Ginga" />
              </Field>
              <Field label="CNPJ">
                <Input value={academy.cnpj} onChange={(e) => set('cnpj', e.target.value)} placeholder="00.000.000/0000-00" />
              </Field>
              <Field label="Telefone" hint="Aparece no verso da carteirinha.">
                <Input value={academy.phone} onChange={(e) => set('phone', e.target.value)} placeholder="Ex.: (11) 99999-9999" />
              </Field>
              <Field label="E-mail" hint="Aparece no verso da carteirinha.">
                <Input type="email" value={academy.email} onChange={(e) => set('email', e.target.value)} placeholder="Ex.: contato@suaacademia.com.br" />
              </Field>
              <Field label="Endereço" hint="Aparece no verso da carteirinha." className="sm:col-span-2">
                <Input value={academy.address} onChange={(e) => set('address', e.target.value)} placeholder="Ex.: Rua da Ginga, 123 — Bairro Liberdade" />
              </Field>
              <Field label="Cidade / UF">
                <Input value={academy.city} onChange={(e) => set('city', e.target.value)} placeholder="Ex.: São Paulo — SP" />
              </Field>
              <Field label="Site (usado no QR Code)">
                <Input value={academy.site ?? ''} onChange={(e) => set('site', e.target.value)} placeholder="https://suacademia.com.br" />
              </Field>
              <Field label="Validade padrão da carteirinha (meses)">
                <Input type="number" min="1" value={academy.cardValidityMonths} onChange={(e) => set('cardValidityMonths', Number(e.target.value))} />
              </Field>
              <Field label="Rodapé / observações da carteirinha" className="sm:col-span-2">
                <Textarea value={academy.cardFooter} onChange={(e) => set('cardFooter', e.target.value)} className="min-h-[60px]" />
              </Field>
            </div>
            <div className="flex justify-end border-t border-stone-100 px-5 py-3">
              <Button onClick={saveAcademy}>
                <Save className="h-4 w-4" /> Salvar configurações
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Planos e mensalidades"
              subtitle={`${db.plans.length} plano(s) cadastrado(s)`}
              action={
                <Button size="sm" variant="secondary" onClick={openNewPlan}>
                  <Plus className="h-3.5 w-3.5" /> Novo plano
                </Button>
              }
            />
            {db.plans.length === 0 ? (
              <EmptyState icon={<Wallet className="h-5 w-5" />} title="Nenhum plano cadastrado" description="Crie os planos de mensalidade da academia." />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Plano</Th>
                    <Th>Valor</Th>
                    <Th>Alunos</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Ações</Th>
                  </tr>
                </thead>
                <tbody>
                  {db.plans.map((p) => (
                    <tr key={p.id} className="hover:bg-stone-50/60">
                      <Td>
                        <p className="font-medium text-ink">{p.name}</p>
                        <p className="text-[11px] text-stone-500">{p.description || 'Sem descrição'}</p>
                      </Td>
                      <Td className="font-medium">{brl(p.price)}</Td>
                      <Td className="text-xs">{db.students.filter((s) => s.planId === p.id).length}</Td>
                      <Td>
                        <Badge tone={p.active ? 'green' : 'gray'}>{p.active ? 'Ativo' : 'Inativo'}</Badge>
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditPlan(p)} title="Editar">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deletePlan(p)} title="Excluir" className="hover:bg-red-50 hover:text-red-600">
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

        <div className="space-y-4">
          <Card>
            <CardHeader title="Backup e dados" subtitle="Exporte, importe ou reinicie a base" action={<Database className="h-4 w-4 text-stone-400" />} />
            <div className="space-y-2 p-4">
              <Button variant="outline" className="w-full justify-start" onClick={exportBackup}>
                <Download className="h-4 w-4" /> Exportar backup (JSON)
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => fileRef.current?.click()}>
                <HardDriveDownload className="h-4 w-4" /> Importar backup
              </Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importBackup(e.target.files?.[0])} />
              <Button variant="outline" className="w-full justify-start" onClick={reset}>
                <RefreshCw className="h-4 w-4" /> Restaurar dados de demonstração
              </Button>
              <Button variant="ghost" className="w-full justify-start text-red-600 hover:bg-red-50" onClick={clearAll}>
                <Trash2 className="h-4 w-4" /> Zerar todos os dados
              </Button>
            </div>
            <div className="border-t border-stone-100 px-4 py-3 text-[11px] text-stone-500">
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> {mode === 'local' ? 'Dados salvos neste navegador.' : 'Dados sincronizados com o Supabase.'}
              </p>
              <p className="mt-1">Recomendamos exportar um backup semanalmente.</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Conta e acesso" subtitle="Autenticação do painel" action={<UserRound className="h-4 w-4 text-stone-400" />} />
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-gold-300">
                  {(user?.name || 'AD').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{user?.name || 'Administrador'}</p>
                  <p className="truncate text-[11px] text-stone-500">{user?.email || 'Sessão local'}</p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2">
                <span className="text-xs text-stone-600">Provedor de login</span>
                <Badge tone={authMode === 'supabase' ? 'green' : 'gold'}>{authMode === 'supabase' ? 'Supabase Auth' : 'Local (demo)'}</Badge>
              </div>
              {authMode === 'local' ? (
                <p className="text-[11px] leading-relaxed text-stone-500">
                  Login de demonstração com credenciais fixas. Ao configurar o Supabase, o acesso passa a ser real (e-mail/senha, confirmação de conta e recuperação de senha).
                </p>
              ) : (
                <p className="text-[11px] leading-relaxed text-stone-500">
                  Sessão protegida pelo Supabase Auth. Para trocar a senha, saia e use <strong>Esqueci minha senha</strong> na tela de login.
                </p>
              )}
              <Button variant="outline" className="w-full justify-start text-red-600 hover:bg-red-50" onClick={() => void signOut()}>
                <LogOut className="h-4 w-4" /> Sair da conta
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Conexão e publicação"
              subtitle="Supabase + Cloudflare"
              action={mode === 'supabase' ? <Cloud className="h-4 w-4 text-emerald-600" /> : <CloudOff className="h-4 w-4 text-stone-400" />}
            />
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2">
                <span className="text-xs text-stone-600">Modo atual</span>
                <Badge tone={mode === 'supabase' ? 'green' : 'gold'}>{mode === 'supabase' ? 'Supabase (nuvem)' : 'Local (navegador)'}</Badge>
              </div>
              {isSupabaseConfigured ? (
                <>
                  <p className="text-[11px] text-stone-500">Credenciais detectadas no arquivo <code className="rounded bg-stone-100 px-1">.env</code>.</p>
                  <Button variant="outline" className="w-full" onClick={testConnection} disabled={testing}>
                    <RefreshCw className={testing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> Testar conexão
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-[11px] leading-relaxed text-stone-500">
                    Para publicar com banco na nuvem, crie um projeto no Supabase, execute o script <code className="rounded bg-stone-100 px-1">supabase/schema.sql</code> e
                    preencha as variáveis:
                  </p>
                  <pre className="overflow-x-auto rounded-xl bg-brand-950 p-3 text-[10px] leading-relaxed text-brand-100">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...`}
                  </pre>
                  <p className="text-[11px] leading-relaxed text-stone-500">
                    No Cloudflare Pages, cadastre as mesmas variáveis no painel do projeto e publique a pasta <code className="rounded bg-stone-100 px-1">dist</code>.
                  </p>
                </>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Sobre o sistema" subtitle="Axé Gestão · versão 1.1" />
            <div className="space-y-1.5 p-4 text-[11px] text-stone-500">
              <p className="flex justify-between">
                <span>Alunos cadastrados</span> <strong className="text-ink">{db.students.length}</strong>
              </p>
              <p className="flex justify-between">
                <span>Pagamentos registrados</span> <strong className="text-ink">{db.payments.length}</strong>
              </p>
              <p className="flex justify-between">
                <span>Registros de frequência</span> <strong className="text-ink">{db.attendance.length}</strong>
              </p>
              <p className="flex justify-between">
                <span>Última atualização</span>
                <strong className="text-ink">{new Date(db.updatedAt).toLocaleString('pt-BR')}</strong>
              </p>
              <p className="mt-2 border-t border-stone-100 pt-2">Feito para academias de capoeira · React + Vite + Tailwind · prontos para Supabase e Cloudflare.</p>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={planModal}
        onClose={() => setPlanModal(false)}
        title={editingPlan ? 'Editar plano' : 'Novo plano'}
        description="Defina o valor e a descrição do plano."
        footer={
          <>
            <Button variant="outline" onClick={() => setPlanModal(false)}>
              Cancelar
            </Button>
            <Button onClick={savePlan}>{editingPlan ? 'Salvar' : 'Criar plano'}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nome do plano" required className="sm:col-span-2">
            <Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="Ex.: Mensal Adulto" />
          </Field>
          <Field label="Valor mensal (R$)" required>
            <Input type="number" min="0" step="0.01" value={planForm.price || ''} onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })} />
          </Field>
          <Field label="Status">
            <Select value={planForm.active ? 'sim' : 'nao'} onChange={(e) => setPlanForm({ ...planForm, active: e.target.value === 'sim' })}>
              <option value="sim">Ativo</option>
              <option value="nao">Inativo</option>
            </Select>
          </Field>
          <Field label="Descrição" className="sm:col-span-2">
            <Input value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} placeholder="Ex.: 2 aulas por semana" />
          </Field>
        </div>
        <div className="mt-3">
          <Switch checked={planForm.active} onChange={(v) => setPlanForm({ ...planForm, active: v })} label="Disponível para novas matrículas" />
        </div>
      </Modal>
    </div>
  )
}
