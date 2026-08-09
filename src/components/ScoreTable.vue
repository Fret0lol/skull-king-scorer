<script setup>
import { computed, reactive } from 'vue'

const props = defineProps({
  players: { type: Array, required: true },
  rounds: { type: Array, required: true }, // array of arrays: rounds[r][playerIndex] = { score, bonusTotal, bonusLines, bid, won }
})

const totals = computed(() =>
  props.players.map((_, pi) =>
    props.rounds.reduce((sum, r) => sum + (r[pi]?.score ?? 0), 0)
  )
)

const maxTotal = computed(() =>
  totals.value.length ? Math.max(...totals.value) : null
)

const order = computed(() =>
  props.players
    .map((_, pi) => pi)
    .sort((a, b) => totals.value[b] - totals.value[a])
)

function signed(n) {
  return `${n > 0 ? '+' : ''}${n}`
}

function bonusLines(s) {
  if (!s.bonusLines?.length) return [{ text: 'Aucun bonus', total: false }]
  return [
    ...s.bonusLines.map((l) => ({
      text: `${l.label}${l.count > 1 ? ` x${l.count}` : ''} : ${signed(l.points)}`,
      total: false,
    })),
    { text: `Total bonus : ${signed(s.bonusTotal)}`, total: true },
  ]
}

const tooltip = reactive({ visible: false, lines: [], top: 0, left: 0 })

function showTooltip(event, s) {
  const rect = event.currentTarget.getBoundingClientRect()
  tooltip.lines = bonusLines(s)
  tooltip.top = rect.top
  tooltip.left = rect.left + rect.width / 2
  tooltip.visible = true
}

function hideTooltip() {
  tooltip.visible = false
}
</script>

<template>
  <div class="score-table-wrap">
    <table class="score-table">
      <thead>
        <tr>
          <th class="round-col">M.</th>
          <th v-for="pi in order" :key="pi">{{ players[pi] }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(r, ri) in rounds" :key="ri">
          <td class="round-col">{{ ri + 1 }}</td>
          <td
            v-for="pi in order"
            :key="pi"
            class="score-cell"
            :class="{ negative: r[pi].score < 0, positive: r[pi].score > 0 }"
            @mouseenter="showTooltip($event, r[pi])"
            @mouseleave="hideTooltip"
          >
            {{ r[pi].score > 0 ? '+' : '' }}{{ r[pi].score
            }}<span v-if="r[pi].bonusTotal" class="bonus-mark">*</span>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td class="round-col">Σ</td>
          <td
            v-for="pi in order"
            :key="pi"
            :class="{ leader: totals[pi] === maxTotal }"
          >
            {{ totals[pi] }}
          </td>
        </tr>
      </tfoot>
    </table>

    <div
      v-if="tooltip.visible"
      class="tooltip"
      :style="{ top: `${tooltip.top}px`, left: `${tooltip.left}px` }"
    >
      <div
        v-for="(line, li) in tooltip.lines"
        :key="li"
        :class="{ 'tooltip-total': line.total }"
      >
        {{ line.text }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.score-table-wrap {
  overflow-x: auto;
  background: var(--card-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.score-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.score-table th,
.score-table td {
  padding: 0.45rem 0.5rem;
  text-align: center;
  white-space: nowrap;
}

.score-table th:not(.round-col),
.score-table td:not(.round-col) {
  min-width: 3.4rem;
}

@media (max-width: 420px) {
  .score-table {
    font-size: 0.75rem;
  }

  .score-table th,
  .score-table td {
    padding: 0.35rem 0.35rem;
  }

  .score-table th:not(.round-col),
  .score-table td:not(.round-col) {
    min-width: 2.8rem;
  }
}

.score-table thead th {
  background: var(--card-alt);
  color: var(--muted);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
}

.round-col {
  color: var(--muted);
  font-weight: 500;
}

.score-table tbody tr:not(:last-child) td {
  border-bottom: 1px solid var(--border);
}

.score-table tfoot td {
  font-weight: 700;
  border-top: 2px solid var(--border);
}

.positive {
  color: var(--positive);
}

.negative {
  color: var(--negative);
}

.leader {
  color: var(--accent);
}

.score-cell {
  cursor: default;
}

.bonus-mark {
  color: var(--accent);
  font-weight: 700;
}

.tooltip {
  position: fixed;
  transform: translate(-50%, calc(-100% - 8px));
  background: var(--text);
  color: var(--bg);
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.45rem 0.6rem;
  border-radius: 8px;
  white-space: nowrap;
  pointer-events: none;
  z-index: 50;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}

.tooltip-total {
  margin-top: 0.2rem;
  padding-top: 0.2rem;
  border-top: 1px solid rgba(128, 128, 128, 0.4);
  font-weight: 700;
}
</style>
