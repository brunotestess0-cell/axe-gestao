import { brl } from '../lib/format'

export interface BarDatum {
  label: string
  receita: number
  despesas: number
}

export function MonthlyBars({ data, height = 200 }: { data: BarDatum[]; height?: number }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.receita, d.despesas]))
  const ticks = 4

  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[11px] text-stone-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Receita recebida
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold-400" /> Despesas
        </span>
      </div>
      <div className="flex gap-2">
        {/* eixo Y */}
        <div className="flex flex-col justify-between pb-6 text-right text-[10px] text-stone-400" style={{ height }}>
          {Array.from({ length: ticks + 1 }, (_, i) => Math.round((max / ticks) * (ticks - i))).map((v, i) => (
            <span key={i} className="leading-none">
              {v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : v}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {/* linhas de grade */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 24 }}>
            {Array.from({ length: ticks + 1 }, (_, i) => (
              <div key={i} className="border-t border-dashed border-stone-200/80" />
            ))}
          </div>
          <div className="relative flex items-end justify-around gap-1" style={{ height }}>
            {data.map((d) => {
              const hr = (d.receita / max) * (height - 28)
              const hd = (d.despesas / max) * (height - 28)
              return (
                <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end">
                  <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-1.5">
                    <div
                      className="w-3 rounded-t-md bg-brand-600 transition-all duration-500 group-hover:bg-brand-500 sm:w-5"
                      style={{ height: Math.max(2, hr) }}
                      title={`Receita ${d.label}: ${brl(d.receita)}`}
                    />
                    <div
                      className="w-3 rounded-t-md bg-gold-400 transition-all duration-500 group-hover:bg-gold-300 sm:w-5"
                      style={{ height: Math.max(2, hd) }}
                      title={`Despesas ${d.label}: ${brl(d.despesas)}`}
                    />
                  </div>
                  <span className="mt-2 whitespace-nowrap text-[10px] font-medium capitalize text-stone-500">{d.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export function HBar({ label, value, max, formatted, color = 'bg-brand-600' }: { label: string; value: number; max: number; formatted: string; color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-stone-600">{label}</span>
        <span className="font-semibold text-ink">{formatted}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
    </div>
  )
}
