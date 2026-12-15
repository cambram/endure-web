import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from './api.ts'
import connectButton from './btn_strava_connect_with_orange.svg'

type UserDto = { id: string; email: string; timezone: string; stravaConnected: boolean; createdAtUtc: string }

type StravaStatus = 'loading' | 'connected' | 'disconnected' | 'failed'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

type RecoveryResultDto = { activityId: number; recoveryOverride: boolean | null; isRecovery: boolean }

type ActivityDto = {
  id: number
  name: string
  sportType: string
  distanceM: number
  movingTimeS: number
  totalElevationGainM: number
  startDateLocal: string
  isRecovery: boolean
  recoveryOverride: boolean | null
  d20Roll: number | null
  d20DroppedRoll: number | null
  awards: { stat: string; xp: number; uncappedXp: number | null; paceXp: number | null; heartRateXp: number | null; speedMps: number | null; baselineSpeedMps: number | null; heartRate: number | null; baselineHeartRate: number | null }[]
}

const criticalRolls: Partial<Record<number, { label: string; className: string }>> = {
  20: { label: 'Critical hit', className: 'roll crit-hit' },
  1: { label: 'Critical fail', className: 'roll crit-fail' },
}

function awardTitle(award: ActivityDto['awards'][number]) {
  if (award.paceXp !== null) {
    return `Pace ${award.paceXp} + heart rate ${award.heartRateXp ?? 0} before multipliers`
  }
  if (award.uncappedXp === null) return undefined
  return `Uncapped: +${award.uncappedXp} ${award.stat.toUpperCase()}`
}

function formatPace(speedMps: number) {
  const secondsPerKm = Math.round(1000 / speedMps)
  return `${Math.floor(secondsPerKm / 60)}:${String(secondsPerKm % 60).padStart(2, '0')}/km`
}

function EfficiencyDetail({ award }: { award: ActivityDto['awards'][number] }) {
  if (award.paceXp === null) return null
  return (
    <small className="efficiency-detail">
      {award.speedMps !== null && award.baselineSpeedMps !== null && (
        <span>
          Pace {formatPace(award.speedMps)} vs {formatPace(award.baselineSpeedMps)} baseline: +{award.paceXp} pace XP
        </span>
      )}
      {award.speedMps === null && <span>Pace XP +{award.paceXp}</span>}
      {award.heartRate !== null && award.baselineHeartRate !== null && (
        <span>
          Heart rate {Math.round(award.heartRate)} vs {Math.round(award.baselineHeartRate)} bpm baseline: +{award.heartRateXp ?? 0} heart-rate bonus
        </span>
      )}
      {award.heartRate === null && <span>No heart rate: no heart-rate bonus</span>}
    </small>
  )
}

function ActivityXp({ activity }: { activity: ActivityDto }) {
  if (activity.isRecovery) return <span className="recovery-badge">Recovery</span>
  if (activity.awards.length === 0) return <span className="muted">No XP</span>
  return (
    <span className="xp-chips">
      {activity.awards.map((award) => (
        <span key={award.stat} className="xp-award">
          <span className={award.uncappedXp === null ? 'xp-chip' : 'xp-chip xp-chip-capped'} title={awardTitle(award)}>
            +{award.xp} {award.stat.toUpperCase()}
            {award.uncappedXp !== null && <small> capped</small>}
          </span>
          <EfficiencyDetail award={award} />
        </span>
      ))}
    </span>
  )
}

function KeptDie({ roll }: { roll: number }) {
  const critical = criticalRolls[roll]
  if (critical === undefined) return <span className="roll">{roll}</span>
  return (
    <span className={critical.className} title={critical.label}>
      {roll} <small>{critical.label}</small>
    </span>
  )
}

function D20Roll({ roll, droppedRoll }: { roll: number | null; droppedRoll: number | null }) {
  if (roll === null) return <span className="muted">–</span>
  if (droppedRoll === null) return <KeptDie roll={roll} />
  return (
    <span className="advantage" title={`Rolled with advantage: ${roll} and ${droppedRoll}, the higher die is kept`}>
      <span className="dice">
        <span className="roll dropped-die" aria-label={`dropped ${droppedRoll}`}>
          {droppedRoll}
        </span>
        <KeptDie roll={roll} />
      </span>
      <small>Advantage</small>
    </span>
  )
}

