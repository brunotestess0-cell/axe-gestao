import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Academy, CollectionKey, DB } from './types'
import { buildSeed } from './seed'
import { loadDB, saveDB, storageMode, type StorageMode } from './storage'
import { useAuth } from './auth'

interface StoreValue {
  db: DB
  ready: boolean
  mode: StorageMode
  dataKey: string
  syncedKey: string
  saving: boolean
  error: string | null
  saveItem: <K extends CollectionKey>(key: K, item: DB[K][number]) => void
  saveMany: <K extends CollectionKey>(key: K, items: DB[K][number][]) => void
  removeItem: (key: CollectionKey, id: string) => void
  updateAcademy: (academy: Academy) => void
  replaceDB: (db: DB) => void
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { ready: authReady, user, mode: authMode } = useAuth()
  const dataKey = authMode === 'local' ? 'local' : user?.id ?? ''

  const [db, setDb] = useState<DB>(() => buildSeed())
  const [ready, setReady] = useState(false)
  const [syncedKey, setSyncedKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef<DB | null>(null)
  const timer = useRef<number | null>(null)
  const dataKeyRef = useRef(dataKey)

  useEffect(() => {
    dataKeyRef.current = dataKey
    if (!dataKey) {
      if (timer.current) window.clearTimeout(timer.current)
      pending.current = null
      setSyncedKey('')
    }
  }, [dataKey])

  const persist = useCallback(async (next: DB) => {
    if (storageMode === 'supabase' && !dataKeyRef.current) return
    try {
      setSaving(true)
      await saveDB(next)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar dados.')
    } finally {
      setSaving(false)
    }
  }, [])

  useEffect(() => {
    if (!authReady) return
    if (!dataKey) {
      setReady(true)
      return
    }
    let active = true
    setReady(false)
    setSyncedKey('')
    loadDB()
      .then(({ db: loaded, seeded }) => {
        if (!active) return
        setDb(loaded)
        setReady(true)
        setSyncedKey(dataKey)
        if (seeded) void persist(loaded)
      })
      .catch((e: unknown) => {
        if (!active) return
        setError(e instanceof Error ? e.message : 'Erro ao carregar dados.')
        setReady(true)
        setSyncedKey(dataKey)
      })
    return () => {
      active = false
    }
  }, [authReady, dataKey, persist])

  const scheduleSave = useCallback(
    (next: DB) => {
      if (storageMode === 'supabase' && !dataKeyRef.current) return
      pending.current = next
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        if (pending.current) void persist(pending.current)
      }, 350)
    },
    [persist],
  )

  const commit = useCallback(
    (updater: (prev: DB) => DB) => {
      setDb((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() }
        scheduleSave(next)
        return next
      })
    },
    [scheduleSave],
  )

  const saveItem = useCallback(
    <K extends CollectionKey>(key: K, item: DB[K][number]) => {
      commit((prev) => {
        const list = prev[key] as { id: string }[]
        const exists = list.some((i) => i.id === (item as { id: string }).id)
        const nextList = exists
          ? list.map((i) => (i.id === (item as { id: string }).id ? item : i))
          : [...list, item]
        return { ...prev, [key]: nextList } as DB
      })
    },
    [commit],
  )

  const saveMany = useCallback(
    <K extends CollectionKey>(key: K, items: DB[K][number][]) => {
      commit((prev) => {
        const list = [...(prev[key] as { id: string }[])]
        const map = new Map(list.map((i) => [i.id, i]))
        for (const item of items as { id: string }[]) map.set(item.id, item)
        return { ...prev, [key]: Array.from(map.values()) } as DB
      })
    },
    [commit],
  )

  const removeItem = useCallback(
    (key: CollectionKey, id: string) => {
      commit((prev) => ({
        ...prev,
        [key]: (prev[key] as { id: string }[]).filter((i) => i.id !== id),
      }) as DB)
    },
    [commit],
  )

  const updateAcademy = useCallback((academy: Academy) => commit((prev) => ({ ...prev, academy })), [commit])

  const replaceDB = useCallback(
    (next: DB) => {
      setDb(next)
      scheduleSave(next)
    },
    [scheduleSave],
  )

  const resetDemo = useCallback(() => {
    const fresh = buildSeed()
    setDb(fresh)
    scheduleSave(fresh)
  }, [scheduleSave])

  const value = useMemo<StoreValue>(
    () => ({
      db,
      ready,
      mode: storageMode,
      dataKey,
      syncedKey,
      saving,
      error,
      saveItem,
      saveMany,
      removeItem,
      updateAcademy,
      replaceDB,
      resetDemo,
    }),
    [db, ready, dataKey, syncedKey, saving, error, saveItem, saveMany, removeItem, updateAcademy, replaceDB, resetDemo],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore deve ser usado dentro de StoreProvider')
  return ctx
}
