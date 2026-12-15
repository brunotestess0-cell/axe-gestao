import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useStore } from './store'
import type { Student } from './types'

/** Gera (ou recalcula) o QR Code de verificação de um aluno. */
export function useVerificationQr(student?: Student) {
  const { db } = useStore()
  const [qr, setQr] = useState('')

  useEffect(() => {
    setQr('')
    if (!student) return
    let active = true
    const url = `${(db.academy.site || window.location.origin).replace(/\/$/, '')}/verificar/${student.matricula}`
    QRCode.toDataURL(url, {
      margin: 1,
      width: 320,
      color: { dark: '#081f17', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((dataUrl) => {
        if (active) setQr(dataUrl)
      })
      .catch(() => {
        if (active) setQr('')
      })
    return () => {
      active = false
    }
  }, [student, db.academy.site])

  return qr
}
