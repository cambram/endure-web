import { useState, type FormEvent } from 'react'
import { api } from './api.ts'
import type { CampaignDto, ContentPackDemandDto, ContentPackDto } from './campaign.ts'

function PredictionForm({ campaign, demand, onChanged }: { campaign: CampaignDto; demand: ContentPackDemandDto; onChanged: (campaign: CampaignDto) => void }) {
  const current = campaign.raceDemands.find((d) => d.key === demand.key)?.value
  const [value, setValue] = useState(current === undefined ? '' : String(current))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!window.confirm(`Changing your ${demand.label.toLowerCase()} spends 1 of your ${campaign.predictionTokens} prediction tokens. Continue?`)) return
    setSaving(true)
    setError(null)
    try {
      const updated = await api<CampaignDto>(`/api/campaigns/${campaign.id}/race-demands/${demand.key}`, {
        method: 'PUT',
        body: { value: Number(value) },
      })
      onChanged(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>
        {demand.label} ({demand.unit})
        <input
          name={demand.key}
          type="number"
          min={demand.min}
          max={demand.max}
          step={10 ** -demand.decimals}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
      </label>
      <button type="submit" disabled={saving || campaign.predictionTokens < 1}>
        Change prediction
      </button>
      {error !== null && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

export function PredictionPanel({ campaign, pack, onChanged }: { campaign: CampaignDto; pack: ContentPackDto; onChanged: (campaign: CampaignDto) => void }) {
  const predictions = pack.demands.filter((d) => d.isPrediction)
  if (predictions.length === 0) return <p className="muted">This race has no predictions to change.</p>

  return (
    <>
      <p>
        Prediction tokens: <strong>{campaign.predictionTokens}</strong>
      </p>
      {predictions.map((demand) => (
        <p key={demand.key}>
          {demand.label}: <strong>{campaign.raceDemands.find((d) => d.key === demand.key)?.value}</strong> {demand.unit}
        </p>
      ))}
      <p className="muted">Each change spends one token. XP already awarded keeps its value.</p>
      {predictions.map((demand) => (
        <PredictionForm key={`${demand.key}-${campaign.predictionTokens}`} campaign={campaign} demand={demand} onChanged={onChanged} />
      ))}
    </>
  )
}
