import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { api, ApiError } from './api.ts'
import type { CampaignDto } from './CampaignSetupPage.tsx'

type ActiveCampaign = { status: 'loading' } | { status: 'none' } | { status: 'found'; campaign: CampaignDto }

export function HomePage() {
  const [active, setActive] = useState<ActiveCampaign>({ status: 'loading' })

  useEffect(() => {
    api<CampaignDto>('/api/campaigns/active').then(
      (campaign) => setActive({ status: 'found', campaign }),
      (error) => {
        if (error instanceof ApiError && error.status === 404) {
          setActive({ status: 'none' })
        }
      },
    )
  }, [])

  if (active.status === 'none') {
    return <Navigate to="/campaign/new" replace />
  }

  return (
    <section className="panel">
      <h1 className="divider-heading">Your Campaign Awaits</h1>
      {active.status === 'found' && <p>Your quest: {active.campaign.raceName}</p>}
    </section>
  )
}
