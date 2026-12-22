import type { CSSProperties } from 'react'

/**
 * A word cut into letters so that each one can move by itself.
 * Screen readers get the whole word; the loose letters are hidden from them.
 */
export function Letters({ text, press }: { text: string; press?: number }) {
  return (
    <>
      <span className="sr">{text}</span>
      <span aria-hidden="true" className="letters">
        {text.split(' ').map((word, w, words) => {
          const before = words.slice(0, w).reduce((n, x) => n + x.length + 1, 0)
          return (
            <span key={w} className="wordbox">
              {[...word].map((c, i) => {
                const at = before + i
                // how much a letter sinks when someone lands on the word: most under the feet, less further away
                const dip = press === undefined ? 0 : Math.max(0, 1 - Math.abs(at - press) * 0.42)
                return (
                  <span key={i} className="letter" style={{ '--i': at, '--dip': dip.toFixed(2) } as CSSProperties}>
                    {c}
                  </span>
                )
              })}
            </span>
          )
        })}
      </span>
    </>
  )
}
