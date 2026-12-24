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
  lastScores: { type: Array, default: () => [] },
  draft: { type: Object, default: null },
})

const emit = defineEmits(['submit', 'back', 'update:draft'])

const PASCAL_OPTIONS = [0, 10, 20]
const BASE_BONUS_CATEGORIES = BONUS_CATEGORIES.filter((c) => c.group === 'base')
const EXTENSION_BONUS_CATEGORIES = BONUS_CATEGORIES.filter(
  (c) => c.group === 'extension'
)
const OTHER_BONUS_CATEGORIES = BONUS_CATEGORIES.filter((c) => c.group === 'other')
const BONUS_SECTIONS = [
  { key: 'base', title: 'Jeu de base', categories: BASE_BONUS_CATEGORIES },
  { key: 'extension', title: 'Extension', categories: EXTENSION_BONUS_CATEGORIES },
  { key: 'other', title: 'Autres', categories: OTHER_BONUS_CATEGORIES },
]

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
const activePlayer = ref(0)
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
  activePlayer.value = 0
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

function resetBids() {
  entries.forEach((e) => {
    e.bid = 0
  })
}

const hasLastScores = computed(() => props.lastScores.length > 0)

function rankLabel(i) {
  const total = props.totals[i] ?? 0
  const rank = props.totals.filter((t) => (t ?? 0) > total).length + 1
  return rank === 1 ? '1er' : `${rank}e`
}

const bidTotal = computed(() =>
  entries.reduce((sum, e) => sum + (Number(e.bid) || 0), 0)
)

const bidHint = computed(() => {
  const diff = bidTotal.value - props.round
  if (diff === 0) return 'Autant de plis annoncés que de cartes'
  if (diff > 0) return `${diff} de plus que de plis : ça va se battre`
  return `${-diff} de moins que de plis : des plis sans preneur`
})

function adjustWon(i, delta) {
  entries[i].won = Math.max(0, Math.min(props.round, entries[i].won + delta))
}

function adjustKraken(delta) {
  krakenCancelled.value = Math.max(
    0,
    Math.min(props.round, krakenCancelled.value + delta)
  )
}

function selectPlayer(i) {
  activePlayer.value = i
}

function nextPlayer() {
  activePlayer.value = Math.min(props.players.length - 1, activePlayer.value + 1)
}

const isLastPlayer = computed(
  () => activePlayer.value === props.players.length - 1
)

const tabColumns = computed(() => Math.min(props.players.length, 5))

const bonusSections = computed(() =>
  BONUS_SECTIONS.filter(
    (s) =>
      s.key === 'base' ||
      s.categories.length ||
      (s.key === 'extension' && props.usePiratePowers)
  )
)

