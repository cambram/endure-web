import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api } from './api.ts'

export type CharacterClass = 'MountainGoat' | 'UltraNomad' | 'IronWarden'

export type CampaignDto = {
  id: number
  raceName: string
  raceDistanceKm: number
  raceElevationGainM: number
  class: CharacterClass
  suggestedClass: CharacterClass
  bossHp: number
  bossHeight: number
  longRunTargetKm: number
  climbTargetM: number
  startDate: string
  endDate: string
  createdAtUtc: string
}

const characterClasses: Record<CharacterClass, { name: string; suitedTo: string; bonus: string }> = {
  MountainGoat: { name: 'Mountain Goat', suitedTo: 'Steep races', bonus: '+10% VRT XP' },
  UltraNomad: { name: 'Ultra Nomad', suitedTo: 'Long, flatter races', bonus: '+10% END XP' },
  IronWarden: { name: 'Iron Warden', suitedTo: 'Strength focus, injury-prone athletes', bonus: '+10% STR XP' },
}

// Same rule as CampaignRules.SuggestClass in the API: 30 m of climb per km or more. Compared in hundredths of a km so floats never tip the edge.
function suggestClass(distanceKm: number, elevationGainM: number): CharacterClass | null {
  if (!(distanceKm > 0) || !(elevationGainM >= 0)) {
    return null
  }
  return elevationGainM * 100 >= 30 * Math.round(distanceKm * 100) ? 'MountainGoat' : 'UltraNomad'
}

function today() {
  return new Date().toLocaleDateString('en-CA')
}

export function CampaignSetupPage() {
  const navigate = useNavigate()
  const [distanceKm, setDistanceKm] = useState('')
  const [elevationGainM, setElevationGainM] = useState('')
  const [pickedClass, setPickedClass] = useState<CharacterClass | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const suggestedClass = suggestClass(parseFloat(distanceKm), parseFloat(elevationGainM))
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
          raceDistanceKm: Number(distanceKm),
          raceElevationGainM: Number(elevationGainM),
          class: selectedClass,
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
          <label>
            Distance (km)
            <input
              name="raceDistanceKm"
              type="number"
              min="0.01"
              max="9999.99"
              step="0.01"
              value={distanceKm}
              onChange={(event) => setDistanceKm(event.target.value)}
              required
            />
          </label>
          <label>
            Elevation gain (m)
            <input
              name="raceElevationGainM"
              type="number"
              min="0"
              step="1"
              value={elevationGainM}
              onChange={(event) => setElevationGainM(event.target.value)}
              required
            />
          </label>
        </div>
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
          {(Object.keys(characterClasses) as CharacterClass[]).map((characterClass) => {
            const { name, suitedTo, bonus } = characterClasses[characterClass]
            return (
              <label key={characterClass} className="class-option">
                <input
                  type="radio"
                  name="class"
                  value={characterClass}
                  checked={selectedClass === characterClass}
                  onChange={() => setPickedClass(characterClass)}
                  required
                />
                <span className="class-name">
                  {name}
                  {suggestedClass === characterClass && <span className="class-suggested">Suggested</span>}
                </span>
                <span className="muted">{suitedTo}</span>
                <span className="class-bonus">{bonus}</span>
              </label>
            )
          })}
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
