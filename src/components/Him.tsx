import images from '@/data/images.json'
import type { Pose } from '@/data/projects'
import { seats, UP } from '@/lib/seats'
import { Pic } from './Pic'

type Props = {
  pose: Pose
  /** see Pic */
  w: number
  mw: number
  alt?: string
  first?: boolean
  soon?: boolean
  /** he falls in from the place where he was before, see lib/places.ts */
  drop?: boolean
}

const part = (n: number) => `${(n * 100).toFixed(2)}%`

/**
 * Him at his desk, with his robot or next to his screen, in two layers: the furniture on its own, and the same picture with
 * him in it. Only one of the two is there at a time, so he can leave and the desk stays behind empty. See globals.css.
 */
export function Him({ pose, w, mw, alt, first, soon, drop }: Props) {
  const [x, y, size] = seats[pose]
  const shape = images[pose].w / images[pose].h
  return (
    <>
      <div className="lander">
        <div className="bare">
          <Pic name={`${pose}-empty`} w={w} mw={mw} soon={first || soon} />
        </div>
        <div className="him" data-him={[x, y, size, UP].join(' ')}>
          <Pic name={pose} w={w} mw={mw} alt={alt} first={first} soon={soon} />
        </div>
      </div>
      {drop && (
        // the falling figure is two thirds as high as it is wide
        <div className="drop" data-drop aria-hidden="true" style={{ left: part(x - size / 2), top: part((y - size / 3) * shape), width: part(size) }}>
          <Pic name="fall" w={Math.round(w * size)} mw={Math.round(mw * size)} soon />
        </div>
      )}
    </>
  )
}