function bonusCount(key) {
  return entries[activePlayer.value].bonus[key] || 0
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

function removeLastLootEvent(pirateIndex) {
  const indexes = lootIndexesFor(pirateIndex)
  if (indexes.length) removeLootEvent(indexes[indexes.length - 1])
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
    activePlayer.value = 0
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

function formatPoints(n) {
  if (n === null) return '–'
  return n > 0 ? `+${n}` : `${n}`
}

function scoreClass(i) {
  const s = preview(i)
  return { positive: s > 0, negative: s < 0 }
}

function verdict(i) {
  const diff = Math.abs(entries[i].bid - entries[i].won)
  if (diff === 0) return 'Pari tenu !'
  return `Raté de ${diff} pli${diff > 1 ? 's' : ''}`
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
      <span class="header-logo">Skull King</span>
      <span class="header-sep" aria-hidden="true"></span>
      <div class="round-info">
        <div class="round-value">
          Manche {{ roundIndex }} <span class="round-max">/ {{ numRounds }}</span>
        </div>
        <div class="round-label">🂠 {{ round }} carte{{ round > 1 ? 's' : '' }}</div>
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
      <div class="slate">
        <div class="slate-row slate-head" :class="{ 'no-last': !hasLastScores }">
          <span>Pirate</span>
          <span v-if="hasLastScores" class="slate-center">Manche {{ roundIndex - 1 }}</span>
          <span class="slate-center">Mise</span>
        </div>
        <div
          v-for="(p, i) in players"
          :key="p"
          class="slate-row"
          :class="{ 'no-last': !hasLastScores }"
        >
          <div class="slate-player">
            <span class="slate-name">{{ p }}</span>
            <span class="slate-meta">{{ rankLabel(i) }} · {{ totals[i] ?? 0 }} pts</span>
          </div>
          <span
            v-if="hasLastScores"
            class="last-score"
            :class="{ positive: lastScores[i] > 0, negative: lastScores[i] < 0 }"
            >{{ formatPoints(lastScores[i] ?? 0) }}</span
          >
          <div class="stepper bid-stepper" :class="{ filled: entries[i].bid > 0 }">
            <button
              type="button"
              aria-label="Baisser la mise"
              @click="adjustBid(i, -1)"
              :disabled="entries[i].bid === 0"
            >
              −
            </button>
            <span class="stepper-value">{{ entries[i].bid }}</span>
            <button
              type="button"
              aria-label="Monter la mise"
              @click="adjustBid(i, 1)"
              :disabled="entries[i].bid === round"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div class="bid-summary">
        <div class="bid-summary-text">
          <span
            >Total annoncé <b>{{ bidTotal }}</b> pour {{ round }} pli{{
              round > 1 ? 's' : ''
            }}</span
          >
          <span class="bid-summary-hint">{{ bidHint }}</span>
        </div>
        <button
          type="button"
          class="secondary reset-btn"
          :disabled="bidTotal === 0"
          @click="resetBids"
        >
          Tout à 0
        </button>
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
      <div class="focus">
        <div class="tabs-head">
          <span class="tabs-label">Pirates</span>
          <span
            class="tricks-count"
            :class="{ ok: wonTotal === requiredWon }"
            >Plis <b>{{ wonTotal }} / {{ requiredWon }}</b></span
          >
        </div>

        <div
          class="player-tabs"
          :style="{ gridTemplateColumns: `repeat(${tabColumns}, minmax(0, 1fr))` }"
        >
          <button
            v-for="(p, i) in players"
            :key="p"
            type="button"
            class="player-tab"
            :class="{ active: activePlayer === i }"
            :aria-pressed="activePlayer === i"
            @click="selectPlayer(i)"
          >
            <span class="tab-name">{{ p }}</span>
            <span class="tab-score" :class="scoreClass(i)">{{
              formatPoints(preview(i))
            }}</span>
          </button>
        </div>

        <div class="focus-card">
          <div class="focus-head">
            <span class="focus-name">{{ players[activePlayer] }}</span>
            <span class="focus-total">Total {{ totals[activePlayer] ?? 0 }} pts</span>
          </div>
          <span class="bid-chip">Annonce : {{ entries[activePlayer].bid }}</span>

          <div class="big-stepper">
            <button
              type="button"
              class="big-btn"
              aria-label="Retirer un pli"
              @click="adjustWon(activePlayer, -1)"
              :disabled="entries[activePlayer].won === 0"
            >
              −
            </button>
            <div class="big-value">
              <span class="big-number">{{ entries[activePlayer].won }}</span>
              <span class="big-caption">plis gagnés</span>
            </div>
            <button
              type="button"
              class="big-btn plus"
              aria-label="Ajouter un pli"
              @click="adjustWon(activePlayer, 1)"
              :disabled="entries[activePlayer].won === round"
            >
              +
            </button>
          </div>

          <div class="verdict" :class="scoreClass(activePlayer)">
            <span>{{ verdict(activePlayer) }}</span>
            <b>{{ formatPoints(preview(activePlayer)) }}</b>
          </div>
        </div>

        <div v-for="section in bonusSections" :key="section.key" class="bonus-section">
          <div class="bonus-section-title">{{ section.title }}</div>

          <div class="bonus-tiles">
            <div
              v-for="cat in section.categories"
              :key="cat.key"
              class="bonus-tile"
              :class="{ active: bonusCount(cat.key) > 0 }"
            >
              <button
                type="button"
                class="tile-main"
                :disabled="bonusCount(cat.key) >= cat.max"
                @click="adjustBonus(activePlayer, cat.key, 1, cat.max)"
              >
                <span class="tile-text">
                  <span class="tile-label">{{ cat.label }}</span>
                  <span class="tile-points"
                    >{{ cat.points > 0 ? '+' : '' }}{{ cat.points }}</span
                  >
                </span>
                <span class="tile-count">{{ bonusCount(cat.key) }}</span>
              </button>
              <button
                v-if="bonusCount(cat.key) > 0"
                type="button"
                class="tile-minus"
                aria-label="Retirer"
                @click="adjustBonus(activePlayer, cat.key, -1, cat.max)"
              >
                −
              </button>
            </div>

            <div
              v-if="section.key === 'base'"
              class="bonus-tile"
              :class="{ active: lootIndexesFor(activePlayer).length > 0 }"
            >
              <button
                type="button"
                class="tile-main"
                :disabled="lootEvents.length >= MAX_LOOT_EVENTS"
                @click="addLootEvent(activePlayer)"
              >
                <span class="tile-text">
                  <span class="tile-label">Carte Butin (pli gagné)</span>
                  <span class="tile-points">+{{ LOOT_POINTS }}</span>
                </span>
                <span class="tile-count">{{ lootIndexesFor(activePlayer).length }}</span>
              </button>
              <button
                v-if="lootIndexesFor(activePlayer).length > 0"
                type="button"
                class="tile-minus"
                aria-label="Retirer"
                @click="removeLastLootEvent(activePlayer)"
              >
                −
              </button>
            </div>
          </div>

          <template v-if="section.key === 'base'">
            <div
              v-for="idx in lootIndexesFor(activePlayer)"
              :key="idx"
              class="loot-inline"
            >
              <select v-model="lootEvents[idx].lootPlayer">
                <option :value="null" disabled>Joueur du Butin</option>
                <option
                  v-for="(p, pi) in players"
                  :key="pi"
                  :value="pi"
                  :disabled="pi === activePlayer"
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
          </template>

          <div
            v-if="section.key === 'extension' && usePiratePowers"
            class="bonus-row pascal-row"
          >
            <span class="bonus-label">Pascal le Flambeur</span>
            <div class="pascal-options">
              <button
                v-for="opt in PASCAL_OPTIONS"
                :key="opt"
                type="button"
                class="pascal-btn"
                :class="{ active: entries[activePlayer].pascalBonus === opt }"
                @click="entries[activePlayer].pascalBonus = opt"
              >
                {{ opt }}
              </button>
            </div>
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

      <button v-if="!isLastPlayer" class="accent-2" @click="nextPlayer">
        Pirate suivant : {{ players[activePlayer + 1] }}
      </button>
      <button v-else class="accent-2" :disabled="!canSubmit()" @click="submit">
        Valider la manche
      </button>
    </template>
  </div>
</template>

<style scoped>
.round-entry {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 0 2.5rem;
}

.round-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.4rem 0.75rem 0.4rem 0.35rem;
  margin-bottom: 0.75rem;
}

.back-btn {
  flex-shrink: 0;
}

.header-logo {
  flex-shrink: 0;
  font-family: var(--font-display);
  font-size: 1.35rem;
  line-height: 1;
  letter-spacing: 0.5px;
  color: var(--accent);
}

.header-sep {
  flex-shrink: 0;
  width: 1px;
  height: 28px;
  background: var(--border-strong);
}

.round-info {
  flex: 1;
  min-width: 0;
}

.round-label {
  font-size: 0.68rem;
  letter-spacing: 0.4px;
  color: var(--muted);
  text-transform: uppercase;
}

.round-value {
  font-size: 1.05rem;
  font-weight: 800;
  line-height: 1.2;
  color: var(--text);
  white-space: nowrap;
}

.round-max {
  color: var(--muted);
  font-weight: 600;
  font-size: 0.85rem;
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
  margin-bottom: 0.75rem;
}

.step-indicator .active {
  color: var(--accent);
  font-weight: 700;
}

.step-sep {
  color: var(--muted);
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

.slate {
  max-width: 560px;
  margin: 0 auto 0.75rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0 0.65rem 0.25rem;
}

.slate-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 58px 124px;
  gap: 0.5rem;
  align-items: center;
  min-height: 52px;
  border-top: 1px solid var(--border);
}

.slate-row.no-last {
  grid-template-columns: minmax(0, 1fr) 124px;
}

.slate-head {
  min-height: 30px;
  border-top: none;
  font-size: 0.68rem;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: var(--muted);
}

.slate-center {
  text-align: center;
}

.slate-player {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.slate-name {
  font-weight: 700;
  font-size: 0.9rem;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.slate-meta {
  font-size: 0.72rem;
  line-height: 1.2;
  color: var(--muted);
}

.last-score {
  justify-self: center;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--muted);
  background: var(--card-alt);
  border-radius: 10px;
  padding: 0.05rem 0.5rem;
}

.last-score.positive {
  color: var(--positive);
  background: color-mix(in oklch, var(--positive) 14%, transparent);
}

.last-score.negative {
  color: var(--negative);
  background: color-mix(in oklch, var(--negative) 14%, transparent);
}

.bid-stepper {
  border-radius: 10px;
}

.bid-stepper.filled {
  border-color: color-mix(in oklch, var(--accent) 45%, var(--border-strong));
}

.bid-stepper button {
  width: 42px;
  height: 44px;
  font-size: 1.2rem;
  color: var(--accent);
}

.bid-stepper .stepper-value {
  flex: 1;
  font-size: 1.05rem;
  font-weight: 800;
}

.bid-stepper.filled .stepper-value {
  color: var(--accent);
}

.bid-summary {
  max-width: 560px;
  margin: 0 auto 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.6rem 0.9rem;
}

.bid-summary-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  font-size: 0.85rem;
}

.bid-summary-text b {
  color: var(--accent);
}

.bid-summary-hint {
  font-size: 0.72rem;
  color: var(--muted);
}

.reset-btn {
  flex-shrink: 0;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.5rem 0.75rem;
}

.reset-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.focus {
  max-width: 560px;
  margin: 0 auto 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.tabs-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: -0.4rem;
}

.tabs-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: var(--muted);
}

.tricks-count {
  font-size: 0.8rem;
  color: var(--muted);
}

.tricks-count b {
  color: var(--accent);
}

.tricks-count.ok b {
  color: var(--positive);
}

.player-tabs {
  display: grid;
  gap: 6px;
}

.player-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  min-height: 48px;
  padding: 0.3rem 0.25rem;
  background: var(--card-alt);
  border: 1px solid var(--border);
  color: var(--text);
}