type SyncDto = { skipped: boolean; activityCount: number; lastSyncedAtUtc: string | null }

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`
}

function formatActivityDate(localIso: string) {
  return new Date(localIso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatLastSynced(utcIso: string | null) {
  if (utcIso === null) return 'never'
  return new Date(utcIso.endsWith('Z') ? utcIso : `${utcIso}Z`).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

export function StravaCard({
  campaignId,
  lastSyncedAtUtc,
  onSynced,
  onRecoveryChanged,
}: {
  campaignId: number
  lastSyncedAtUtc: string | null
  onSynced: () => void
  onRecoveryChanged: () => void
}) {
  const [status, setStatus] = useState<StravaStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [activities, setActivities] = useState<ActivityDto[] | null>(null)
  const [lastSynced, setLastSynced] = useState(lastSyncedAtUtc)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    api<UserDto>('/api/users/me').then(
      (user) => setStatus(user.stravaConnected ? 'connected' : 'disconnected'),
      (e) => {
        setError(errorMessage(e))
        setStatus('failed')
      },
    )
    api<ActivityDto[]>(`/api/campaigns/${campaignId}/activities`).then(setActivities, (e) => setError(errorMessage(e)))
  }, [campaignId])

  async function setRecovery(activityId: number, isRecovery: boolean | null) {
    setError(null)
    try {
      const result = await api<RecoveryResultDto>(`/api/activities/${activityId}/recovery`, { method: 'PUT', body: { isRecovery } })
      setActivities((current) =>
        current === null
          ? current
          : current.map((a) =>
              a.id === activityId ? { ...a, isRecovery: result.isRecovery, recoveryOverride: result.recoveryOverride } : a,
            ),
      )
      onRecoveryChanged()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function connect() {
    setError(null)
    try {
      const { url } = await api<{ url: string }>('/api/strava/authorize-url')
      window.location.assign(url)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function syncNow() {
    setError(null)
    setSyncing(true)
    try {
      const result = await api<SyncDto>('/api/strava/sync', { method: 'POST' })
      setLastSynced(result.lastSyncedAtUtc)
      setActivities(await api<ActivityDto[]>(`/api/campaigns/${campaignId}/activities`))
      onSynced()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSyncing(false)
    }
  }

  async function disconnect() {
    setError(null)
    try {
      await api<UserDto>('/api/strava/connection', { method: 'DELETE' })
      setStatus('disconnected')
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (status === 'loading') return null

  return (
    <div className="strava-card">
      {status === 'connected' ? (
        <div className="strava-bar">
          <p className="strava-connected">Strava connected</p>
          <p className="muted">Last synced: {formatLastSynced(lastSynced)}</p>
          <button type="button" onClick={syncNow} disabled={syncing}>
            {syncing ? 'Syncing…' : 'Sync now'}
          </button>
          <button type="button" className="link-button" onClick={disconnect}>
            Disconnect Strava
          </button>
        </div>
      ) : (
        <>
          <p className="muted">Link Strava and your training will appear here.</p>
          {status === 'disconnected' && (
            <button type="button" className="strava-connect" onClick={connect}>
              <img src={connectButton} alt="Connect with Strava" width={237} height={48} />
            </button>
          )}
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {activities !== null && activities.length === 0 && <p className="muted">No activities in this campaign yet.</p>}
      {activities !== null && activities.length > 0 && (
        <table className="activities">
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>Sport</th>
              <th className="num">Distance</th>
              <th className="num">Moving time</th>
              <th className="num">Elevation</th>
              <th>XP</th>
              <th>Recovery</th>
              <th className="num">d20</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((a) => (
              <tr key={a.id}>
                <td>{formatActivityDate(a.startDateLocal)}</td>
                <td>{a.name}</td>
                <td>{a.sportType}</td>
                <td className="num">{number.format(a.distanceM / 1000)} km</td>
                <td className="num">{formatDuration(a.movingTimeS)}</td>
                <td className="num">{number.format(a.totalElevationGainM)} m</td>
                <td>
                  <ActivityXp activity={a} />
                </td>
                <td>
                  <label className="recovery-toggle">
                    <input type="checkbox" checked={a.isRecovery} onChange={(e) => setRecovery(a.id, e.target.checked)} />
                    Recovery
                  </label>
                  {a.recoveryOverride !== null && (
                    <button type="button" className="link-button" onClick={() => setRecovery(a.id, null)}>
                      Use title
                    </button>
                  )}
                </td>
                <td className="num">
                  <D20Roll roll={a.d20Roll} droppedRoll={a.d20DroppedRoll} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export function StravaCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [apiError, setApiError] = useState<string | null>(null)
  const posted = useRef(false) // a code is single-use, so StrictMode's second effect must not post again

  const code = params.get('code')
  const state = params.get('state')
  const scope = params.get('scope') ?? ''
  const error =
    params.get('error') === 'access_denied'
      ? 'You denied access, so Strava was not connected.'
      : !code || !state
        ? 'Strava did not send back a code. Start the connection again from the dashboard.'
        : apiError

  useEffect(() => {
    if (!code || !state || params.get('error') || posted.current) return
    posted.current = true
    api<UserDto>('/api/strava/connect', { method: 'POST', body: { code, state, scope } }).then(
      () => navigate('/', { replace: true }),
      (e) => setApiError(errorMessage(e)),
    )
  }, [code, state, scope, params, navigate])

  if (error === null) return <p className="muted">Connecting Strava…</p>
  return (
    <section className="panel">
      <h1 className="divider-heading">Strava Not Connected</h1>
      <p className="form-error" role="alert">
        {error}
      </p>
      <p>
        <Link to="/">Back to the dashboard</Link>
      </p>
    </section>
  )
}
