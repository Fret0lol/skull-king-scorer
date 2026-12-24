<script setup>
import { ref, computed, watch } from 'vue'
import PlayerSetup from './components/PlayerSetup.vue'
import RoundEntry from './components/RoundEntry.vue'
import ScoreTable from './components/ScoreTable.vue'
import RoundChart from './components/RoundChart.vue'
import WinnerCelebration from './components/WinnerCelebration.vue'
import Podium from './components/Podium.vue'

const STORAGE_KEY = 'skull-king-scorer:v2'

const state = ref(loadState())

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore malformed storage
  }
  return {
    phase: 'setup',
    players: [],
    roundSequence: [],
    rounds: [],
    roundRaws: [],
    usePiratePowers: false,
    draft: null,
  }
}

watch(
  state,
  (v) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(v))
  },
  { deep: true }
)

const currentRoundCards = computed(
  () => state.value.roundSequence[state.value.rounds.length]
)
const currentRoundIndex = computed(() => state.value.rounds.length + 1)

const showScores = ref(false)
const showResults = ref(false)

const playerTotals = computed(() =>
  state.value.players.map((_, pi) =>
    state.value.rounds.reduce((sum, r) => sum + (r[pi]?.score ?? 0), 0)
  )
)

const lastRoundScores = computed(() => {
  const last = state.value.rounds[state.value.rounds.length - 1]
  return last ? state.value.players.map((_, pi) => last[pi]?.score ?? 0) : []
})

const winners = computed(() => {
  if (state.value.phase !== 'finished') return { names: [], score: 0 }
  const totals = state.value.players.map((_, pi) =>
    state.value.rounds.reduce((sum, r) => sum + (r[pi]?.score ?? 0), 0)
  )
  const max = Math.max(...totals)
  const names = state.value.players.filter((_, pi) => totals[pi] === max)
  return { names, score: max }
})

