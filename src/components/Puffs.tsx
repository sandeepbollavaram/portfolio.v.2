import { vars } from '@/lib/vars'
import { Pic } from './Pic'

/** Three small clouds that puff up where he lands */
export const Puffs = () => (
  <>
    {[
      ['14%', '-60%', '34%'],
      ['38%', '8%', '30%'],
      ['58%', '64%', '36%'],
    ].map(([px, dx, pw]) => (
      <span key={px} className="puff" aria-hidden="true" style={vars({ px, dx, pw, py: '0%' })}>
        <Pic name="cloud-round" w={160} mw={110} soon />
      </span>
    ))}
  </>
)
