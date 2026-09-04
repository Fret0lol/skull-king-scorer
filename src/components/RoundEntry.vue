<script setup>
import { reactive, computed, ref, watch } from 'vue'
import { computeScore } from '../scoring.js'
import {
  BONUS_CATEGORIES,
  freshBonus,
  bonusTotal,
  bonusLines,
  LOOT_POINTS,
  MAX_LOOT_EVENTS,
} from '../bonuses.js'

const props = defineProps({
  players: { type: Array, required: true },
  round: { type: Number, required: true },
  roundIndex: { type: Number, required: true },
  numRounds: { type: Number, required: true },
  usePiratePowers: { type: Boolean, default: false },
  totals: { type: Array, default: () => [] },
  draft: { type: Object, default: null },
})

const emit = defineEmits(['submit', 'back', 'update:draft'])

const PASCAL_OPTIONS = [0, 10, 20]
const BASE_BONUS_CATEGORIES = BONUS_CATEGORIES.filter((c) => c.group === 'base')
const EXTENSION_BONUS_CATEGORIES = BONUS_CATEGORIES.filter(
  (c) => c.group === 'extension'
)
const OTHER_BONUS_CATEGORIES = BONUS_CATEGORIES.filter((c) => c.group === 'other')

function freshEntries() {
  return props.players.map(() => ({
    bid: 0,
    won: 0,
    bonus: freshBonus(),
    pascalBonus: 0,
  }))
}

const entries = reactive(freshEntries())
const lootEvents = reactive([])
const activeBonusPlayer = ref(null)
const krakenCancelled = ref(0)
const bidsLocked = ref(false)

function hydrateFrom(draftObj) {
  if (!draftObj || draftObj.roundIndex !== props.roundIndex) return false
  entries.splice(
    0,
    entries.length,
    ...draftObj.entries.map((e) => ({
      ...e,
      bonus: { ...freshBonus(), ...e.bonus },
    }))
  )
  lootEvents.splice(0, lootEvents.length, ...draftObj.lootEvents)
  krakenCancelled.value = draftObj.krakenCancelled
  bidsLocked.value = draftObj.bidsLocked
  return true
}

hydrateFrom(props.draft)

watch(
  [entries, lootEvents, krakenCancelled, bidsLocked],
  () => {
    emit('update:draft', {
      roundIndex: props.roundIndex,
      entries: JSON.parse(JSON.stringify(entries)),
      lootEvents: JSON.parse(JSON.stringify(lootEvents)),
      krakenCancelled: krakenCancelled.value,
      bidsLocked: bidsLocked.value,
    })
  },
  { deep: true }
)

const bidsValid = computed(() =>
  entries.every(
    (e) => e.bid !== null && e.bid !== '' && Number(e.bid) >= 0 && Number(e.bid) <= props.round
  )
)

function lockBids() {
  if (!bidsValid.value) return
  bidsLocked.value = true
}

function unlockBids() {
  bidsLocked.value = false
}

function headerBack() {
  if (bidsLocked.value) {
    unlockBids()
  } else {
    emit('back')
  }
}

function adjustBid(i, delta) {
  entries[i].bid = Math.max(0, Math.min(props.round, entries[i].bid + delta))
}

function adjustWon(i, delta) {
  entries[i].won = Math.max(0, Math.min(props.round, entries[i].won + delta))
}

function adjustKraken(delta) {
  krakenCancelled.value = Math.max(
    0,
    Math.min(props.round, krakenCancelled.value + delta)
  )
}

function toggleBonus(i) {
  activeBonusPlayer.value = activeBonusPlayer.value === i ? null : i
}

function closeBonus() {
  activeBonusPlayer.value = null
}

function adjustBonus(i, key, delta, max) {
  const next = (entries[i].bonus[key] || 0) + delta
  entries[i].bonus[key] = Math.max(0, Math.min(max, next))
}

function addLootEvent(pirateIndex) {
  if (lootEvents.length >= MAX_LOOT_EVENTS) return
  lootEvents.push({ pirate: pirateIndex, lootPlayer: null })
}

function removeLootEvent(i) {
  lootEvents.splice(i, 1)
}

function lootIndexesFor(pirateIndex) {
  return lootEvents.reduce((acc, ev, idx) => {
    if (ev.pirate === pirateIndex) acc.push(idx)
    return acc
  }, [])
}

function lootBonusFor(playerIndex) {
  return (
    lootEvents.filter(
      (ev) => ev.pirate === playerIndex || ev.lootPlayer === playerIndex
    ).length * LOOT_POINTS
  )
}

