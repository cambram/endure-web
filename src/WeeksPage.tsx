import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from './api.ts'
import type { CampaignWeekDto, TaperWeekDto, WeekIndicatorDto, WeekSpikeDto } from './campaign.ts'

function formatDay(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function formatLoad(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  return `${hours}h ${String(minutes).padStart(2, '0')}m`
}

function AdvantageHint({ week }: { week: CampaignWeekDto }) {
  if (week.qualifies) return <p className="week-qualifies">Next week's rolls will have advantage.</p>
  const missing = week.sessionsToQualify - week.sessions
  return (
    <p className="muted">
      {missing} more {missing === 1 ? 'session' : 'sessions'} this week to roll with advantage next week.
    </p>
  )
}

function TaperStatus({ week, taper }: { week: CampaignWeekDto; taper: TaperWeekDto }) {
  const loadOk = week.trainingLoadSeconds <= taper.limitSeconds
  const restOk = week.restDays.length >= taper.minRestDays
  const verdict = week.isComplete ? (taper.kept ? 'Taper kept: +100 WIS.' : 'Taper not kept.') : taper.kept ? 'On track.' : 'Not on track yet.'
  return (
    <div className="week-taper">
      <p className="week-qualifies">Taper week. {verdict}</p>
      <p className={loadOk ? undefined : 'form-error'}>
        Load {formatLoad(week.trainingLoadSeconds)} of the {Math.round(taper.maxLoadRatio * 100)}% limit, {formatLoad(taper.limitSeconds)}
      </p>
      <p className={restOk ? undefined : 'form-error'}>
        Rest days {week.restDays.length} of {taper.minRestDays}
      </p>
    </div>
  )
}

function IndicatorLine({ indicator }: { indicator: WeekIndicatorDto }) {
  const label = indicator.label ?? (indicator.kind === 'LongSessionShare' ? 'Long-run share' : 'Back-to-back share')
  const band = `${Math.round(indicator.bandLow * 100)}% to ${Math.round(indicator.bandHigh * 100)}%`
  if (indicator.share === null && indicator.sessions >= indicator.minSessions) {
    return (
      <p className="muted">
        {label}: no {indicator.measure === 'DistanceKm' ? 'distance' : 'time'} logged this week
      </p>
    )
  }
  if (indicator.share === null) {
    return (
      <p className="muted">
        {label}: needs {indicator.minSessions} sessions ({indicator.sessions} so far)
      </p>
    )
  }
  return (
    <p className={indicator.balanced ? 'week-qualifies' : 'muted'}>
      {label}: {Math.round(indicator.share * 100)}% ({indicator.balanced ? 'balanced' : 'not balanced'}, guide {band})
    </p>
  )
}

function SpikeLine({ spike }: { spike: WeekSpikeDto }) {
  const measure = spike.measure === 'MovingMinutes' ? 'time' : 'distance'
  return (
    <p className="form-error">
      Long-run spike on {formatDay(spike.date)}: {Math.round(spike.ratio * 100)}% of your longest run in the previous 30 days, by {measure}.{' '}
      <span className="corruption-gained">+{spike.corruptionGained} corruption</span>
    </p>
  )
}

function WeekCard({ week }: { week: CampaignWeekDto }) {
  const spikeCorruption = (week.longRunSpikes ?? []).reduce((total, spike) => total + spike.corruptionGained, 0)
  const corruptionGained = week.corruptionGained + spikeCorruption
  return (
    <li className={week.isComplete ? 'week-card' : 'week-card week-card-current'}>
      <h3>
        Week {week.number} {!week.isComplete && <span className="muted">(current)</span>}
      </h3>
      <p className="muted">
        {formatDay(week.startDate)} – {formatDay(week.endDate)}
      </p>
      {week.isComplete ? (
        week.qualifies && <p className="week-qualifies">Qualifying week: the next week's rolls have advantage.</p>
      ) : (
        <>
          <p>
            {week.sessions} of {week.sessionsToQualify} sessions
          </p>
          <AdvantageHint week={week} />
        </>
      )}
      {week.taper !== null && <TaperStatus week={week} taper={week.taper} />}
      {week.indicators?.map((indicator) => (
        <IndicatorLine key={indicator.label ?? indicator.kind} indicator={indicator} />
      ))}
      {week.longRunSpikes?.map((spike) => (
        <SpikeLine key={spike.date} spike={spike} />
      ))}
      <dl className="week-stats">
        <div>
          <dt className="muted">Sessions</dt>
          <dd>{week.sessions}</dd>
        </div>
        <div>
          <dt className="muted">Training load</dt>
          <dd>{formatLoad(week.trainingLoadSeconds)}</dd>
        </div>
        <div>
          <dt className="muted">Rest days</dt>
          <dd title={week.restDays.map(formatDay).join(', ')}>{week.restDays.length}</dd>
        </div>
        <div>
          <dt className="muted">Streak</dt>
          <dd>{week.streak}</dd>
        </div>
        <div>
          <dt className="muted">Load ratio</dt>
          <dd>{week.loadRatio === null ? '–' : week.loadRatio.toFixed(2)}</dd>
        </div>
        <div>
          <dt className="muted">Corruption gained</dt>
          <dd
            className={corruptionGained > 0 ? 'corruption-gained' : undefined}
            title={`Load ${week.corruptionGained} + long-run spikes ${spikeCorruption}`}
          >
            +{corruptionGained}
          </dd>
        </div>
        <div>
          <dt className="muted">CON earned</dt>
          <dd>+{week.conXp} XP</dd>
        </div>
        <div>
          <dt className="muted">WIS earned</dt>
          <dd>+{week.wisXp} XP</dd>
        </div>
      </dl>
    </li>
  )
}

export function WeeksPage() {
  const { id } = useParams()
  const [weeks, setWeeks] = useState<CampaignWeekDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<CampaignWeekDto[]>(`/api/campaigns/${id}/weeks`).then(setWeeks, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [id])

  return (
    <section className="panel">
      <h1 className="divider-heading">Campaign Weeks</h1>
      <p>
        <Link to="/">Back to the dashboard</Link>
      </p>
      {error !== null && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {weeks === null && error === null && <p className="muted">Reading the campaign log…</p>}
      {weeks !== null && weeks.length === 0 && <p className="muted">The campaign has not begun yet.</p>}
      {weeks !== null && weeks.length > 0 && (
        <ul className="week-cards">
          {weeks.toReversed().map((week) => (
            <WeekCard key={week.number} week={week} />
          ))}
        </ul>
      )}
    </section>
  )
}
