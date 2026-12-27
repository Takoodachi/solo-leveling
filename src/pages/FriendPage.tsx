import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { startOfWeek } from 'date-fns'
import FullScreen from '@/components/FullScreen'
import PageHeader from '@/components/PageHeader'
import SectionHeader from '@/components/SectionHeader'
import { toDateStr } from '@/lib/date'
import { useNow } from '@/hooks/useNow'
import type { MuscleRegion } from '@/features/ranks/standards'
import { MAX_RATING, rankFor } from '@/features/ranks/tiers'
import RankMountain from '@/features/ranks/components/RankMountain'
import Bodygraph from '@/features/ranks/components/Bodygraph'
import RegionDetail from '@/features/ranks/components/RegionDetail'
import { useLeaderboard } from '@/features/leaderboard/useLeaderboard'
import { ago, regionsOf, sharedBest } from '@/features/leaderboard/boards'
import { useUnits } from '@/features/settings/units'
import HeadToHead from '@/features/leaderboard/components/HeadToHead'
import Avatar from '@/features/leaderboard/components/Avatar'
import CompareChart from '@/features/leaderboard/components/CompareChart'
import { TopLifts, WeekTiles } from '@/features/leaderboard/components/FriendStats'
import FriendRoutinesSheet from '@/features/leaderboard/components/FriendRoutinesSheet'
import { cleanSharedRoutines } from '@/features/leaderboard/sharedRoutines'
import WornTitle from '@/features/settings/components/WornTitle'

/** A friend's shared profile (or your own, as friends see it). */
export default function FriendPage() {
  const { id } = useParams()
  const now = useNow()
  const lb = useLeaderboard()
  const [selected, setSelected] = useState<MuscleRegion | null>(null)
  // A shared link (?routine=<id> or ?plan=1) opens the routines on arrival
  const [params] = useSearchParams()
  const linked = params.get('routine')
  const [showRoutines, setShowRoutines] = useState(() => linked != null || params.has('plan'))
  const self = id === 'me' || id === lb.userId
  const entry = self ? lb.me : (lb.rows ?? []).find(e => e.userId === id)
  const unit = useUnits(u => u.weight)

  if (!entry) {
    return (
      <FullScreen className="flex flex-col gap-6">
        <PageHeader back="/leaderboard" title="Leaderboard" />
        <p className="text-muted-foreground">
          {!lb.signedIn ? 'The leaderboard needs an account.' : lb.ready ? 'This person isn’t sharing on the leaderboard.' : 'Loading…'}
        </p>
      </FullScreen>
    )
  }

  const s = entry.snapshot
  const overall = s.overall != null ? rankFor(s.overall) : null
  const regions = regionsOf(s)
  const region = regions.find(r => r.key === selected) ?? null
  const weekStart = toDateStr(startOfWeek(now, { weekStartsOn: 1 }))
  const routines = cleanSharedRoutines(s.routines)

  return (
    <FullScreen className="flex flex-col gap-9">
      <RankMountain
        rank={overall}
        words={
          <>
            <h2 className="text-[min(2.125rem,8.3vw)] font-bold leading-none">{overall?.label ?? 'Unranked'}</h2>
            <WornTitle flair={s} className="mt-1.5" />
            <p className="mt-1.5 text-sm tabular-nums text-foreground/75">
              {overall && <>{overall.rating} of {MAX_RATING.toLocaleString()}<br /></>}
              Level {s.level}, {s.streak}-day streak
              {s.running && <><br />{rankFor(s.running.rating).label} runner</>}
              {!self && entry.updatedAt && <><br />Updated {ago(entry.updatedAt.slice(0, 10), now)}</>}
            </p>
          </>
        }
      >
        <PageHeader back="/leaderboard" sub={self ? 'What friends see' : undefined} title={self ? 'Your profile' : entry.name}
          action={<Avatar name={entry.name} src={s.avatar} me={self} size={40} flair={s} morph={`profile-avatar:${entry.userId}`} />}
        />
      </RankMountain>

      <section className="flex flex-col gap-3">
        <SectionHeader actionLabel={routines.length === 0 ? undefined : routines.some(r => r.days.length) ? 'Routines and plan' : 'Routines'} onAction={() => setShowRoutines(true)}>Bodygraph</SectionHeader>
        <Bodygraph regions={regions} selected={selected} onSelect={setSelected} />
        <RegionDetail region={region} best={region && sharedBest(s, region, unit)} suggest={false} />
      </section>

      {!self && lb.me && (
        <section className="flex flex-col gap-3">
          <SectionHeader>Head to head</SectionHeader>
          <HeadToHead me={lb.me.snapshot} them={s} name={entry.name} />
        </section>
      )}

      <CompareChart them={s} name={self ? 'You' : entry.name} me={self ? undefined : lb.me?.snapshot} />

      <section className="flex flex-col gap-3">
        <SectionHeader>This week</SectionHeader>
        <WeekTiles s={s} weekStart={weekStart} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeader>Best lifts</SectionHeader>
        <TopLifts s={s} />
      </section>

      <FriendRoutinesSheet open={showRoutines} onClose={() => setShowRoutines(false)} routines={routines} name={entry.name} self={self} linked={linked} />
    </FullScreen>
  )
}
