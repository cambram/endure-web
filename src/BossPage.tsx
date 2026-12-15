import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from './api.ts'
import type { BossDto, BossReadinessPartDto } from './campaign.ts'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

function formatDay(isoDate: string) {
  return new Date(isoDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ReadinessBar({ label, description, value, detail }: { label: string; description: string; value: number; detail: string }) {
  return (
    <li className="readiness-part">
      <div className="readiness-part-head">
        <span className="readiness-part-label">{label}</span>
        <span>{Math.round(value * 100)}%</span>
      </div>
      <meter className="readiness-meter" min={0} max={1} value={value} aria-label={`${label} readiness`} />
      <p className="muted">{description}</p>
      <p className="muted">{detail}</p>
    </li>
  )
}

function partDetail(part: BossReadinessPartDto, showBest: boolean) {
  const target = `${number.format(part.target)} ${part.unit}`
  if (!showBest) return `Target ${target}.`
  if (part.bestBy === null && part.unit === 'weeks') return `${number.format(part.best)} of ${target} qualified.`
  if (part.bestBy === null && part.best > 0) return `Best ${number.format(part.best)} of ${target}, over one campaign week.`
  if (part.bestBy === null) return `Nothing yet. Target ${target}.`
  return `Best ${number.format(part.best)} of ${target}: ${part.bestBy.activityName} (${number.format(part.bestBy.activityValue)} ${part.unit}), ${formatDay(part.bestBy.date)}`
}

export function ReadinessParts({ boss, showBest }: { boss: BossDto; showBest: boolean }) {
  return (
    <ul className="readiness-parts">
      {boss.readinessParts.map((part) => (
        <ReadinessBar key={part.key} label={part.label} description={part.description} value={part.value} detail={partDetail(part, showBest)} />
      ))}
    </ul>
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
          <ul className="boss-stats">
            {boss.demands.map((d) => (
              <li key={d.key}>
                {d.label} {number.format(d.value)} {d.unit}
              </li>
            ))}
          </ul>

          <p className="readiness-score" aria-label="Readiness score">
            {boss.score}
            <span className="muted"> / 100</span>
          </p>
          <p className="muted">Readiness{boss.buff > 0 && ` (includes +${boss.buff} battle-ready buff)`}</p>

          <ReadinessParts boss={boss} showBest />
        </>
      )}
    </section>
  )
}
