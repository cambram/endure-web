import { useEffect, useState } from 'react'
import { api } from './api.ts'

export type CampaignTargetDto = { key: string; label: string; unit: string; value: number }

export type CampaignDto = {
  id: number
  raceName: string
  class: string
  suggestedClass: string | null
  contentPackId: string
  contentPackName: string
  predictionTokens: number
  raceDemands: BossDemandDto[]
  targets: CampaignTargetDto[]
  startDate: string
  endDate: string
  isFinished: boolean
  currentWeek: number | null
  totalWeeks: number
  taperStartWeek: number
  daysUntilRace: number
  lastSyncedAtUtc: string | null
  createdAtUtc: string
}

export type CampaignWeekDto = {
  number: number
  startDate: string
  endDate: string
  isComplete: boolean
  sessions: number
  sessionsToQualify: number
  trainingLoadSeconds: number
  restDays: string[]
  qualifies: boolean
  streak: number
  conXp: number
  wisXp: number
  loadRatio: number | null
  corruptionGained: number
  taper: TaperWeekDto | null
  indicators?: WeekIndicatorDto[]
  longRunSpikes?: WeekSpikeDto[]
}

export type WeekSpikeDto = { date: string; measure: 'DistanceKm' | 'MovingMinutes'; ratio: number; corruptionGained: number }

export type WeekIndicatorDto = {
  label?: string
  kind: 'LongSessionShare' | 'BackToBackShare'
  measure: string
  sessions: number
  minSessions: number
  share: number | null
  bandLow: number
  bandHigh: number
  balanced: boolean
}

export type TaperWeekDto = { maxLoadRatio: number; limitSeconds: number; minRestDays: number; kept: boolean }

export type CharacterStatDto = { stat: string; name: string; abbreviation: string; description: string; totalXp: number; level: number; xpIntoLevel: number; xpForNextLevel: number }

export type CharacterDto = { characterLevel: number; stats: CharacterStatDto[] }

export type LongRunSpikeDto = { measure: 'DistanceKm' | 'MovingMinutes'; ratio: number; corruptionGained: number }
export type CorruptionDayDto = { date: string; meter: number; isRestDay: boolean; isRecoveryDay: boolean; longRunSpike?: LongRunSpikeDto }

export type CorruptionDto = { meter: number; isCorrupted: boolean; days: CorruptionDayDto[] }

export type RecoveryKind = 'Sauna' | 'IceBath' | 'ColdPlunge' | 'Other'

export const recoveryKindNames: Record<RecoveryKind, string> = {
  Sauna: 'Sauna',
  IceBath: 'Ice bath',
  ColdPlunge: 'Cold plunge',
  Other: 'Other',
}

export type RecoveryLogDto = { id: number; recoveryDate: string; kind: RecoveryKind }

export type BossDemandDto = { key: string; label: string; unit: string; value: number }

export type BossBestDto = { date: string; activityId: number; activityName: string; activityValue: number }

export type BossReadinessPartDto = {
  key: string
  label: string
  description: string
  unit: string
  value: number
  best: number
  target: number
  bestBy: BossBestDto | null
}

export type BossDto = {
  raceName: string
  demands: BossDemandDto[]
  readinessParts: BossReadinessPartDto[]
  buff: number
  score: number
}

export type ContentPackStatDto = { key: string; abbreviation: string; name: string; description: string }

export type ContentPackClassDto = { key: string; name: string; suitedTo: string; bonusStat: string; bonus: number }

export type ContentPackDemandDto = { key: string; label: string; unit: string; min: number; max: number; decimals: number; isRequired: boolean; default: number | null; requiredWhenKey: string | null; requiredWhenAbove: number; isPrediction: boolean }

export type ContentPackTargetBracketTableDto = { demand: string; appliesTo: string[]; brackets: { overValue: number; targetShare: number }[] }

export type ContentPackDto = {
  id: string
  name: string
  description: string
  stats: ContentPackStatDto[]
  classes: ContentPackClassDto[]
  demands: ContentPackDemandDto[]
  targetBrackets: ContentPackTargetBracketTableDto[]
}

export function classBonusText(pack: ContentPackDto, characterClass: ContentPackClassDto) {
  const stat = pack.stats.find((s) => s.key === characterClass.bonusStat)
  return `+${Math.round(characterClass.bonus * 100)}% ${stat?.abbreviation ?? characterClass.bonusStat} XP`
}

export function useContentPacks() {
  const [packs, setPacks] = useState<ContentPackDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<ContentPackDto[]>('/api/content-packs').then(setPacks, (e) =>
      setError(e instanceof Error ? e.message : 'Something went wrong.'),
    )
  }, [])

  return { packs, error }
}
