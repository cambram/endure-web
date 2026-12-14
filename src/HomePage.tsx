import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { api, ApiError } from './api.ts'
import { characterClasses, statNames, type BossDto, type CampaignDto, type CharacterDto, type Stat } from './campaign.ts'
import { ReadinessBar } from './BossPage.tsx'
import { CorruptionCard, RecoveryPanel } from './recovery.tsx'
import { StravaCard } from './strava.tsx'

type ActiveCampaign =
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'failed'; message: string }
  | { status: 'found'; campaign: CampaignDto }

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

function formatDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

export function HomePage() {
  const [active, setActive] = useState<ActiveCampaign>({ status: 'loading' })

  useEffect(() => {
    api<CampaignDto>('/api/campaigns/active').then(
      (campaign) => setActive({ status: 'found', campaign }),
      (error) => {
        if (error instanceof ApiError && error.status === 404) {
          setActive({ status: 'none' })
          return
        }
        setActive({ status: 'failed', message: error instanceof Error ? error.message : 'Something went wrong.' })
      },
    )
  }, [])

  switch (active.status) {
    case 'loading':
      return <p className="muted">Loading your campaign…</p>
    case 'none':
      return <Navigate to="/campaign/new" replace />
    case 'failed':
      return (
        <section className="panel">
          <h1 className="divider-heading">The Path Is Clouded</h1>
          <p className="form-error" role="alert">
            {active.message}
          </p>
        </section>
      )
    case 'found':
      if (active.campaign.isFinished) {
        return <FinishedDashboard campaign={active.campaign} />
      }
      return <CampaignDashboard campaign={active.campaign} />
  }
}

function CharacterSheet({ campaignId, bonusStat }: { campaignId: number; bonusStat: Stat }) {
  const [character, setCharacter] = useState<CharacterDto | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<CharacterDto>(`/api/campaigns/${campaignId}/character`).then(setCharacter, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [campaignId])

  if (error !== null) {
    return (
      <p className="form-error" role="alert">
        {error}
      </p>
    )
  }
  if (character === null) return <p className="muted">Reading your character sheet…</p>

  return (
    <ul className="stat-cards">
      {character.stats.map((s) => (
        <li key={s.stat} className={s.stat === bonusStat ? 'stat-card stat-card-bonus' : 'stat-card'}>
          <div className="stat-level" title={`Level ${s.level}`}>
            <span>{s.level}</span>
          </div>
          <h3 className="stat-abbr">{s.stat.toUpperCase()}</h3>
          <p className="muted stat-name">{statNames[s.stat]}</p>
          <progress
            className="stat-progress"
            max={s.xpForNextLevel}
            value={s.xpIntoLevel}
            aria-label={`${statNames[s.stat]} progress to level ${s.level + 1}`}
          />
          <p className="stat-xp">
            {number.format(s.xpIntoLevel)} / {number.format(s.xpForNextLevel)} XP
          </p>
          <p className="muted stat-total">{number.format(s.totalXp)} XP total</p>
          {s.stat === bonusStat && <p className="stat-bonus">Class bonus</p>}
        </li>
      ))}
    </ul>
  )
}

function FinalReadiness({ campaignId }: { campaignId: number }) {
  const [boss, setBoss] = useState<BossDto | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<BossDto>(`/api/campaigns/${campaignId}/boss`).then(setBoss, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [campaignId])

  if (error !== null) {
    return (
      <p className="form-error" role="alert">
        {error}
      </p>
    )
  }
  if (boss === null) return <p className="muted">Tallying your readiness…</p>

  return (
    <>
      <p className="readiness-score" aria-label="Final readiness score">
        {boss.score}
        <span className="muted"> / 100</span>
      </p>
      <p className="muted">Final readiness{boss.buff > 0 && ` (includes +${boss.buff} battle-ready buff)`}</p>
      <ul className="readiness-parts">
        <ReadinessBar label="Distance" value={boss.distance} detail={`Target ${number.format(boss.longRunTargetKm)} km.`} />
        <ReadinessBar label="Climb" value={boss.climb} detail={`Target ${number.format(boss.climbTargetM)} m.`} />
        <ReadinessBar label="Consistency" value={boss.consistency} detail="Qualifying weeks among the last 4 completed weeks." />
      </ul>
    </>
  )
}

