export const MODES = {
  classic: {
    label: 'Classique',
    description: 'Manches de 1 à 10 cartes.',
    buildSequence: (numRounds) =>
      Array.from({ length: numRounds }, (_, i) => i + 1),
    configurableRounds: true,
  },
  noOdd: {
    label: "Pas d'impair",
    description: 'Manches paires (2 à 10), chacune jouée deux fois.',
    buildSequence: () => [2, 2, 4, 4, 6, 6, 8, 8, 10, 10],
    configurableRounds: false,
  },
  battleReady: {
    label: 'Prêt au combat',
    description: '5 manches, de 6 à 10 cartes.',
    buildSequence: () => [6, 7, 8, 9, 10],
    configurableRounds: false,
  },
  lightningStrike: {
    label: 'Attaque éclair',
    description: '5 manches de 5 cartes.',
    buildSequence: () => [5, 5, 5, 5, 5],
    configurableRounds: false,
  },
  barrage: {
    label: 'Tir de barrage',
    description: '10 manches à 10 cartes.',
    buildSequence: () => Array(10).fill(10),
    configurableRounds: false,
  },
  whirlwind: {
    label: 'Tourbillon',
    description: '2 manches de 9 cartes, puis 7, 5, 3 et 1 carte.',
    buildSequence: () => [9, 9, 7, 5, 3, 1],
    configurableRounds: false,
  },
  bedtime: {
    label: "L'heure du dodo",
    description: '1 manche d\'une carte.',
    buildSequence: () => [1],
    configurableRounds: false,
  },
}
