import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import SectionHeader from '@/components/SectionHeader'
import Tabs from '@/components/Tabs'
import { useCalm } from '@/hooks/useCalm'
import { useIsNavTab } from '@/hooks/useNavTabs'
import { usePageTab } from '@/hooks/usePageTab'
import { cn } from '@/lib/utils'
import { useRanks } from '@/features/ranks/useRanks'
import type { MuscleRegion } from '@/features/ranks/standards'
import RankMountain from '@/features/ranks/components/RankMountain'
import RankSetupCard from '@/features/ranks/components/RankSetupCard'
import Bodygraph from '@/features/ranks/components/Bodygraph'
import RegionDetail from '@/features/ranks/components/RegionDetail'
import { MIN_GROUPS_FOR_OVERALL, bestBehind } from '@/features/ranks/computeRanks'
import { ToNext } from '@/features/ranks/components/RankProgress'
import { MAX_RATING } from '@/features/ranks/tiers'
import { useUnits } from '@/features/settings/units'
import MuscleRankings from '@/features/ranks/components/MuscleRankings'
import RankHistoryChart from '@/features/ranks/components/RankHistoryChart'
import RunningRankCard from '@/features/ranks/components/RunningRankCard'
import LiftRankList from '@/features/ranks/components/LiftRankList'
import RankLadder from '@/features/ranks/components/RankLadder'

// One long page became three shorter ones. A section's id says which tab it's on, so links to
// a section (search results) still land on it.
const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'lifts', label: 'Lifts' },
  { value: 'progress', label: 'Progress' },
] as const
type Tab = typeof TABS[number]['value']
const SECTION_TAB: Record<string, Tab> = {
  bodygraph: 'overview',
  'muscle-rankings': 'overview',
  lifts: 'lifts',
  'running-rank': 'lifts',
  'rank-progress': 'progress',
  'how-ranks-work': 'progress',
}

export default function RanksPage() {
  const ranks = useRanks()
  const calm = useCalm()
  const [selected, setSelected] = useState<MuscleRegion | null>(null)
  const region = ranks?.regions.find(r => r.key === selected) ?? null
  const unit = useUnits(s => s.weight)
  const isTab = useIsNavTab('/ranks')
  const [tab, setTab] = usePageTab('ranks', TABS.map(t => t.value), SECTION_TAB)
  const ladder = (
    <section id="how-ranks-work" className="flex flex-col gap-3">
      <SectionHeader>How ranks work</SectionHeader>
      <RankLadder />
    </section>
  )

  return (
    <div className="flex flex-col gap-6">
      <RankMountain
        rank={ranks?.overall ?? null}
        show={ranks?.status === 'ready' && tab === 'overview'}
        words={ranks && (
          <>
            <h2 className="text-[min(2.125rem,8.3vw)] font-bold leading-none">{ranks.overall?.label ?? 'Unranked'}</h2>
            <div className="mt-2 text-sm tabular-nums text-foreground/75">
              {ranks.overall
                ? <>{ranks.overall.rating} of {MAX_RATING.toLocaleString()}<ToNext rank={ranks.overall} className="text-foreground/75" /></>
                : `Rank lifts in ${MIN_GROUPS_FOR_OVERALL} muscle groups for an overall rank (${ranks.groups.filter(g => g.rank).length} so far).`}
            </div>
          </>
        )}
      >
        <PageHeader
          back={isTab ? undefined : '/home'}
          title="Ranks"
          action={<Link to="/leaderboard" className="press on-sky" aria-label="Leaderboard"><Trophy size={20} /></Link>}
        />
        {ranks?.status === 'ready' && <Tabs value={tab} onChange={setTab} options={TABS} />}
      </RankMountain>
      {ranks && (ranks.status === 'ready' ? (
          <div key={tab} className="flex animate-fade-in flex-col gap-8">
          {tab === 'overview' && (
            <>
              <section id="muscle-rankings" className={cn('relative', !calm && '-mt-8')}>
                <SectionHeader actionLabel="Bodygraph" onAction={() => document.getElementById('bodygraph')?.scrollIntoView({ behavior: 'smooth' })}>By muscle</SectionHeader>
                <MuscleRankings ranks={ranks} selected={selected} onSelect={setSelected} />
              </section>
              <section id="bodygraph" className="flex flex-col gap-3">
                <SectionHeader>Bodygraph</SectionHeader>
                <Bodygraph regions={ranks.regions} selected={selected} onSelect={setSelected} />
                <RegionDetail region={region} best={region && bestBehind(region, ranks, unit)} />
              </section>
            </>
          )}
          {tab === 'lifts' && (
            <>
              <section id="lifts"><LiftRankList ranks={ranks} /></section>
              {ranks.sex && (
                <section id="running-rank" className="flex flex-col gap-3">
                  <SectionHeader>Running rank</SectionHeader>
                  <RunningRankCard running={ranks.running} sex={ranks.sex} regions={ranks.regions} />
                </section>
              )}
            </>
          )}
          {tab === 'progress' && (
            <>
              <RankHistoryChart />
              {ladder}
            </>
          )}
          </div>
      ) : (
        <>
          <RankSetupCard ranks={ranks} />
          {ladder}
        </>
      ))}
    </div>
  )
}