.player-tab.active {
  background: var(--input-bg);
  border-color: var(--accent);
}

.tab-name {
  max-width: 100%;
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tab-score {
  font-size: 0.72rem;
  line-height: 1.1;
  color: var(--muted);
}

.tab-score.positive,
.verdict.positive {
  color: var(--positive);
}

.tab-score.negative,
.verdict.negative {
  color: var(--negative);
}

.focus-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}

.focus-head {
  align-self: stretch;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.focus-name {
  font-family: var(--font-display);
  font-size: 2rem;
  line-height: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.focus-total {
  flex-shrink: 0;
  font-size: 0.78rem;
  color: var(--muted);
}

.bid-chip {
  align-self: flex-start;
  font-size: 0.78rem;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
  padding: 0.15rem 0.6rem;
}

.big-stepper {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.big-btn {
  width: 64px;
  height: 64px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--border-strong);
  background: var(--input-bg);
  color: var(--accent-2);
  font-size: 1.8rem;
  line-height: 1;
}

.big-btn.plus {
  border-color: var(--accent-2);
  background: var(--accent-2);
  color: oklch(0.14 0.02 190);
}

.big-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.big-value {
  width: 96px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.big-number {
  font-size: 4.5rem;
  font-weight: 800;
  line-height: 1;
}

.big-caption {
  font-size: 0.72rem;
  color: var(--muted);
}

.verdict {
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 0 0.9rem;
  border-radius: 10px;
  background: var(--card-alt);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--muted);
}

.verdict.positive {
  background: color-mix(in oklch, var(--positive) 14%, transparent);
}

.verdict.negative {
  background: color-mix(in oklch, var(--negative) 14%, transparent);
}

.verdict b {
  font-size: 1.2rem;
  font-weight: 800;
}

.bonus-tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.bonus-tile {
  display: flex;
  align-items: stretch;
  min-height: 56px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}

.bonus-tile.active {
  border-color: var(--accent);
}

.tile-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  border: none;
  border-radius: 0;
  background: transparent;
  color: var(--text);
  font-weight: 600;
  text-align: left;
}

.tile-main:disabled {
  cursor: default;
}

.tile-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.tile-label {
  font-size: 0.78rem;
  line-height: 1.2;
}

.tile-points {
  font-size: 0.72rem;
  color: var(--accent);
}

.tile-count {
  flex-shrink: 0;
  min-width: 26px;
  height: 26px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--input-bg);
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 800;
}

.bonus-tile.active .tile-count {
  background: var(--accent);
  color: oklch(0.16 0.02 85);
}

.tile-minus {
  flex: none;
  width: 40px;
  padding: 0;
  border: none;
  border-left: 1px solid var(--border);
  border-radius: 0;
  background: transparent;
  color: var(--accent);
  font-size: 1.2rem;
}

.bonus-section {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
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
