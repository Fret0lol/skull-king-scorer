export function computeScore(round, bid, won, bonus) {
  bonus = bonus || 0
  let base
  if (bid === 0) {
    base = won === 0 ? 10 * round : -10 * round
  } else if (won === bid) {
    base = 20 * bid
  } else {
    base = -10 * Math.abs(bid - won)
  }
  return base + bonus
}
