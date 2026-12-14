import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from './api.ts'
import type { BossDto } from './campaign.ts'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

function formatDay(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ReadinessBar({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <li className="readiness-part">
      <div className="readiness-part-head">
        <span className="readiness-part-label">{label}</span>
        <span>{Math.round(value * 100)}%</span>
      </div>
      <meter className="readiness-meter" min={0} max={1} value={value} aria-label={`${label} readiness`} />
      <p className="muted">{detail}</p>
    </li>
  )
}

export function BossPage() {
  const { id } = useParams()
  const [boss, setBoss] = useState<BossDto | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<BossDto>(`/api/campaigns/${id}/boss`).then(setBoss, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [id])

  return (
    <section className="panel boss-page">
      <p>
        <Link to="/">Back to the dashboard</Link>
      </p>
      {error !== null && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {boss === null && error === null && <p className="muted">Scouting the boss…</p>}
      {boss !== null && (
        <>
          <p className="eyebrow">Final boss</p>
          <div className="diamond" aria-hidden="true" />
          <h1 className="boss-name">{boss.raceName}</h1>
          <p className="boss-stats">
            HP {number.format(boss.hp)}, Height {number.format(boss.height)}
          </p>

          <p className="readiness-score" aria-label="Readiness score">
            {boss.score}
            <span className="muted"> / 100</span>
          </p>
          <p className="muted">Readiness{boss.buff > 0 && ` (includes +${boss.buff} battle-ready buff)`}</p>

          <ul className="readiness-parts">
            <ReadinessBar
              label="Distance"
              value={boss.distance}
              detail={
                boss.longestRun === null
                  ? `No runs yet. Target ${number.format(boss.longRunTargetKm)} km.`
                  : `Longest run ${number.format(boss.longestRun.distanceKm)} km of ${number.format(boss.longRunTargetKm)} km: ${boss.longestRun.activityName}, ${formatDay(boss.longestRun.startDateLocal)}`
              }
            />
            <ReadinessBar
              label="Climb"
              value={boss.climb}
              detail={
                boss.biggestClimbDay === null
                  ? `No runs yet. Target ${number.format(boss.climbTargetM)} m.`
                  : `Biggest climb day ${number.format(boss.biggestClimbDay.climbM)} m of ${number.format(boss.climbTargetM)} m on ${formatDay(boss.biggestClimbDay.date)}, led by ${boss.biggestClimbDay.activityName} (${number.format(boss.biggestClimbDay.activityClimbM)} m)`
              }
            />
            <ReadinessBar
              label="Consistency"
              value={boss.consistency}
              detail="Qualifying weeks among the last 4 completed weeks."
            />
          </ul>
        </>
      )}
    </section>
  )
}
