import { useState } from 'react'
import SectionHeader from '@/components/SectionHeader'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { ACHIEVEMENT_CATEGORIES } from '../achievements'
import { achievementGoalsFrom, toggleAchievementGoal } from '../goals'
import { useGamification, type AchievementView } from '../store'
import { useAchievementProgress } from '../useAchievementProgress'
import AchievementSheet from './AchievementSheet'
import AchievementTile from './AchievementTile'
import GoalCard from './GoalCard'

/** How many of the latest unlocked ones show before "Show all". */
const LATEST = 3

/**
 * Profile → Achievements. Closed, it's the goals being chased and the last few earned; "Show
 * all" opens every achievement by category with how far along each is. Tap one for its details
 * and to set it as a goal.
 */
export default function AchievementsSection() {
  const { allAchievements } = useGamification()
  const { settings } = useSettings()
  const [expanded, setExpanded] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const unlocked = allAchievements.filter(a => a.unlocked).sort((a, b) => (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))
  const unlockedKeys = new Set(unlocked.map(a => a.key))
  const goals = achievementGoalsFrom(settings, unlockedKeys)
  const byKey = new Map(allAchievements.map(a => [a.key, a]))
  const pickedOne = picked ? byKey.get(picked) ?? null : null

  // Count only what's on screen: the goals, the one being looked at, and everything locked once it's all open
  const counted = expanded ? allAchievements.filter(a => !a.unlocked).map(a => a.key) : [...new Set([...goals, ...(pickedOne && !pickedOne.unlocked ? [pickedOne.key] : [])])]
  const progress = useAchievementProgress(counted)

  const open = (a: AchievementView) => { setPicked(a.key); setSheetOpen(true) }
  const tile = (a: AchievementView) => (
    <AchievementTile
      key={a.key}
      achievement={a}
      progress={!a.unlocked && progress?.[a.key] !== undefined ? Math.min(1, progress[a.key] / a.target) : undefined}
      isGoal={goals.includes(a.key)}
      onOpen={() => open(a)}
    />
  )

  return (
    <section id="achievements" className="flex flex-col gap-5">
      <SectionHeader action={<span className="text-sm tabular-nums text-muted-foreground">{unlocked.length} of {allAchievements.length}</span>}>Achievements</SectionHeader>

      {goals.length > 0 && (
        <div className="rows rounded-3xl bg-card">
          {goals.map(key => {
            const a = byKey.get(key)
            return a && <GoalCard key={key} achievement={a} value={progress?.[key]} onOpen={() => open(a)} />
          })}
        </div>
      )}

      {!expanded && (unlocked.length > 0
        ? <div className="grid grid-cols-3 gap-3">{unlocked.slice(0, LATEST).map(tile)}</div>
        : <p className="text-muted-foreground">Nothing unlocked yet. Your first workout, meal or weigh-in earns one.</p>)}

      {expanded && ACHIEVEMENT_CATEGORIES.map(category => {
        const inCategory = allAchievements.filter(a => a.category === category.key)
        const earned = inCategory.filter(a => a.unlocked)
        return (
          <div key={category.key} className="flex flex-col gap-3">
            <h3 className="flex items-baseline justify-between font-semibold">
              {category.label}
              <span className="text-sm font-normal tabular-nums text-muted-foreground">{earned.length} of {inCategory.length}</span>
            </h3>
            <div className="grid grid-cols-3 gap-x-3 gap-y-5">{[...earned, ...inCategory.filter(a => !a.unlocked)].map(tile)}</div>
          </div>
        )
      })}

      <Button variant="secondary" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? 'Show less' : `Show all ${allAchievements.length}`}</Button>

      <AchievementSheet
        open={sheetOpen}
        achievement={pickedOne}
        value={pickedOne ? progress?.[pickedOne.key] : undefined}
        isGoal={!!pickedOne && goals.includes(pickedOne.key)}
        onToggleGoal={() => { if (pickedOne) void toggleAchievementGoal(pickedOne.key, unlockedKeys) }}
        onClose={() => setSheetOpen(false)}
      />
    </section>
  )
}