watch(
  () => props.roundIndex,
  () => {
    activeBonusPlayer.value = null
    if (hydrateFrom(props.draft)) return
    entries.splice(0, entries.length, ...freshEntries())
    lootEvents.splice(0, lootEvents.length)
    krakenCancelled.value = 0
    bidsLocked.value = false
  }
)

const requiredWon = computed(() => props.round - krakenCancelled.value)

function totalBonusFor(i) {
  return (
    bonusTotal(entries[i].bonus) + lootBonusFor(i) + (entries[i].pascalBonus || 0)
  )
}

function bonusLinesFor(i) {
  const lines = bonusLines(entries[i].bonus)
  if (entries[i].pascalBonus) {
    lines.push({
      label: 'Pascal le Flambeur',
      count: 1,
      points: entries[i].pascalBonus,
    })
  }
  lootEvents.forEach((ev) => {
    if (ev.pirate === i) {
      lines.push({
        label: 'Carte Butin (pli gagné)',
        count: 1,
        points: LOOT_POINTS,
      })
    }
    if (ev.lootPlayer === i) {
      lines.push({
        label: 'Carte Butin (posée)',
        count: 1,
        points: LOOT_POINTS,
      })
    }
  })
  return lines
}

function preview(i) {
  const e = entries[i]
  if (e.bid === null || e.won === null) return null
  return computeScore(props.round, e.bid, e.won, totalBonusFor(i))
}

const wonTotal = computed(() =>
  entries.reduce((sum, e) => sum + (Number(e.won) || 0), 0)
)

const allFilled = computed(() =>
  entries.every(
    (e) =>
      e.bid !== null &&
      e.bid !== '' &&
      e.won !== null &&
      e.won !== '' &&
      Number(e.bid) >= 0 &&
      Number(e.bid) <= props.round &&
      Number(e.won) >= 0 &&
      Number(e.won) <= props.round
  )
)

const lootEventsValid = computed(() =>
  lootEvents.every(
    (ev) =>
      ev.pirate !== null && ev.lootPlayer !== null && ev.pirate !== ev.lootPlayer
  )
)

function canSubmit() {
  return allFilled.value && lootEventsValid.value
}

function submit() {
  if (!canSubmit()) return
  const scores = entries.map((e, i) => ({
    score: computeScore(props.round, Number(e.bid), Number(e.won), totalBonusFor(i)),
    bid: Number(e.bid),
    won: Number(e.won),
    bonusTotal: totalBonusFor(i),
    bonusLines: bonusLinesFor(i),
  }))
  const raw = {
    entries: JSON.parse(JSON.stringify(entries)),
    lootEvents: JSON.parse(JSON.stringify(lootEvents)),
    krakenCancelled: krakenCancelled.value,
  }
  emit('submit', scores, raw)
}
</script>

