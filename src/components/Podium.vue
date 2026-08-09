<script setup>
import { computed } from 'vue'

const props = defineProps({
  players: { type: Array, required: true },
  rounds: { type: Array, required: true },
})

const totals = computed(() =>
  props.players.map((_, pi) =>
    props.rounds.reduce((sum, r) => sum + (r[pi]?.score ?? 0), 0)
  )
)

const order = computed(() =>
  props.players
    .map((_, pi) => pi)
    .sort((a, b) => totals.value[b] - totals.value[a])
)

const ranked = computed(() =>
  order.value.map((pi, i) => ({
    name: props.players[pi],
    total: totals.value[pi],
    rank: i + 1,
  }))
)

const PODIUM_ORDER = { 1: 2, 2: 1, 3: 3 }
const PODIUM_HEIGHT = { 1: '128px', 2: '96px', 3: '70px' }
const PODIUM_COLOR = {
  1: 'var(--accent)',
  2: 'oklch(0.75 0.02 240)',
  3: 'oklch(0.62 0.1 40)',
}

const podium = computed(() =>
  ranked.value.slice(0, 3).map((p) => ({
    ...p,
    order: PODIUM_ORDER[p.rank],
    barHeight: PODIUM_HEIGHT[p.rank],
    barColor: PODIUM_COLOR[p.rank],
  }))
)
</script>

<template>
  <div class="podium-wrap">
    <div class="podium">
      <div
        v-for="p in podium"
        :key="p.name"
        class="podium-slot"
        :style="{ order: p.order }"
      >
        <div class="podium-name">{{ p.name }}</div>
        <div class="podium-total">{{ p.total }}</div>
        <div
          class="podium-bar"
          :style="{ height: p.barHeight, background: p.barColor }"
        >
          <span class="podium-rank">{{ p.rank }}</span>
        </div>
      </div>
    </div>

    <div class="ranked-list">
      <div v-for="p in ranked" :key="p.name" class="ranked-row">
        <span class="ranked-rank">{{ p.rank }}</span>
        <span class="ranked-name">{{ p.name }}</span>
        <span class="ranked-total">{{ p.total }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.podium-wrap {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.podium {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 10px;
  padding: 10px 0 4px;
}

.podium-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 92px;
}

.podium-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.podium-total {
  font-size: 12px;
  color: var(--accent);
  font-weight: 800;
}

.podium-bar {
  width: 100%;
  border-radius: 8px 8px 0 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 8px;
}

.podium-rank {
  font-size: 20px;
  font-weight: 800;
  color: oklch(0.16 0.02 85);
}

.ranked-list {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 8px;
  display: flex;
  flex-direction: column;
}

.ranked-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 10px;
  border-bottom: 1px solid oklch(0.28 0.02 240 / 0.6);
}

.ranked-row:last-child {
  border-bottom: none;
}

.ranked-rank {
  width: 22px;
  font-size: 14px;
  font-weight: 800;
  color: var(--muted);
}

.ranked-name {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.ranked-total {
  font-size: 16px;
  font-weight: 800;
  color: var(--accent);
}
</style>
