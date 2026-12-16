import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PackIcon } from './PackIcon.tsx'
import { api } from './api.ts'
import { classBonusText, useContentPacks, type CampaignDto, type ContentPackDemandDto } from './campaign.ts'

function today() {
  return new Date().toLocaleDateString('en-CA')
}

export function CampaignSetupPage() {
  const navigate = useNavigate()
  const [demandValues, setDemandValues] = useState<Record<string, string>>({})
  const [pickedClass, setPickedClass] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<{ path: string; class: string | null } | null>(null)
  const [packId, setPackId] = useState<string | null>(null)
  const [firstEvent, setFirstEvent] = useState(false)
  const { packs, error: packsError } = useContentPacks()
  const pack = packs?.find((p) => p.id === packId)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const allDemands = pack?.demands ?? []
  const valueOf = (key: string) => parseFloat(demandValues[key] ?? String(allDemands.find((d) => d.key === key)?.default ?? ''))
  const demands = allDemands.filter(
    (demand) => demand.requiredWhenKey === null || valueOf(demand.requiredWhenKey) > demand.requiredWhenAbove,
  )
  const isRequired = (demand: ContentPackDemandDto) => demand.isRequired || demand.requiredWhenKey !== null
  const hasManyTables = (pack?.targetBrackets.length ?? 0) > 1
  const distanceKeys = hasManyTables ? (pack?.targetBrackets ?? []).flatMap((table) => table.appliesTo) : []
  const stageTargets = (pack?.targetBrackets ?? []).flatMap((table) => {
    const tableValue = valueOf(table.demand)
    const bracket = table.brackets.filter((b) => tableValue > b.overValue).at(-1)
    if (!(demands.some((d) => d.requiredWhenKey !== null) || hasManyTables) || bracket === undefined) return []
    return table.appliesTo
      .filter((key) => demands.some((d) => d.key === key && !Number.isNaN(valueOf(key))))
      .map((key) => ({ demand: demands.find((d) => d.key === key)!, target: valueOf(key) * bracket.targetShare, share: bracket.targetShare }))
  })
  const demandInput = (demand: ContentPackDemandDto) => (
    <label key={demand.key}>
      {demand.label} ({demand.unit}){!isRequired(demand) && ' (optional)'}
      <input
        name={demand.key}
        type="number"
        min={demand.min}
        max={demand.max}
        step={10 ** -demand.decimals}
        value={demandValues[demand.key] ?? demand.default ?? ''}
        onChange={(event) => setDemandValues({ ...demandValues, [demand.key]: event.target.value })}
        required={isRequired(demand)}
      />
    </label>
  )
  const hasPrediction = demands.some((demand) => demand.isPrediction)

  function pickPack(id: string) {
    setPackId(id)
    setDemandValues({})
    setPickedClass(null)
  }
  const demandNumbers = demands.map((demand) => valueOf(demand.key))
  const suggestionPath =
    pack !== undefined &&
    demands.length > 0 &&
    demands.every((demand, index) => !isRequired(demand) || !Number.isNaN(demandNumbers[index]))
      ? `/api/content-packs/${pack.id}/suggested-class?${demands
          .map((demand, index) => [demand.key, demandNumbers[index]] as const)
          .filter(([, value]) => !Number.isNaN(value))
          .map(([key, value]) => `${key}=${value}`)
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
  const noSuggestion = suggestionPath !== null && suggestion?.path === suggestionPath && suggestion.class === null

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
          firstEventOfItsKind: hasPrediction && firstEvent,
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
        <fieldset className="class-picker">
          <legend>Choose a content pack</legend>
          {packs?.map((p) => (
            <label key={p.id} className="class-option">
              <input type="radio" name="pack" value={p.id} checked={packId === p.id} onChange={() => pickPack(p.id)} required />
              <span className="class-name">
                <PackIcon packId={p.id} />
                {p.name}
              </span>
              <span className="muted">{p.description}</span>
              <span className="class-bonus">{p.stats.map((stat) => stat.abbreviation).join(' · ')}</span>
            </label>
          ))}
          {packs === null && packsError === null && <p className="muted">Loading packs…</p>}
          {packsError !== null && (
            <p className="form-error" role="alert">
              {packsError}
            </p>
          )}
        </fieldset>
        {pack !== undefined && (
          <>
            <label>
              Race name
              <input name="raceName" maxLength={200} required />
            </label>
            {distanceKeys.length > 0 && (
              <fieldset className="class-picker">
                <legend>Race distances</legend>
                <div className="form-row">{demands.filter((demand) => distanceKeys.includes(demand.key)).map(demandInput)}</div>
              </fieldset>
            )}
            <div className="form-row">{demands.filter((demand) => !distanceKeys.includes(demand.key)).map(demandInput)}</div>
            {stageTargets.length > 0 && (
              <p className="muted" role="note">
                Training targets:{' '}
                {stageTargets.map((t) => `${t.demand.label.replace('Longest stage ', '').replace(' distance', '').toLowerCase()} ${Math.round(t.target * 100) / 100} ${t.demand.unit} (${Math.round(t.share * 100)}%)`).join(', ')}
              </p>
            )}
            {hasPrediction && (
              <label className="checkbox-row">
                <input type="checkbox" checked={firstEvent} onChange={(event) => setFirstEvent(event.target.checked)} />
                First race at this distance in this sport
              </label>
            )}
            {hasPrediction && (
              <p className="muted" role="note">
                This gives you {firstEvent ? '2 prediction tokens' : '1 prediction token'} to change your predicted time later (2 for a
                first race, otherwise 1).
              </p>
            )}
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
              {noSuggestion && <p className="muted">This pack has no suggestion. Pick the class you want to grow.</p>}
              {pack.classes.map((characterClass) => (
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
          </>
        )}
      </form>
    </section>
  )
}