function joinNames(names) {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`
}

function startGame({ players, roundSequence, usePiratePowers }) {
  state.value = {
    phase: 'playing',
    players,
    roundSequence,
    rounds: [],
    roundRaws: [],
    usePiratePowers,
    draft: null,
  }
}

function submitRound(scores, raw) {
  state.value.rounds.push(scores)
  state.value.roundRaws.push(raw)
  state.value.draft = null
  if (state.value.rounds.length >= state.value.roundSequence.length) {
    state.value.phase = 'finished'
    showResults.value = false
  }
}

function backToRound() {
  if (state.value.rounds.length > 0) {
    state.value.rounds.pop()
    const raw = state.value.roundRaws.pop()
    state.value.draft = raw
      ? {
          roundIndex: state.value.rounds.length + 1,
          entries: raw.entries,
          lootEvents: raw.lootEvents,
          krakenCancelled: raw.krakenCancelled,
          bidsLocked: true,
        }
      : null
  } else {
    state.value.phase = 'setup'
    state.value.players = []
    state.value.rounds = []
    state.value.roundRaws = []
    state.value.draft = null
    showScores.value = false
  }
}

function newGame() {
  state.value = {
    phase: 'setup',
    players: state.value.players,
    roundSequence: [],
    rounds: [],
    roundRaws: [],
    draft: null,
  }
  showScores.value = false
  showResults.value = false
}
</script>

<template>
  <div class="app">
    <div v-if="state.phase !== 'playing'" class="wordmark">
      <span class="wordmark-line"></span>
      <span class="wordmark-text">Skull King</span>
      <span class="wordmark-line"></span>
    </div>

    <PlayerSetup
      v-if="state.phase === 'setup'"
      :initial-players="state.players"
      @start="startGame"
    />

    <div v-else-if="state.phase === 'playing'" class="playing-layout">
      <div class="main-col">
        <RoundEntry
          :players="state.players"
          :round="currentRoundCards"
          :round-index="currentRoundIndex"
          :num-rounds="state.roundSequence.length"
          :use-pirate-powers="state.usePiratePowers"
          :totals="playerTotals"
          :last-scores="lastRoundScores"
          :draft="state.draft"
          @update:draft="state.draft = $event"
          @submit="submitRound"
          @back="backToRound"
        />
        <button
          type="button"
          class="scores-toggle"
          @click="showScores = true"
        >
          📊 Voir les scores
        </button>
      </div>

      <div
        v-if="showScores"
        class="scores-overlay"
        @click="showScores = false"
      ></div>

      <aside class="scores-drawer" :class="{ open: showScores }">
        <div class="drawer-header">
          <span class="drawer-title">📊 Scores</span>
          <button
            type="button"
            class="icon-btn"
            @click="showScores = false"
            title="Fermer"
          >
            ✕
          </button>
        </div>
        <p v-if="!state.rounds.length" class="no-scores">
          Aucune manche jouée pour l'instant.
        </p>
        <ScoreTable v-else :players="state.players" :rounds="state.rounds" />
      </aside>
    </div>

    <div v-else-if="state.phase === 'finished'" class="finished">
      <template v-if="!showResults">
        <WinnerCelebration v-if="winners.names.length" :names="winners.names">
          <h1>🏆 Partie terminée</h1>
          <p class="winner">
            {{ joinNames(winners.names) }}
            {{ winners.names.length > 1 ? 'remportent' : 'remporte' }} la
            partie avec {{ winners.score }} points
            {{ winners.names.length > 1 ? '(égalité !)' : '!' }}
          </p>
        </WinnerCelebration>
        <p class="podium-subtitle">
          Classement final — {{ state.rounds.length }} manches jouées
        </p>
        <div class="podium-block">
          <Podium :players="state.players" :rounds="state.rounds" />
        </div>
        <button class="primary" @click="showResults = true">
          Voir les scores en détail →
        </button>
      </template>

      <template v-else>
        <div class="chart-wrap">
          <RoundChart :players="state.players" :rounds="state.rounds" />
        </div>
        <div class="board-wrap">
          <ScoreTable :players="state.players" :rounds="state.rounds" />
        </div>
        <button class="secondary" @click="showResults = false">
          ← Revoir le vainqueur
        </button>
        <button class="primary" @click="newGame">Nouvelle partie</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
}

.wordmark {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px 14px 2px;
}

.wordmark-line {
  width: 34px;
  height: 1px;
  background: linear-gradient(90deg, transparent, oklch(0.6 0.03 240));
}

.wordmark-line:last-child {
  background: linear-gradient(90deg, oklch(0.6 0.03 240), transparent);
}

.wordmark-text {
  font-family: var(--font-display);
  font-size: 36px;
  letter-spacing: 1px;
  color: var(--accent);
}

.playing-layout {
  padding: 0.75rem 1rem 0;
}

.main-col {
  max-width: 900px;
  margin: 0 auto;
}

.scores-toggle {
  display: block;
  width: 100%;
  background: var(--card);
  border: 1px solid var(--border);
  color: var(--text);
  font-weight: 600;
  font-size: 0.9rem;
  padding: 0.65rem 1rem;
  margin-bottom: 1.5rem;
}

.scores-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 40;
}

.scores-drawer {
  position: fixed;
  top: 0;
  right: 0;
  height: 100vh;
  width: min(720px, 94vw);
  background: var(--card);
  border-left: 1px solid var(--border);
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.15);
  transform: translateX(100%);
  transition: transform 0.2s ease;
  z-index: 50;
  overflow-y: auto;
  padding: 1rem;
}

.scores-drawer.open {
  transform: translateX(0);
}

@media (max-width: 768px) {
  .scores-drawer {
    width: 100vw;
    border-left: none;
  }
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.drawer-title {
  font-weight: 700;
  font-size: 0.95rem;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  border: none;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  font-size: 1.1rem;
  padding: 0.3rem 0.5rem;
  border-radius: 8px;
}

.icon-btn:hover {
  background: var(--hover);
}

.no-scores {
  color: var(--muted);
  font-size: 0.85rem;
}

.finished {
  max-width: 680px;
  margin: 0 auto;
  padding: 2rem 1rem;
  text-align: center;
}

.finished h1 {
  margin-bottom: 0.5rem;
}

.winner {
  color: var(--muted);
  margin-bottom: 1.5rem;
}

.podium-subtitle {
  color: var(--muted);
  font-size: 0.8rem;
  margin: 0 0 1rem;
}

.podium-block {
  margin-bottom: 1.5rem;
}

.chart-wrap {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1.25rem 1rem 0.5rem;
  margin-bottom: 1.5rem;
  text-align: left;
}

.board-wrap {
  margin-bottom: 1.5rem;
}

.finished .primary,
.finished .secondary {
  width: 100%;
  margin-top: 0.5rem;
}
</style>
