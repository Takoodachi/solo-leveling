import { achievementDef, type AchievementDef } from '@/features/gamification/achievements'
import { TIERS, type Tier } from '@/features/ranks/tiers'

/**
 * What an account wears (December 2026, at the owner's request): an achievement it has earned as a
 * title under the name, and a strength rank it has reached as a frame around the photo. Only their
 * keys are saved (`settings.look`) and shared (the leaderboard snapshot). A friend's are read
 * through here: a key this app doesn't know shows nothing, and neither does a frame above the rank
 * that came with it.
 */
export interface Flair {
  title?: unknown
  frame?: unknown
  /** The overall strength rating that goes with it. */
  overall?: number | null
}

export const wornTitle = ({ title }: Flair): AchievementDef | undefined => (typeof title === 'string' ? achievementDef(title) : undefined)

/** The tier a saved frame names. */
export const frameTier = (key: unknown): Tier | undefined => TIERS.find(t => t.key === key)

export function wornFrame({ frame, overall }: Flair): Tier | undefined {
  const tier = frameTier(frame)
  return tier && overall != null && overall >= tier.min ? tier : undefined
}
