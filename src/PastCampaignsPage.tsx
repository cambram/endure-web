import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from './api.ts'
import type { CampaignDto } from './campaign.ts'

export function PastCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<CampaignDto[]>('/api/campaigns').then(setCampaigns, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [])

  return (
    <section className="panel">
      <p>
        <Link to="/">Back to the dashboard</Link>
      </p>
      <h1 className="divider-heading">Past Campaigns</h1>
      {error !== null && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {campaigns === null && error === null && <p className="muted">Reading the chronicles…</p>}
      {campaigns?.length === 0 && <p className="muted">No campaigns yet.</p>}
      <ul>
        {campaigns?.map((campaign) => (
          <li key={campaign.id}>
            <strong>{campaign.raceName}</strong> <span className="muted">{campaign.contentPackName}</span>
            <br />
            <span className="muted">
              {campaign.startDate} to {campaign.endDate}
            </span>
            {' · '}
            <Link to={`/campaign/${campaign.id}/boss`}>Boss</Link>
            {' · '}
            <Link to={`/campaign/${campaign.id}/weeks`}>Weeks</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