function FinishedDashboard({ campaign }: { campaign: CampaignDto }) {
  const characterClass = characterClasses[campaign.class]

  return (
    <div className="dashboard">
      <section className="panel boss-card">
        <p className="eyebrow">Campaign finished</p>
        <div className="diamond" aria-hidden="true" />
        <h1 className="boss-name">{campaign.raceName}</h1>
        <p className="boss-stats">
          HP {number.format(campaign.bossHp)}, Height {number.format(campaign.bossHeight)}
        </p>
        <p className="muted">Race day was {formatDate(campaign.endDate)}</p>
        <Link to={`/campaign/${campaign.id}/boss`}>Review the boss</Link>
        {' · '}
        <Link to={`/campaign/${campaign.id}/weeks`}>View campaign weeks</Link>
      </section>

      <section className="panel">
        <h2 className="divider-heading">Final Readiness</h2>
        <FinalReadiness campaignId={campaign.id} />
      </section>

      <section className="panel">
        <h2 className="divider-heading">Next Quest</h2>
        <p className="muted">The final boss has been faced. Ready for the next race?</p>
        <Link to="/campaign/new">Start a new campaign</Link>
      </section>

      <section className="panel dashboard-wide">
        <h2 className="divider-heading">Final Character Sheet</h2>
        <CharacterSheet campaignId={campaign.id} bonusStat={characterClass.bonusStat} />
      </section>
    </div>
  )
}

function CampaignDashboard({ campaign }: { campaign: CampaignDto }) {
  const characterClass = characterClasses[campaign.class]
  const [syncCount, setSyncCount] = useState(0)
  const [recoveryCount, setRecoveryCount] = useState(0)
  const onRecoveryChanged = () => setRecoveryCount((count) => count + 1)

  return (
    <div className="dashboard">
      <section className="panel boss-card">
        <p className="eyebrow">Final boss</p>
        <div className="diamond" aria-hidden="true" />
        <h1 className="boss-name">{campaign.raceName}</h1>
        <p className="boss-stats">
          HP {number.format(campaign.bossHp)}, Height {number.format(campaign.bossHeight)}
        </p>
        <p className="muted">Race day: {formatDate(campaign.endDate)}</p>
        <Link to={`/campaign/${campaign.id}/boss`}>Scout the boss</Link>
      </section>

      <section className="panel countdown">
        {campaign.currentWeek !== null && campaign.currentWeek >= campaign.taperStartWeek && (
          <p className="countdown-taper">Preparing for battle</p>
        )}
        <p className="countdown-days">
          {campaign.daysUntilRace === 0 ? 'Race day' : plural(campaign.daysUntilRace, 'day')}
        </p>
        <p className="muted">{campaign.daysUntilRace === 0 ? 'The boss awaits today.' : 'until the race'}</p>
        <p className="countdown-week">
          {campaign.currentWeek === null
            ? `Campaign begins ${formatDate(campaign.startDate)}`
            : `Week ${campaign.currentWeek} of ${campaign.totalWeeks}`}
        </p>
        {campaign.currentWeek !== null && <Link to={`/campaign/${campaign.id}/weeks`}>View campaign weeks</Link>}
      </section>

      <section className="panel">
        <h2 className="divider-heading">Class</h2>
        <p className="class-name dashboard-class">{characterClass.name}</p>
        <p className="muted">{characterClass.suitedTo}</p>
        <p className="class-bonus">{characterClass.bonus}</p>
      </section>

      <section className="panel">
        <h2 className="divider-heading">Training Targets</h2>
        <dl className="targets">
          <div>
            <dt className="muted">Long run</dt>
            <dd>{number.format(campaign.longRunTargetKm)} km</dd>
          </div>
          <div>
            <dt className="muted">Climb in one day</dt>
            <dd>{number.format(campaign.climbTargetM)} m</dd>
          </div>
        </dl>
      </section>

      <section className="panel dashboard-wide">
        <h2 className="divider-heading">Corruption</h2>
        <CorruptionCard key={`${syncCount}-${recoveryCount}`} campaignId={campaign.id} />
      </section>

      <section className="panel dashboard-wide">
        <h2 className="divider-heading">Character Sheet</h2>
        <CharacterSheet key={syncCount} campaignId={campaign.id} bonusStat={characterClass.bonusStat} />
      </section>

      <section className="panel dashboard-wide">
        <h2 className="divider-heading">Log Recovery</h2>
        <RecoveryPanel onChanged={onRecoveryChanged} />
      </section>

      <section className="panel dashboard-wide">
        <h2 className="divider-heading">Activities</h2>
        <StravaCard
          campaignId={campaign.id}
          lastSyncedAtUtc={campaign.lastSyncedAtUtc}
          onSynced={() => setSyncCount((count) => count + 1)}
          onRecoveryChanged={onRecoveryChanged}
        />
      </section>
    </div>
  )
}
