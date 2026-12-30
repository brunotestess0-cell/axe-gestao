import { Check, Sparkles } from 'lucide-react'
import type { Academy, Plan, Student } from '../lib/types'
import { fmtDate, isMinor } from '../lib/format'

interface CardFacesProps {
  student: Student
  plan?: Plan
  academy: Academy
  validity: string
  qr: string
  /** Meses (1–12) com mensalidade paga no ano — marcados no verso. */
  paidMonths?: number[]
  paymentsYear?: number
}

const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** Frente e verso da carteirinha de um aluno (85,6 x 54 mm cada). */
export default function CardFaces({ student, plan, academy, validity, qr, paidMonths = [], paymentsYear = new Date().getFullYear() }: CardFacesProps) {
  const paidSet = new Set(paidMonths)
  return (
    <>
      {/* FRENTE */}
      <div className="card-face relative mx-auto overflow-hidden rounded-[14px] shadow-pop" style={{ width: '85.6mm', height: '54mm' }}>
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800" />
        <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full border-[10px] border-gold-400/15" />
        <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border-[10px] border-white/5" />
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />

        <div className="relative flex h-full flex-col px-3 pb-2 pt-2.5">
          {/* header */}
          <div className="flex items-center gap-1.5">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-gold-300 to-gold-500 text-brand-950">
              {academy.logo ? <img src={academy.logo} alt="" className="h-full w-full rounded-md object-cover" /> : <Sparkles className="h-3 w-3" />}
            </div>
            <div className="min-w-0 leading-none">
              <p className="truncate text-[8px] font-bold uppercase tracking-wide text-white">{academy.name}</p>
              <p className="mt-0.5 truncate text-[5.5px] uppercase tracking-wider text-gold-300">{academy.group || 'Capoeira'}</p>
            </div>
            <p className="ml-auto text-[5px] font-semibold uppercase tracking-widest text-brand-300">Carteira de aluno</p>
          </div>

          {/* corpo */}
          <div className="mt-2 flex flex-1 gap-2.5">
            <div className="h-[22mm] w-[16mm] shrink-0 overflow-hidden rounded-md bg-brand-100 ring-1 ring-gold-300/50">
              {student.photo ? (
                <img src={student.photo} alt={student.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-brand-700">
                  <span className="text-[14px] font-bold">{student.name.slice(0, 2).toUpperCase()}</span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[9.5px] font-bold leading-tight text-white">{student.name}</p>
              <p className="mt-0.5 text-[5.5px] uppercase tracking-wider text-brand-300">Matrícula</p>
              <p className="text-[7.5px] font-semibold text-gold-300">{student.matricula}</p>

              <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5">
                <div>
                  <p className="text-[5px] uppercase tracking-wider text-brand-300">Graduação</p>
                  <p className="truncate text-[6.5px] font-medium text-white">{student.belt}</p>
                </div>
                <div>
                  <p className="text-[5px] uppercase tracking-wider text-brand-300">Plano</p>
                  <p className="truncate text-[6.5px] font-medium text-white">{plan?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[5px] uppercase tracking-wider text-brand-300">Nascimento</p>
                  <p className="truncate text-[6.5px] font-medium text-white">{fmtDate(student.birthDate)}</p>
                </div>
                <div>
                  <p className="text-[5px] uppercase tracking-wider text-brand-300">Validade</p>
                  <p className="truncate text-[6.5px] font-medium text-white">{validity}</p>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-center justify-between">
              <div className="rounded-md bg-white p-0.5">
                {qr ? <img src={qr} alt="QR Code de verificação" className="h-[14mm] w-[14mm]" /> : <div className="h-[14mm] w-[14mm]" />}
              </div>
              <p className="mt-1 text-center text-[4.5px] leading-tight text-brand-300">
                Escaneie para
                <br />
                verificar
              </p>
            </div>
          </div>

          <div className="mt-1 flex items-end justify-between border-t border-white/10 pt-1">
            <p className="text-[5px] text-brand-300">
              {academy.phone} · {academy.email}
            </p>
            <div className="text-right">
              <p className="border-b border-gold-300/60 pb-0.5 text-[6px] font-semibold text-gold-200">{academy.responsible || 'Mestre responsável'}</p>
              <p className="mt-0.5 text-[4.5px] uppercase tracking-wider text-brand-300">Mestre responsável</p>
            </div>
          </div>
        </div>
      </div>

      {/* VERSO */}
      <div className="card-face relative mx-auto overflow-hidden rounded-[14px] bg-white shadow-pop ring-1 ring-stone-200" style={{ width: '85.6mm', height: '54mm' }}>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between bg-brand-950 px-3 py-1.5">
            <p className="text-[6.5px] font-bold uppercase tracking-widest text-white">{academy.name}</p>
            <p className="text-[5px] uppercase tracking-wider text-gold-300">Verso</p>
          </div>
          <div className="flex min-h-0 flex-1 gap-2.5 px-3 py-1.5">
            <div className="flex-1">
              <p className="text-[5.5px] font-bold uppercase tracking-wider text-brand-800">Informações</p>
              <p className="mt-0.5 line-clamp-2 text-[5px] leading-[1.5] text-stone-600">{academy.cardFooter}</p>
              <p className="mt-1 text-[5px] leading-[1.5] text-stone-600">
                <strong className="text-stone-800">Contato:</strong> {academy.phone}
                <br />
                <strong className="text-stone-800">E-mail:</strong> {academy.email}
                <br />
                <strong className="text-stone-800">Endereço:</strong> {academy.address} {academy.city ? `— ${academy.city}` : ''}
              </p>
              <div className="mt-1 flex items-center gap-1">
                <span className="rounded-sm bg-brand-50 px-1 py-0.5 text-[4.5px] font-semibold uppercase tracking-wider text-brand-700">
                  {isMinor(student.birthDate) ? 'Aluno menor de idade' : `Aluno desde ${fmtDate(student.joinDate)}`}
                </span>
                <span className="rounded-sm bg-gold-50 px-1 py-0.5 text-[4.5px] font-semibold uppercase tracking-wider text-brand-800">{student.belt}</span>
              </div>
            </div>
            <div className="flex w-[26mm] shrink-0 flex-col items-center justify-center border-l border-dashed border-stone-200 pl-2">
              <div className="rounded-md border border-stone-200 bg-white p-1">
                {qr ? <img src={qr} alt="QR Code" className="h-[15mm] w-[15mm]" /> : <div className="h-[15mm] w-[15mm]" />}
              </div>
              <p className="mt-1 text-center text-[4px] leading-tight text-stone-500">
                Verificação digital
                <br />
                {student.matricula}
              </p>
            </div>
          </div>

          {/* Controle de mensalidades: 12 caixas (Jan–Dez) para marcar o pagamento de cada mês */}
          <div className="border-t border-stone-100 px-3 py-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[5.5px] font-bold uppercase tracking-wider text-brand-800">Controle de mensalidades</p>
              <p className="text-[5.5px] font-semibold text-stone-400">{paymentsYear}</p>
            </div>
            <div className="mt-1 grid grid-cols-6 gap-1">
              {MONTHS_SHORT.map((label, idx) => {
                const paid = paidSet.has(idx + 1)
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-1 rounded-[3px] border px-1 py-[2px] ${
                      paid ? 'border-brand-300 bg-brand-50' : 'border-stone-200 bg-white'
                    }`}
                  >
                    {paid ? (
                      <span className="flex h-[8px] w-[8px] shrink-0 items-center justify-center rounded-[2px] bg-brand-700 text-white">
                        <Check className="h-[7px] w-[7px]" strokeWidth={3.5} />
                      </span>
                    ) : (
                      <span className="h-[8px] w-[8px] shrink-0 rounded-[2px] border border-stone-300 bg-white" />
                    )}
                    <span className={`text-[5px] font-semibold uppercase leading-none ${paid ? 'text-brand-800' : 'text-stone-500'}`}>{label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-stone-100 px-3 py-1">
            <p className="text-[4.5px] text-stone-400">Documento de identificação interno — não substitui RG/CPF.</p>
            <p className="text-[4.5px] font-semibold text-brand-700">Axé Gestão</p>
          </div>
        </div>
      </div>
    </>
  )
}