<template>
  <div class="round-entry">
    <div class="round-header">
      <button class="icon-btn back-btn" @click="headerBack" title="Retour">←</button>
      <div class="round-info">
        <div class="round-label">
          Manche · 🂠 {{ round }} carte{{ round > 1 ? 's' : '' }}
        </div>
        <div class="round-value">
          {{ roundIndex }} <span class="round-max">/ {{ numRounds }}</span>
        </div>
      </div>
      <div class="round-dots">
        <span
          v-for="i in numRounds"
          :key="i"
          class="dot"
          :class="{ past: i < roundIndex, current: i === roundIndex }"
        ></span>
      </div>
    </div>

    <div class="step-indicator">
      <span :class="{ active: !bidsLocked }">1. Annonces</span>
      <span class="step-sep">→</span>
      <span :class="{ active: bidsLocked }">2. Résultats</span>
    </div>

    <template v-if="!bidsLocked">
      <div class="entries">
        <div v-for="(p, i) in players" :key="p" class="entry-card">
          <div class="entry-head">
            <span class="entry-name">{{ p }}</span>
            <span class="entry-total"
              >Total: <b>{{ totals[i] ?? 0 }}</b></span
            >
          </div>
          <div class="field-block">
            <span class="field-label">Mise</span>
            <div class="stepper wide">
              <button
                type="button"
                @click="adjustBid(i, -1)"
                :disabled="entries[i].bid === 0"
              >
                −
              </button>
              <span class="stepper-value">{{ entries[i].bid }}</span>
              <button
                type="button"
                @click="adjustBid(i, 1)"
                :disabled="entries[i].bid === round"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <button
        class="accent-2"
        :disabled="!bidsValid"
        @click="lockBids"
      >
        Valider les annonces
      </button>
    </template>

    <template v-else>
      <div class="entries">
        <div v-for="(p, i) in players" :key="p" class="entry-card">
          <div class="entry-head">
            <span class="entry-name">{{ p }}</span>
            <span class="entry-total"
              >Total: <b>{{ totals[i] ?? 0 }}</b></span
            >
          </div>
          <div class="fields">
            <div class="bid-locked">
              <span class="bid-locked-label">Annonce</span>
              <span class="bid-locked-value">{{ entries[i].bid }}</span>
            </div>
            <div class="field-block">
              <span class="field-label">Plis gagnés</span>
              <div class="stepper wide">
                <button
                  type="button"
                  @click="adjustWon(i, -1)"
                  :disabled="entries[i].won === 0"
                >
                  −
                </button>
                <span class="stepper-value">{{ entries[i].won }}</span>
                <button
                  type="button"
                  @click="adjustWon(i, 1)"
                  :disabled="entries[i].won === round"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="bonus-toggle"
            :class="{ active: activeBonusPlayer === i }"
            @click="toggleBonus(i)"
          >
            🎁 Bonus{{
              totalBonusFor(i)
                ? ` (${totalBonusFor(i) > 0 ? '+' : ''}${totalBonusFor(i)})`
                : ''
            }}
          </button>

          <div
            v-if="preview(i) !== null"
            class="score-preview"
            :class="{ negative: preview(i) < 0, positive: preview(i) > 0 }"
          >
            Score de la manche:
            <b>{{ preview(i) > 0 ? '+' : '' }}{{ preview(i) }}</b>
          </div>
        </div>
      </div>

      <div class="kraken-row">
        <span class="kraken-label"
          >🐙 Plis annulés par le Kraken
          <em>(personne ne les remporte)</em></span
        >
        <div class="stepper">
          <button
            type="button"
            @click="adjustKraken(-1)"
            :disabled="krakenCancelled === 0"
          >
            −
          </button>
          <span class="stepper-value">{{ krakenCancelled }}</span>
          <button
            type="button"
            @click="adjustKraken(1)"
            :disabled="krakenCancelled === round"
          >
            +
          </button>
        </div>
      </div>
    </template>

    <div
      v-if="activeBonusPlayer !== null"
      class="bonus-overlay"
      @click="closeBonus"
    ></div>

    <aside class="bonus-drawer" :class="{ open: activeBonusPlayer !== null }">
      <template v-if="activeBonusPlayer !== null">
        <div class="drawer-header">
          <span class="drawer-title">🎁 Bonus — {{ players[activeBonusPlayer] }}</span>
          <button type="button" class="icon-btn" @click="closeBonus" title="Fermer">✕</button>
        </div>

        <div class="bonus-panel">
          <div class="bonus-section">
            <div class="bonus-section-title">Jeu de base</div>

            <div
              v-for="cat in BASE_BONUS_CATEGORIES"
              :key="cat.key"
              class="bonus-row"
            >
              <span class="bonus-label"
                >{{ cat.label }}
                <em>({{ cat.points > 0 ? '+' : '' }}{{ cat.points }})</em></span
              >
              <div class="stepper gold">
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, -1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === 0"
                >
                  −
                </button>
                <span class="stepper-value">{{ entries[activeBonusPlayer].bonus[cat.key] }}</span>
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, 1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === cat.max"
                >
                  +
                </button>
              </div>
            </div>

            <div class="bonus-row loot-row">
              <span class="bonus-label"
                >Carte Butin (pli gagné par ce Pirate)
                <em>(+{{ LOOT_POINTS }} chacune)</em></span
              >
              <button
                type="button"
                class="loot-add"
                :disabled="lootEvents.length >= MAX_LOOT_EVENTS"
                @click="addLootEvent(activeBonusPlayer)"
              >
                + Ajouter
              </button>
            </div>
            <div
              v-for="idx in lootIndexesFor(activeBonusPlayer)"
              :key="idx"
              class="loot-inline"
            >
              <select v-model="lootEvents[idx].lootPlayer">
                <option :value="null" disabled>Joueur du Butin</option>
                <option
                  v-for="(p, pi) in players"
                  :key="pi"
                  :value="pi"
                  :disabled="pi === activeBonusPlayer"
                >
                  {{ p }}
                </option>
              </select>
              <button
                type="button"
                class="icon-btn remove"
                @click="removeLootEvent(idx)"
                title="Retirer"
              >
                ✕
              </button>
            </div>
          </div>

          <div
            v-if="EXTENSION_BONUS_CATEGORIES.length || usePiratePowers"
            class="bonus-section"
          >
            <div class="bonus-section-title">Extension</div>

            <div
              v-for="cat in EXTENSION_BONUS_CATEGORIES"
              :key="cat.key"
              class="bonus-row"
            >
              <span class="bonus-label"
                >{{ cat.label }}
                <em>({{ cat.points > 0 ? '+' : '' }}{{ cat.points }})</em></span
              >
              <div class="stepper gold">
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, -1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === 0"
                >
                  −
                </button>
                <span class="stepper-value">{{ entries[activeBonusPlayer].bonus[cat.key] }}</span>
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, 1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === cat.max"
                >
                  +
                </button>
              </div>
            </div>

            <div v-if="usePiratePowers" class="bonus-row pascal-row">
              <span class="bonus-label">Pascal le Flambeur</span>
              <div class="pascal-options">
                <button
                  v-for="opt in PASCAL_OPTIONS"
                  :key="opt"
                  type="button"
                  class="pascal-btn"
                  :class="{ active: entries[activeBonusPlayer].pascalBonus === opt }"
                  @click="entries[activeBonusPlayer].pascalBonus = opt"
                >
                  {{ opt }}
                </button>
              </div>
            </div>
          </div>

          <div v-if="OTHER_BONUS_CATEGORIES.length" class="bonus-section">
            <div class="bonus-section-title">Autres</div>

            <div
              v-for="cat in OTHER_BONUS_CATEGORIES"
              :key="cat.key"
              class="bonus-row"
            >
              <span class="bonus-label"
                >{{ cat.label }}
                <em>({{ cat.points > 0 ? '+' : '' }}{{ cat.points }})</em></span
              >
              <div class="stepper gold">
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, -1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === 0"
                >
                  −
                </button>
                <span class="stepper-value">{{ entries[activeBonusPlayer].bonus[cat.key] }}</span>
                <button
                  type="button"
                  @click="adjustBonus(activeBonusPlayer, cat.key, 1, cat.max)"
                  :disabled="entries[activeBonusPlayer].bonus[cat.key] === cat.max"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </aside>

    <template v-if="bidsLocked">
      <p
        v-if="lootEvents.some((ev) => ev.lootPlayer === null)"
        class="error"
      >
        Choisis le joueur du Butin pour chaque carte Butin ajoutée.
      </p>

      <div v-if="allFilled && wonTotal !== requiredWon" class="alert alert-warning">
        <span class="alert-icon">⚠️</span>
        <p>
          Le total des plis remportés ({{ wonTotal }}) devrait être égal à
          {{ requiredWon }}
          <span v-if="krakenCancelled"
            >({{ round }} cartes − {{ krakenCancelled }} annulé{{
              krakenCancelled > 1 ? 's' : ''
            }}
            par le Kraken)</span
          >
          <span v-else>, le nombre de cartes distribuées</span>.
        </p>
      </div>

      <button class="accent-2" :disabled="!canSubmit()" @click="submit">
        Valider la manche
      </button>
    </template>
  </div>
