export type CharacterClass = 'MountainGoat' | 'UltraNomad' | 'IronWarden'

export type CampaignTargetDto = { key: string; label: string; unit: string; value: number }

export type CampaignDto = {
  id: number
  raceName: string
  raceDistanceKm: number
  raceElevationGainM: number
  class: CharacterClass
  suggestedClass: CharacterClass | null
  contentPackId: string
  contentPackName: string
  bossHp: number
  bossHeight: number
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

export type Stat = 'End' | 'Str' | 'Vrt' | 'Con' | 'Wis'

export const statNames: Record<Stat, string> = {
  End: 'Endurance',
  Str: 'Strength',
  Vrt: 'Vertical',
  Con: 'Constitution',
  Wis: 'Wisdom',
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
}

export type TaperWeekDto = { maxLoadRatio: number; limitSeconds: number; minRestDays: number; kept: boolean }

export type CharacterStatDto = { stat: Stat; totalXp: number; level: number; xpIntoLevel: number; xpForNextLevel: number }

export type CharacterDto = { stats: CharacterStatDto[] }

export const characterClasses: Record<CharacterClass, { name: string; suitedTo: string; bonus: string; bonusStat: Stat }> = {
  MountainGoat: { name: 'Mountain Goat', suitedTo: 'Steep races', bonus: '+10% VRT XP', bonusStat: 'Vrt' },
  UltraNomad: { name: 'Ultra Nomad', suitedTo: 'Long, flatter races', bonus: '+10% END XP', bonusStat: 'End' },
  IronWarden: { name: 'Iron Warden', suitedTo: 'Strength focus, injury-prone athletes', bonus: '+10% STR XP', bonusStat: 'Str' },
}

export type CorruptionDayDto = { date: string; meter: number; isRestDay: boolean; isRecoveryDay: boolean }

export type CorruptionDto = { meter: number; isCorrupted: boolean; days: CorruptionDayDto[] }

export type RecoveryKind = 'Sauna' | 'IceBath' | 'ColdPlunge' | 'Other'

export const recoveryKindNames: Record<RecoveryKind, string> = {
  Sauna: 'Sauna',
  IceBath: 'Ice bath',
  ColdPlunge: 'Cold plunge',
  Other: 'Other',
}

export type RecoveryLogDto = { id: number; recoveryDate: string; kind: RecoveryKind }

export type BossLongestRunDto = { activityId: number; activityName: string; startDateLocal: string; distanceKm: number }

export type BossClimbDayDto = { date: string; climbM: number; activityId: number; activityName: string; activityClimbM: number }

export type BossDto = {
  raceName: string
  hp: number
  height: number
  longRunTargetKm: number
  climbTargetM: number
  longestRun: BossLongestRunDto | null
  biggestClimbDay: BossClimbDayDto | null
  distance: number
  climb: number
  consistency: number
  buff: number
  score: number
}
