export const BONUS_CATEGORIES = [
  {
    key: 'color14',
    label: '14 de couleur capturé',
    points: 10,
    max: 3,
    group: 'base',
  },
  {
    key: 'black14',
    label: '14 noir capturé',
    points: 20,
    max: 1,
    group: 'base',
  },
  {
    key: 'mermaidByPirate',
    label: 'Sirène capturée par un pirate',
    points: 20,
    max: 2,
    group: 'base',
  },
  {
    key: 'pirateByKing',
    label: 'Pirate capturé par le Skull King',
    points: 30,
    max: 5,
    group: 'base',
  },
  {
    key: 'kingByMermaid',
    label: 'Skull King capturé par la Sirène',
    points: 40,
    max: 1,
    group: 'base',
  },
  {
    key: 'extraPoints',
    label: 'Points supplémentaires',
    points: 5,
    max: 10,
    group: 'other',
  },
  {
    key: 'card8',
    label: '8 de couleur capturé',
    points: 5,
    max: 3,
    group: 'extension',
  },
  {
    key: 'card7',
    label: '7 de couleur capturé',
    points: -5,
    max: 3,
    group: 'extension',
  },
  {
    key: 'davyJones',
    label: 'Casier de Davy Jones (Léviathan détruit)',
    points: 20,
    max: 5,
    group: 'extension',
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
