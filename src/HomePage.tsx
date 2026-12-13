import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { api, ApiError } from './api.ts'
import { characterClasses, type CampaignDto } from './campaign.ts'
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
      return <CampaignDashboard campaign={active.campaign} />
  }
}

function CampaignDashboard({ campaign }: { campaign: CampaignDto }) {
  const characterClass = characterClasses[campaign.class]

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
      </section>

      <section className="panel countdown">
        <p className="countdown-days">
          {campaign.daysUntilRace === 0 ? 'Race day' : plural(campaign.daysUntilRace, 'day')}
        </p>
        <p className="muted">{campaign.daysUntilRace === 0 ? 'The boss awaits today.' : 'until the race'}</p>
        <p className="countdown-week">
          {campaign.currentWeek === null
            ? `Campaign begins ${formatDate(campaign.startDate)}`
            : `Week ${campaign.currentWeek} of ${campaign.totalWeeks}`}
        </p>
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
        <h2 className="divider-heading">Activities</h2>
        <StravaCard campaignId={campaign.id} lastSyncedAtUtc={campaign.lastSyncedAtUtc} />
      </section>
    </div>
  )
}
