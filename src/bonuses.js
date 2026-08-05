export const BONUS_CATEGORIES = [
  { key: 'color14', label: '14 de couleur capturé', points: 10, max: 3 },
  { key: 'black14', label: '14 noir capturé', points: 20, max: 1 },
  {
    key: 'pirateByKing',
    label: 'Pirate capturé par le Roi Pirate',
    points: 30,
    max: 5,
  },
  {
    key: 'kingByPirate',
    label: 'Roi Pirate capturé par un Pirate',
    points: 30,
    max: 1,
  },
  {
    key: 'kingByMermaid',
    label: 'Roi Pirate capturé par la Sirène',
    points: 50,
    max: 1,
  },
  { key: 'card8', label: '8 de couleur capturé', points: 5, max: 3 },
  { key: 'card7', label: '7 de couleur capturé', points: -5, max: 3 },
  {
    key: 'davyJones',
    label: 'Casier de Davy Jones (Léviathan détruit)',
    points: 20,
    max: 5,
  },
]

export const LOOT_POINTS = 20
export const MAX_LOOT_EVENTS = 2

export function freshBonus() {
  return Object.fromEntries(BONUS_CATEGORIES.map((c) => [c.key, 0]))
}

export function bonusTotal(bonus) {
  return BONUS_CATEGORIES.reduce(
    (sum, c) => sum + (bonus[c.key] || 0) * c.points,
    0
  )
}

export function bonusLines(bonus) {
  return BONUS_CATEGORIES.filter((c) => bonus[c.key] > 0).map((c) => ({
    label: c.label,
    count: bonus[c.key],
    points: c.points * bonus[c.key],
  }))
}
