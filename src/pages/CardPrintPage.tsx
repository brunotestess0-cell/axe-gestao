import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useVerificationQr } from '../lib/qr'
import CardFaces from '../components/CardFaces'
import { paidMonthsForStudent, planOf } from '../lib/selectors'

/** Página de impressão da carteirinha: renderiza apenas as cartinhas e chama window.print(). */
export default function CardPrintPage() {
  const { db } = useStore()
  const [searchParams] = useSearchParams()
  const aluno = searchParams.get('aluno')
  const student = db.students.find((s) => s.id === aluno) ?? db.students[0]
  const plan = student ? planOf(db, student.planId) : undefined
  const paidMonths = student ? paidMonthsForStudent(db, student.id) : []
  const validity = `31/12/${new Date().getFullYear()}`
  const qr = useVerificationQr(student)

  // Imprime assim que o QR estiver pronto (ou após um fallback de segurança).
  useEffect(() => {
    if (!student) return
    if (qr) {
      window.print()
      return
    }
    const t = window.setTimeout(() => window.print(), 1500)
    return () => window.clearTimeout(t)
  }, [qr, student])

  if (!student) {
    return (
      <div className="p-4">
        <p className="text-sm text-stone-500">Nenhum aluno selecionado.</p>
      </div>
    )
  }

  return (
    <div className="p-4">
      <CardFaces student={student} plan={plan} academy={db.academy} validity={validity} qr={qr} paidMonths={paidMonths} />
    </div>
  )
}
