import type { Pose } from '@/data/projects'

/** The angle at which the falling figure is upright, feet down */
export const UP = -20

/**
 * Where he is in each picture: the middle of the falling figure (from the left, from the top) and its width.
 * 1 is the width of the picture. A new picture of him needs new numbers here, and a second picture of the furniture alone
 * (`<pose>-empty.png`, the same size).
 */
export const seats: Record<Pose, [number, number, number]> = {
  type: [0.53, 0.34, 0.8],
  ai: [0.7, 0.34, 1.24],
  emb: [0.48, 0.4, 1.43],
  lidar: [0.43, 0.44, 1.58],
  sem: [0.09, 0.28, 1],
}