</template>

<style scoped>
.round-entry {
  max-width: 900px;
  margin: 0 auto;
  padding: 1.5rem 1rem 2.5rem;
}

.round-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.75rem 1rem;
  margin-bottom: 1.25rem;
}

.back-btn {
  flex-shrink: 0;
}

.round-info {
  flex: 1;
}

.round-label {
  font-size: 0.68rem;
  letter-spacing: 0.4px;
  color: var(--muted);
  text-transform: uppercase;
}

.round-value {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--text);
}

.round-max {
  color: var(--muted);
  font-weight: 600;
  font-size: 0.95rem;
}

.round-dots {
  display: grid;
  grid-template-rows: repeat(2, auto);
  grid-auto-flow: column;
  grid-auto-columns: max-content;
  justify-content: flex-end;
  gap: 4px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--border-strong);
  flex-shrink: 0;
}

.dot.past {
  background: var(--accent-2);
}

.dot.current {
  background: var(--accent);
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
  font-size: 1.2rem;
  padding: 0.3rem 0.5rem;
  border-radius: 8px;
}

.icon-btn:hover {
  background: var(--hover);
}

.step-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: var(--muted);
  margin-bottom: 1rem;
}

.step-indicator .active {
  color: var(--accent);
  font-weight: 700;
}

