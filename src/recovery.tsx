import { useEffect, useState, type FormEvent } from 'react'
import { api } from './api.ts'
import { recoveryKindNames, type CorruptionDto, type RecoveryKind, type RecoveryLogDto } from './campaign.ts'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.'
}

function formatDay(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function todayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function CorruptionCard({ campaignId }: { campaignId: number }) {
  const [corruption, setCorruption] = useState<CorruptionDto | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<CorruptionDto>(`/api/campaigns/${campaignId}/corruption`).then(setCorruption, (e) => setError(errorMessage(e)))
  }, [campaignId])

  if (error !== null) {
    return (
      <p className="form-error" role="alert">
        {error}
      </p>
    )
  }
  if (corruption === null) return <p className="muted">Reading the corruption meter…</p>

  const level = corruption.isCorrupted ? 'corrupted' : corruption.meter >= 60 ? 'high' : corruption.meter >= 30 ? 'rising' : 'low'
  const days = corruption.days.slice(-30)

  return (
    <div className={`corruption corruption-${level}`}>
      <p className="corruption-value">{corruption.meter} / 100</p>
      <meter className="corruption-meter" min={0} max={100} value={corruption.meter} aria-label="Corruption meter" />
      {corruption.isCorrupted ? (
        <p className="corruption-warning" role="alert">
          Corrupted: XP halved
        </p>
      ) : (
        corruption.meter >= 60 && <p className="corruption-warning">Corruption is rising. At 100 your XP is halved.</p>
      )}
      <p className="muted">Rest days and recovery sessions cleanse corruption: 30 for a rest day, 15 for a recovery day.</p>
      {days.length > 0 && (
        <ol className="corruption-days" aria-label="Corruption at the end of each of the last 30 days">
          {days.map((day) => (
            <li
              key={day.date}
              className={day.meter >= 100 ? 'corruption-day corruption-day-full' : 'corruption-day'}
              style={{ height: `${Math.max(day.meter, 3)}%` }}
              title={`${formatDay(day.date)}: ${day.meter}${day.isRestDay ? ', rest day' : ''}${day.isRecoveryDay ? ', recovery' : ''}${day.longRunSpike ? `, long-run spike ${Math.round(day.longRunSpike.ratio * 100)}% by ${day.longRunSpike.measure === 'DistanceKm' ? 'distance' : 'time'}, +${day.longRunSpike.corruptionGained}` : ''}`}
            />
          ))}
        </ol>
      )}
    </div>
  )
}

export function RecoveryPanel({ onChanged }: { onChanged: () => void }) {
  const [logs, setLogs] = useState<RecoveryLogDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [date, setDate] = useState(todayIso())
  const [kind, setKind] = useState<RecoveryKind>('Sauna')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    api<RecoveryLogDto[]>('/api/recovery-logs').then(setLogs, (e) => setError(errorMessage(e)))
  }, [])

  async function add(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await api('/api/recovery-logs', { method: 'POST', body: { recoveryDate: date, kind } })
      setLogs(await api<RecoveryLogDto[]>('/api/recovery-logs'))
      onChanged()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setPending(false)
    }
  }

  async function remove(id: number) {
    setError(null)
    try {
      await api(`/api/recovery-logs/${id}`, { method: 'DELETE' })
      setLogs((current) => (current === null ? current : current.filter((log) => log.id !== id)))
      onChanged()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div className="recovery-panel">
      <form className="auth-form recovery-form" onSubmit={add}>
        <label>
          Date
          <input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label>
          Kind
          <select value={kind} onChange={(e) => setKind(e.target.value as RecoveryKind)}>
            {Object.entries(recoveryKindNames).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={pending}>
          Log recovery
        </button>
      </form>
      {error !== null && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {logs !== null && logs.length === 0 && <p className="muted">No recovery sessions logged yet.</p>}
      {logs !== null && logs.length > 0 && (
        <ul className="recovery-logs">
          {logs.map((log) => (
            <li key={log.id}>
              <span>{formatDay(log.recoveryDate)}</span>
              <span className="recovery-badge">{recoveryKindNames[log.kind]}</span>
              <button type="button" className="link-button" onClick={() => remove(log.id)} aria-label={`Delete ${recoveryKindNames[log.kind]} on ${log.recoveryDate}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
