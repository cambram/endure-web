const glyphs: Record<string, string> = {
  'trail-running': 'M3 19 L9 8 L13 14 L16 10 L21 19 Z',
  'road-running': 'M8 21 L10 3 H14 L16 21 M12 7 V9 M12 12 V14 M12 17 V19',
  'mountain-biking': 'M2 17 A3.5 3.5 0 1 0 9 17 A3.5 3.5 0 1 0 2 17 M15 17 A3.5 3.5 0 1 0 22 17 A3.5 3.5 0 1 0 15 17 M5.5 17 L10 8 H14 L18.5 17 M10 8 L12 17 H18.5',
}

export function PackIcon({ packId }: { packId: string }) {
  const glyph = glyphs[packId]
  if (glyph === undefined) return null
  return (
    <svg className="pack-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d={glyph} />
    </svg>
  )
}
