<script setup>
import { ref, computed } from 'vue'
import { MODES } from '../modes.js'

const props = defineProps({
  initialPlayers: { type: Array, default: () => [] },
})

const emit = defineEmits(['start'])

const names = ref(
  props.initialPlayers.length ? [...props.initialPlayers] : ['', '']
)
const numRounds = ref(10)
const mode = ref('classic')
const usePiratePowers = ref(false)
const error = ref('')

const currentMode = computed(() => MODES[mode.value])

function addPlayer() {
  if (names.value.length < 8) names.value.push('')
}

function removePlayer(i) {
  if (names.value.length > 2) names.value.splice(i, 1)
}

function start() {
  const trimmed = names.value.map((n) => n.trim())
  if (trimmed.some((n) => !n)) {
    error.value = 'Tous les joueurs doivent avoir un nom.'
    return
  }
  if (new Set(trimmed).size !== trimmed.length) {
    error.value = 'Les noms des joueurs doivent être uniques.'
    return
  }
  error.value = ''
  const roundSequence = currentMode.value.buildSequence(numRounds.value)
  emit('start', {
    players: trimmed,
    mode: mode.value,
    roundSequence,
    usePiratePowers: usePiratePowers.value,
  })
}
</script>

<template>
  <div class="setup">
    <p class="subtitle">Configuration de la partie</p>

    <div class="players">
      <div v-for="(n, i) in names" :key="i" class="player-row">
        <div class="seat">{{ i + 1 }}</div>
        <input
          v-model="names[i]"
          type="text"
          :placeholder="`Joueur ${i + 1}`"
          maxlength="20"
          @keyup.enter="start"
        />
        <button
          v-if="names.length > 2"
          class="icon-btn remove"
          @click="removePlayer(i)"
          title="Retirer"
        >
          ✕
        </button>
        <div v-else class="icon-btn-spacer"></div>
      </div>
    </div>

    <button class="secondary" :disabled="names.length >= 8" @click="addPlayer">
      + Ajouter un joueur ({{ names.length }}/8)
    </button>

    <div class="mode-select">
      <label class="section-label">Mode de jeu</label>
      <div class="mode-options">
        <button
          v-for="(m, key) in MODES"
          :key="key"
          type="button"
          class="mode-btn"
          :class="{ active: mode === key }"
          @click="mode = key"
        >
          {{ m.label }}
        </button>
      </div>
      <p class="mode-description">{{ currentMode.description }}</p>
    </div>

    <div v-if="currentMode.configurableRounds" class="rounds-select">
      <label for="numRounds">Nombre de manches</label>
      <input
        id="numRounds"
        v-model.number="numRounds"
        type="number"
        min="1"
        max="10"
      />
    </div>

    <label class="toggle-row">
      <span>
        Jouer avec le pouvoir des pirates
        <em>(bonus Pascal le Flambeur : 0, 10 ou 20 points)</em>
      </span>
      <input type="checkbox" v-model="usePiratePowers" />
    </label>

    <p v-if="error" class="error">{{ error }}</p>

    <button
      class="primary"
      :disabled="names.length < 2"
      @click="start"
    >
      Commencer la partie
    </button>
  </div>
</template>

<style scoped>
.setup {
  max-width: 420px;
  margin: 0 auto;
  padding: 2rem 1.25rem;
  text-align: center;
}

.subtitle {
  color: var(--muted);
  font-size: 0.8rem;
  letter-spacing: 0.4px;
  margin-top: 0;
  margin-bottom: 1.25rem;
}

.players {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-bottom: 0.75rem;
}

.player-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.seat {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--input-bg);
  border: 1px solid var(--border-strong);
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.player-row input {
  flex: 1;
}

.icon-btn {
  width: 34px;
  height: 34px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  padding: 0;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: transparent;
  color: oklch(0.55 0.15 25);
  font-size: 1rem;
  cursor: pointer;
}

.icon-btn.remove:hover {
  background: rgba(220, 38, 38, 0.15);
}

.icon-btn-spacer {
  width: 34px;
  height: 34px;
  flex: none;
}

.secondary {
  width: 100%;
  margin-top: 0.25rem;
  border-style: dashed;
  color: var(--accent-2);
}

.secondary:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.section-label {
  display: block;
  text-align: left;
  font-size: 0.85rem;
  color: var(--muted);
  margin-bottom: 0.5rem;
}

.mode-select {
  margin: 1.5rem 0;
}

.mode-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.4rem;
}

.mode-btn {
  background: var(--input-bg);
  color: var(--text);
  border: 1px solid var(--border-strong);
  padding: 0.5rem 0.4rem;
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.2;
}

.mode-btn.active {
  background: var(--accent);
  color: oklch(0.16 0.02 85);
  border-color: var(--accent);
}

.mode-description {
  text-align: left;
  color: var(--muted);
  font-size: 0.8rem;
  margin-top: 0.5rem;
}

.rounds-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 1.5rem 0;
}

.rounds-select input {
  width: 70px;
  text-align: center;
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  text-align: left;
  font-size: 0.85rem;
  color: var(--text);
  margin: 1.5rem 0;
}

.toggle-row em {
  display: block;
  color: var(--muted);
  font-style: normal;
  font-size: 0.75rem;
  margin-top: 0.15rem;
}

.toggle-row input {
  flex-shrink: 0;
  width: 1.1rem;
  height: 1.1rem;
}

.error {
  color: #dc2626;
  font-size: 0.9rem;
  margin: 0.75rem 0;
}

.primary {
  width: 100%;
}
</style>
