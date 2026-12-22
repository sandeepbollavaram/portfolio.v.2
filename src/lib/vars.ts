import type { CSSProperties } from 'react'

/** { x: 4 } becomes { '--x': 4 }, so that CSS can use the numbers of the design */
export const vars = (v: Record<string, number | string | undefined>) =>
  Object.fromEntries(Object.entries(v).flatMap(([k, n]) => (n === undefined ? [] : [[`--${k}`, n]]))) as CSSProperties
