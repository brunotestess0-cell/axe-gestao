/**
 * Hash de senha para o MODO LOCAL/demonstração (localStorage).
 *
 * No modo Supabase a senha NUNCA passa por este módulo: fica somente no
 * Supabase Auth. Este SHA-256 simples serve apenas para não guardar a senha
 * em texto puro no navegador durante a demonstração local — não é um esquema
 * de produção (sem salt por usuário/senha de servidor).
 */
export async function hashPassword(password: string): Promise<string> {
  const value = String(password ?? '')
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const bytes = new TextEncoder().encode(value)
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    }
  } catch {
    // cai para o fallback abaixo
  }
  // Fallback (contextos sem WebCrypto): djb2/xor hex — apenas demonstração.
  let h1 = 5381
  let h2 = 52711
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i)
    h1 = ((h1 << 5) + h1 + c) >>> 0
    h2 = ((h2 << 5) + h2 + c * 31) >>> 0
  }
  return `demo$${h1.toString(16)}${h2.toString(16)}`
}

export async function verifyPassword(password: string, storedHash: string | undefined | null): Promise<boolean> {
  if (!storedHash) return false
  const computed = await hashPassword(password)
  return computed === storedHash
}
