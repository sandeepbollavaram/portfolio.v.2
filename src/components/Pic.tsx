import images from '@/data/images.json'

export type PicName = keyof typeof images

type Props = {
  name: PicName
  alt?: string
  /** how wide the picture is shown, in design pixels: on a wide screen (of 1440) and on a phone (of 390) */
  w: number
  mw?: number
  className?: string
  /** true for pictures at the top of the page: load at once */
  first?: boolean
  /** load at once, but after everything that is visible */
  soon?: boolean
}

/** One picture in two modern formats and several sizes. The browser takes the smallest that is sharp enough. */
export function Pic({ name, alt = '', w, mw = w, className, first, soon }: Props) {
  const { id, w: width, h: height, widths } = images[name]
  const set = (ext: string) => widths.map((n) => `/img/${name}-${id}-${n}.${ext} ${n}w`).join(', ')
  const sizes = `(min-width: 1920px) ${Math.round((w * 4) / 3)}px, (min-width: 900px) ${(w / 14.4).toFixed(1)}vw, (min-width: 560px) ${Math.round(mw * 1.44)}px, ${(mw / 3.9).toFixed(1)}vw`
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img
        className={className}
        srcSet={set('webp')}
        sizes={sizes}
        src={`/img/${name}-${id}-${widths[0]}.webp`}
        width={width}
        height={height}
        alt={alt}
        loading={first || soon ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : soon ? 'low' : undefined}
        decoding={first ? 'sync' : 'async'}
        draggable={false}
      />
    </picture>
  )
}
