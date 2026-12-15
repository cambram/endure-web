import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api } from './api.ts'
import { classBonusText, useContentPacks, type CampaignDto } from './campaign.ts'

function today() {
  return new Date().toLocaleDateString('en-CA')
}

export function CampaignSetupPage() {
  const navigate = useNavigate()
  const [demandValues, setDemandValues] = useState<Record<string, string>>({})
  const [pickedClass, setPickedClass] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<{ path: string; class: string | null } | null>(null)
  const { packs, error: packsError } = useContentPacks()
  const pack = packs?.[0]
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const demands = pack?.demands ?? []
  const demandNumbers = demands.map((demand) => parseFloat(demandValues[demand.key] ?? ''))
  const suggestionPath =
    pack !== undefined && demands.length > 0 && demandNumbers.every((value) => !Number.isNaN(value))
      ? `/api/content-packs/${pack.id}/suggested-class?${demands
          .map((demand, index) => `${demand.key}=${demandNumbers[index]}`)
          .join('&')}`
      : null
  const suggestedClass = suggestion?.path === suggestionPath ? suggestion.class : null

  useEffect(() => {
    if (suggestionPath === null) return
    let current = true
    api<{ class: string | null }>(suggestionPath).then(
      (result) => current && setSuggestion({ path: suggestionPath, class: result.class }),
      () => current && setSuggestion(null),
    )
    return () => {
      current = false
    }
  }, [suggestionPath])

  const selectedClass = pickedClass ?? suggestedClass

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      await api<CampaignDto>('/api/campaigns', {
        method: 'POST',
        body: {
          raceName: String(form.get('raceName')),
          contentPackId: pack?.id,
          raceDemands: Object.fromEntries(demands.map((demand, index) => [demand.key, demandNumbers[index]])),
          class: selectedClass,
          firstEventOfItsKind: form.get('firstEventOfItsKind') !== null,
          startDate: String(form.get('startDate')),
          endDate: String(form.get('endDate')),
        },
      })
      navigate('/', { replace: true })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong.')
      setPending(false)
    }
  }

  return (
    <section className="panel setup-panel">
      <h1 className="divider-heading">Choose Your Quest</h1>
      <p className="muted">Name the A-priority race you are training for. It becomes your campaign's final boss.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Race name
          <input name="raceName" maxLength={200} required />
        </label>
        <div className="form-row">
          {demands.map((demand) => (
            <label key={demand.key}>
              {demand.label} ({demand.unit})
              <input
                name={demand.key}
                type="number"
                min={demand.min}
                max={demand.max}
                step={10 ** -demand.decimals}
                value={demandValues[demand.key] ?? ''}
                onChange={(event) => setDemandValues({ ...demandValues, [demand.key]: event.target.value })}
                required={demand.isRequired}
              />
            </label>
          ))}
        </div>
        <label className="checkbox-row">
          <input name="firstEventOfItsKind" type="checkbox" />
          First race at this distance in this sport (gives 2 prediction tokens instead of 1)
        </label>
        <div className="form-row">
          <label>
            Start date
            <input name="startDate" type="date" defaultValue={today()} required />
          </label>
          <label>
            Race date
            <input name="endDate" type="date" min={today()} required />
          </label>
        </div>

        <fieldset className="class-picker">
          <legend>Character class</legend>
          {pack?.classes.map((characterClass) => (
            <label key={characterClass.key} className="class-option">
              <input
                type="radio"
                name="class"
                value={characterClass.key}
                checked={selectedClass === characterClass.key}
                onChange={() => setPickedClass(characterClass.key)}
                required
              />
              <span className="class-name">
                {characterClass.name}
                {suggestedClass === characterClass.key && <span className="class-suggested">Suggested</span>}
              </span>
              <span className="muted">{characterClass.suitedTo}</span>
              <span className="class-bonus">{classBonusText(pack, characterClass)}</span>
            </label>
          ))}
          {pack === undefined && packsError === null && <p className="muted">Loading classes…</p>}
          {packsError !== null && (
            <p className="form-error" role="alert">
              {packsError}
            </p>
          )}
        </fieldset>

        <p className="class-lock" role="note">
          Your class is locked for the whole campaign. Once you begin, it cannot be changed.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending}>
          Begin campaign
        </button>
      </form>
    </section>
  )
}
