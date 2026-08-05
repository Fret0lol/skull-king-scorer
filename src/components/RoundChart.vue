<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  players: { type: Array, required: true },
  rounds: { type: Array, required: true }, // rounds[r][pi] = { score, ... }
})

const width = 640
const height = 320
const margin = { top: 16, right: 16, bottom: 32, left: 44 }
const plotWidth = width - margin.left - margin.right
const plotHeight = height - margin.top - margin.bottom

const series = computed(() =>
  props.players.map((name, pi) => {
    let running = 0
    const roundScores = []
    const values = []
    props.rounds.forEach((r) => {
      const score = r[pi]?.score ?? 0
      running += score
      roundScores.push(score)
      values.push(running)
    })
    return { name, slot: (pi % 8) + 1, values, roundScores }
  })
)

const roundCount = computed(() => props.rounds.length)

const allValues = computed(() => series.value.flatMap((s) => s.values))

function niceStep(range) {
  const rough = range / 5 || 1
  const mag = Math.pow(10, Math.floor(Math.log10(rough)))
  const norm = rough / mag
  let step
  if (norm < 1.5) step = 1
  else if (norm < 3) step = 2
  else if (norm < 7) step = 5
  else step = 10
  return step * mag
}

const yDomain = computed(() => {
  const rawMin = Math.min(0, ...allValues.value)
  const rawMax = Math.max(0, ...allValues.value)
  const pad = Math.max(10, (rawMax - rawMin) * 0.12)
  const step = niceStep(rawMax - rawMin + pad * 2)
  const min = Math.floor((rawMin - pad) / step) * step
  const max = Math.ceil((rawMax + pad) / step) * step
  return { min, max, step }
})

const yTicks = computed(() => {
  const { min, max, step } = yDomain.value
  const ticks = []
  for (let v = min; v <= max + 1e-6; v += step) ticks.push(Math.round(v))
  return ticks
})

function xScale(i) {
  if (roundCount.value <= 1) return margin.left + plotWidth / 2
  return margin.left + (i / (roundCount.value - 1)) * plotWidth
}

function yScale(v) {
  const { min, max } = yDomain.value
  if (max === min) return margin.top + plotHeight / 2
  return margin.top + plotHeight - ((v - min) / (max - min)) * plotHeight
}

