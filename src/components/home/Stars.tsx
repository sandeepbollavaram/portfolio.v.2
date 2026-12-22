// The same stars every time: a small number generator with a fixed start.
const make = () => {
  let seed = 29
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: 76 }, (_, i) => ({ x: Math.round(next() * 1440), y: Math.round(next() ** 1.15 * 1180), r: Number((0.8 + next() * 1.15).toFixed(2)), o: Number((0.4 + next() * 0.6).toFixed(2)), group: i % 4 }))
}
const stars = make()

export function Stars({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 1180" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {[0, 1, 2, 3].map((g) => (
        <g key={g} fill="#fff" style={{ '--i': g } as React.CSSProperties}>
          {stars
            .filter((s) => s.group === g)
            .map((s) => (
              <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
            ))}
        </g>
      ))}
    </svg>
  )
}
