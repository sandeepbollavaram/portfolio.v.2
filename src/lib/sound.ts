import type { Cue, Player } from './player'

/**
 * Sound is off until the visitor asks for it; browsers do not allow it earlier anyway. The player and the sound files are
 * only loaded then. Whatever can be heard calls `cue` or `gust`, and as long as the sound is off nothing happens.
 */
const KEY = 'sound'
let on = false
let ctx: AudioContext | undefined
let player: Player | undefined
/** why it is quiet for the moment, although the sound is on */
const quiet = new Set<'hidden' | 'video'>()
const listeners = new Set<() => void>()

export const cue = (name: Cue, x?: number, loud?: number) => player?.play(name, x, loud)
export const gust = (strength: number, seconds?: number) => player?.gust(strength, seconds)

const update = () => {
  if (on && !quiet.size) player?.on()
  else player?.off()
}

/** Has to run inside a click or a key press: a browser starts sound only there. */
function start() {
  if (typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  ctx.resume().catch(() => {})
  if (player) return update()
  import('./player').then(
    ({ makePlayer }) => {
      player ??= makePlayer(ctx!)
      update()
    },
    () => {},
  )
}

const waiting = ['pointerup', 'keydown', 'click'] as const
const first = () => {
  for (const type of waiting) removeEventListener(type, first, true)
  if (on) start()
}

export function setSound(next: boolean) {
  on = next
  try {
    // for this visit only: nobody expects music when they come back next week
    if (on) sessionStorage.setItem(KEY, 'on')
    else sessionStorage.removeItem(KEY)
  } catch {
    // private windows may not keep it
  }
  if (on) start()
  else update()
  for (const tell of listeners) tell()
}

/** quiet while a video plays */
export function hush(reason: 'hidden' | 'video', yes: boolean) {
  if (yes) quiet.add(reason)
  else quiet.delete(reason)
  update()
}

/** for useSyncExternalStore */
export const soundIsOn = () => on
export function onSound(tell: () => void) {
  if (!listeners.size) {
    document.addEventListener('visibilitychange', hidden)
    try {
      on = on || sessionStorage.getItem(KEY) === 'on'
    } catch {
      // private windows may not keep it
    }
    // it was on before the page was loaded again: it goes on with the first click
    if (on && !player) for (const type of waiting) addEventListener(type, first, true)
  }
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
    if (!listeners.size) document.removeEventListener('visibilitychange', hidden)
  }
}
const hidden = () => hush('hidden', document.hidden)