function linePath(values) {
  return values
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i)} ${yScale(v)}`)
    .join(' ')
}

const zeroY = computed(() => yScale(0))

const hoverIndex = ref(null)
const chartEl = ref(null)

function handleMove(event) {
  if (!chartEl.value || roundCount.value === 0) return
  const rect = chartEl.value.getBoundingClientRect()
  const relX = ((event.clientX - rect.left) / rect.width) * width
  let closest = 0
  let closestDist = Infinity
  for (let i = 0; i < roundCount.value; i++) {
    const dist = Math.abs(xScale(i) - relX)
    if (dist < closestDist) {
      closestDist = dist
      closest = i
    }
  }
  hoverIndex.value = closest
}

function handleLeave() {
  hoverIndex.value = null
}

const hoverRows = computed(() => {
  if (hoverIndex.value === null) return []
  return series.value
    .map((s) => ({
      name: s.name,
      slot: s.slot,
      value: s.values[hoverIndex.value],
      roundScore: s.roundScores[hoverIndex.value],
    }))
    .sort((a, b) => b.value - a.value)
})

const tooltipStyle = computed(() => {
  if (hoverIndex.value === null) return {}
  const leftPct = (xScale(hoverIndex.value) / width) * 100
  const flip = leftPct > 62
  return {
    left: `${leftPct}%`,
    top: `${(margin.top / height) * 100}%`,
    transform: flip ? 'translate(-100%, 0)' : 'translate(8px, 0)',
  }
})
</script>

<template>
  <div class="chart-root">
    <p class="chart-subtitle">Score cumulé par manche</p>
    <div class="legend">
      <div v-for="s in series" :key="s.name" class="legend-item">
        <span class="legend-key" :style="{ background: `var(--series-${s.slot})` }"></span>
        {{ s.name }}
      </div>
    </div>

    <div
      ref="chartEl"
      class="chart-wrap"
      @mousemove="handleMove"
      @mouseleave="handleLeave"
    >
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        preserveAspectRatio="xMidYMid meet"
        class="chart-svg"
      >
        <line
          v-for="t in yTicks"
          :key="t"
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="yScale(t)"
          :y2="yScale(t)"
          class="gridline"
        />
        <line
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="zeroY"
          :y2="zeroY"
          class="baseline"
        />

        <text
          v-for="t in yTicks"
          :key="`label-${t}`"
          :x="margin.left - 8"
          :y="yScale(t)"
          class="tick-label"
          text-anchor="end"
          dominant-baseline="middle"
        >
          {{ t }}
        </text>

        <text
          v-for="(r, i) in rounds"
          :key="`x-${i}`"
          :x="xScale(i)"
          :y="height - margin.bottom + 18"
          class="tick-label"
          text-anchor="middle"
        >
          {{ i + 1 }}
        </text>

        <line
          v-if="hoverIndex !== null"
          :x1="xScale(hoverIndex)"
          :x2="xScale(hoverIndex)"
          :y1="margin.top"
          :y2="height - margin.bottom"
          class="crosshair"
        />

        <path
          v-for="s in series"
          :key="s.name"
          :d="linePath(s.values)"
          class="line"
          :style="{ stroke: `var(--series-${s.slot})` }"
          fill="none"
        />

        <circle
          v-for="s in series"
          :key="`end-${s.name}`"
          :cx="xScale(roundCount - 1)"
          :cy="yScale(s.values[roundCount - 1])"
          r="4"
          class="end-dot"
          :style="{ fill: `var(--series-${s.slot})` }"
        />

        <template v-if="hoverIndex !== null">
          <circle
            v-for="s in series"
            :key="`hover-${s.name}`"
            :cx="xScale(hoverIndex)"
            :cy="yScale(s.values[hoverIndex])"
            r="5"
            class="hover-dot"
            :style="{ fill: `var(--series-${s.slot})` }"
          />
        </template>
      </svg>

      <div v-if="hoverIndex !== null" class="tooltip" :style="tooltipStyle">
        <div class="tooltip-title">Manche {{ hoverIndex + 1 }}</div>
        <div v-for="row in hoverRows" :key="row.name" class="tooltip-row">
          <span class="tooltip-key" :style="{ background: `var(--series-${row.slot})` }"></span>
          <span class="tooltip-name">{{ row.name }}</span>
          <span class="tooltip-round"
            >({{ row.roundScore > 0 ? '+' : '' }}{{ row.roundScore }})</span
          >
          <span class="tooltip-value">{{ row.value }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chart-root {
  --series-1: #2a78d6;
  --series-2: #1baf7a;
  --series-3: #eda100;
  --series-4: #008300;
  --series-5: #4a3aa7;
  --series-6: #e34948;
  --series-7: #e87ba4;
  --series-8: #eb6834;
  --grid: #e1e0d9;
  --baseline: #c3c2b7;
}

@media (prefers-color-scheme: dark) {
  .chart-root {
    --series-1: #3987e5;
    --series-2: #199e70;
    --series-3: #c98500;
    --series-4: #008300;
    --series-5: #9085e9;
    --series-6: #e66767;
    --series-7: #d55181;
    --series-8: #d95926;
    --grid: #2c2c2a;
    --baseline: #383835;
  }
}

.chart-subtitle {
  text-align: center;
  color: var(--muted);
  font-size: 0.8rem;
  margin: 0 0 0.75rem;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1rem;
  margin-bottom: 0.75rem;
  justify-content: center;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  color: var(--text);
}

.legend-key {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.chart-wrap {
  position: relative;
}

.chart-svg {
  width: 100%;
  height: auto;
  display: block;
}

.gridline {
  stroke: var(--grid);
  stroke-width: 1;
}

.baseline {
  stroke: var(--baseline);
  stroke-width: 1;
}

.tick-label {
  fill: var(--muted);
  font-size: 10px;
}

.crosshair {
  stroke: var(--muted);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.line {
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.end-dot,
.hover-dot {
  stroke: var(--card);
  stroke-width: 2;
}

.tooltip {
  position: absolute;
  background: var(--text);
  color: var(--bg);
  border-radius: 8px;
  padding: 0.5rem 0.65rem;
  font-size: 0.75rem;
  pointer-events: none;
  min-width: 140px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  z-index: 10;
}

.tooltip-title {
  font-weight: 700;
  margin-bottom: 0.3rem;
}

.tooltip-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.1rem 0;
}

.tooltip-key {
  width: 8px;
  height: 2px;
  flex-shrink: 0;
}

.tooltip-name {
  flex: 1;
  opacity: 0.85;
}

.tooltip-round {
  opacity: 0.7;
  font-size: 0.7rem;
}

.tooltip-value {
  font-weight: 700;
  min-width: 2.2em;
  text-align: right;
}
</style>