.step-sep {
  color: var(--muted);
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-label {
  font-size: 11px;
  color: var(--muted);
  text-align: center;
}

.bid-locked {
  display: flex;
  flex-direction: column;
  font-size: 0.75rem;
  color: var(--muted);
  gap: 0.25rem;
}

.bid-locked-value {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text);
  padding: 0.5rem 0;
}

.kraken-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.7rem 0.9rem;
  margin-bottom: 1rem;
}

.kraken-label {
  font-size: 0.8rem;
  color: var(--text);
}

.kraken-label em {
  display: block;
  color: var(--muted);
  font-style: normal;
  font-size: 0.72rem;
  margin-top: 0.1rem;
}

.entries {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.9rem;
  margin-bottom: 1.5rem;
}

@media (min-width: 600px) {
  .entries {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 860px) {
  .entries {
    grid-template-columns: repeat(3, 1fr);
  }
}

.entry-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.9rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.entry-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.entry-name {
  font-weight: 700;
  font-size: 0.95rem;
}

.entry-total {
  font-size: 0.72rem;
  color: var(--muted);
}

.entry-total b {
  color: var(--accent);
}

.fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
}

.score-preview {
  text-align: right;
  font-size: 0.78rem;
  color: var(--muted);
}

.score-preview b {
  font-size: 0.9rem;
}

.score-preview.positive {
  color: var(--positive);
}

.score-preview.negative {
  color: var(--negative);
}

.bonus-toggle {
  width: 100%;
  background: transparent;
  border: 1px dashed var(--border);
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 500;
  padding: 0.4rem 0.6rem;
}

.bonus-toggle.active {
  border-style: solid;
  border-color: var(--accent);
  color: var(--accent);
}

.bonus-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 40;
}

.bonus-drawer {
  position: fixed;
  top: 0;
  right: 0;
  height: 100vh;
  width: min(360px, 92vw);
  background: var(--card);
  border-left: 1px solid var(--border);
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.15);
  transform: translateX(100%);
  transition: transform 0.2s ease;
  z-index: 50;
  overflow-y: auto;
  padding: 1rem;
}

.bonus-drawer.open {
  transform: translateX(0);
}

@media (max-width: 768px) {
  .bonus-drawer {
    width: 100vw;
    border-left: none;
    padding: 1rem 1rem 2rem;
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

.bonus-panel {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.bonus-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.bonus-section-title {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  padding-bottom: 0.4rem;
}

.bonus-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.bonus-label {
  font-size: 0.78rem;
  color: var(--text);
}

.bonus-label em {
  color: var(--muted);
  font-style: normal;
}

.stepper {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  background: var(--input-bg);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  overflow: hidden;
}

.stepper button {
  flex: none;
  width: 1.8rem;
  height: 1.8rem;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--accent-2);
  font-weight: 700;
  font-size: 1rem;
  line-height: 1;
}

.stepper.gold button {
  color: var(--accent);
}

.stepper button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.stepper-value {
  min-width: 1.2rem;
  text-align: center;
  font-weight: 700;
  color: var(--text);
}

.stepper.wide {
  width: 100%;
}

.stepper.wide button {
  width: 30px;
  height: 34px;
  font-size: 1.1rem;
}

.stepper.wide .stepper-value {
  flex: 1;
  font-size: 0.95rem;
}

.pascal-options {
  display: flex;
  gap: 0.3rem;
  flex-shrink: 0;
}

.pascal-btn {
  min-width: 2.2rem;
  padding: 0.3rem 0.4rem;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-size: 0.75rem;
  font-weight: 600;
}

.pascal-btn.active {
  background: var(--accent);
  color: oklch(0.16 0.02 85);
  border-color: var(--accent);
}

.loot-add {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--accent);
  font-size: 0.75rem;
  padding: 0.3rem 0.5rem;
  flex-shrink: 0;
}

.loot-add:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.loot-inline {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: -0.2rem 0 0.2rem;
}

.loot-inline select {
  flex: 1;
  min-width: 0;
  font-size: 1rem;
}

.error {
  color: #dc2626;
  font-size: 0.85rem;
  margin: 0 0 0.75rem;
}

.alert {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  border-radius: 10px;
  padding: 0.7rem 0.9rem;
  margin-bottom: 0.75rem;
  font-size: 0.85rem;
}

.alert p {
  margin: 0;
}

.alert-icon {
  flex-shrink: 0;
  line-height: 1.3;
}

.alert-warning {
  background: rgba(180, 83, 9, 0.12);
  border: 1px solid rgba(180, 83, 9, 0.35);
  color: #b45309;
}

.accent-2 {
  width: 100%;
}
</style>
