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
  currentWeek: number | null
  totalWeeks: number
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
}

export type CharacterStatDto = { stat: Stat; totalXp: number; level: number; xpIntoLevel: number; xpForNextLevel: number }

export type CharacterDto = { stats: CharacterStatDto[] }

export const characterClasses: Record<CharacterClass, { name: string; suitedTo: string; bonus: string; bonusStat: Stat }> = {
  MountainGoat: { name: 'Mountain Goat', suitedTo: 'Steep races', bonus: '+10% VRT XP', bonusStat: 'Vrt' },
  UltraNomad: { name: 'Ultra Nomad', suitedTo: 'Long, flatter races', bonus: '+10% END XP', bonusStat: 'End' },
  IronWarden: { name: 'Iron Warden', suitedTo: 'Strength focus, injury-prone athletes', bonus: '+10% STR XP', bonusStat: 'Str' },
}
