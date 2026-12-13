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

export const characterClasses: Record<CharacterClass, { name: string; suitedTo: string; bonus: string }> = {
  MountainGoat: { name: 'Mountain Goat', suitedTo: 'Steep races', bonus: '+10% VRT XP' },
  UltraNomad: { name: 'Ultra Nomad', suitedTo: 'Long, flatter races', bonus: '+10% END XP' },
  IronWarden: { name: 'Iron Warden', suitedTo: 'Strength focus, injury-prone athletes', bonus: '+10% STR XP' },
}
