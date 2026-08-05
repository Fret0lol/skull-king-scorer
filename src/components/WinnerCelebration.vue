<script setup>
import { computed } from 'vue'

const COLORS = [
  '#2a78d6',
  '#1baf7a',
  '#eda100',
  '#008300',
  '#4a3aa7',
  '#e34948',
  '#e87ba4',
  '#eb6834',
]

function rand(min, max) {
  return min + Math.random() * (max - min)
}

const confettiPieces = Array.from({ length: 60 }, (_, i) => ({
  left: rand(0, 100),
  delay: rand(0, 3),
  duration: rand(3, 5.5),
  color: COLORS[i % COLORS.length],
  rot: rand(180, 720),
  drift: rand(-120, 120),
  size: rand(6, 11),
}))

const EMOJIS = ['🏴‍☠️', '🦜', '⚓', '🗺️', '🦑']

const emojiPieces = Array.from({ length: 22 }, (_, i) => ({
  left: rand(0, 100),
  delay: rand(0, 4.5),
  duration: rand(5, 8.5),
  rot: rand(-35, 35),
  drift: rand(-90, 90),
  size: rand(28, 44),
  emoji: EMOJIS[i % EMOJIS.length],
}))

const fireworks = Array.from({ length: 5 }, (_, i) => ({
  top: rand(8, 45),
  left: 12 + i * 18 + rand(-5, 5),
  delay: i * 0.5,
  color: COLORS[(i * 2) % COLORS.length],
}))

const sparks = Array.from({ length: 12 }, (_, i) => i * 30)

const props = defineProps({
  names: { type: Array, required: true },
})

const message = computed(() =>
  props.names.length > 1
    ? `${props.names.join(', ')}, vous êtes trop forts ! 🏆`
    : `${props.names[0]}, t'es trop fort ! 🏆`
)
</script>

<template>
  <div class="celebration">
    <div class="confetti-layer">
      <span
        v-for="(c, i) in confettiPieces"
        :key="i"
        class="confetti-piece"
        :style="{
          left: `${c.left}%`,
          animationDelay: `${c.delay}s`,
          animationDuration: `${c.duration}s`,
          background: c.color,
          width: `${c.size}px`,
          height: `${c.size * 1.6}px`,
          '--rot': `${c.rot}deg`,
          '--drift': `${c.drift}px`,
        }"
      ></span>
      <span
        v-for="(e, i) in emojiPieces"
        :key="`emoji-${i}`"
        class="emoji-piece"
        :style="{
          left: `${e.left}%`,
          animationDelay: `${e.delay}s`,
          animationDuration: `${e.duration}s`,
          fontSize: `${e.size}px`,
          '--rot': `${e.rot}deg`,
          '--drift': `${e.drift}px`,
        }"
        >{{ e.emoji }}</span
      >
    </div>

    <div class="fireworks-layer">
      <div
        v-for="(f, i) in fireworks"
        :key="i"
        class="firework"
        :style="{ top: `${f.top}%`, left: `${f.left}%`, animationDelay: `${f.delay}s` }"
      >
        <span
          v-for="a in sparks"
          :key="a"
          class="spark"
          :style="{ '--angle': `${a}deg`, background: f.color, animationDelay: `${f.delay}s` }"
        ></span>
      </div>
    </div>

    <div class="celebration-content">
      <p class="celebration-message">{{ message }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.celebration {
  position: relative;
  min-height: 260px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  margin-bottom: 1.5rem;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(180deg, var(--card), var(--bg));
  border: 1px solid var(--border);
}

.confetti-layer,
.fireworks-layer {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 200;
}

.confetti-piece {
  position: absolute;
  top: -24px;
  border-radius: 2px;
  opacity: 0.95;
  animation-name: confetti-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes confetti-fall {
  0% {
    transform: translateY(-10vh) translateX(0) rotate(0deg);
    opacity: 1;
  }
  100% {
    transform: translateY(110vh) translateX(var(--drift)) rotate(var(--rot));
    opacity: 0.85;
  }
}

.emoji-piece {
  position: absolute;
  top: -30px;
  line-height: 1;
  animation-name: emoji-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes emoji-fall {
  0% {
    transform: translateY(-10vh) translateX(0) rotate(0deg);
    opacity: 1;
  }
  100% {
    transform: translateY(110vh) translateX(var(--drift)) rotate(var(--rot));
    opacity: 0.9;
  }
}

.firework {
  position: absolute;
  width: 0;
  height: 0;
}

.spark {
  position: absolute;
  top: 0;
  left: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  transform: rotate(var(--angle));
  animation-name: spark-burst;
  animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  animation-iteration-count: infinite;
  animation-duration: 1.6s;
}

@keyframes spark-burst {
  0% {
    transform: rotate(var(--angle)) translateX(0) scale(1);
    opacity: 1;
  }
  70% {
    opacity: 1;
  }
  100% {
    transform: rotate(var(--angle)) translateX(70px) scale(0.2);
    opacity: 0;
  }
}

.celebration-content {
  position: relative;
  z-index: 2;
}

.celebration-message {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 0.5rem;
}

@media (prefers-reduced-motion: reduce) {
  .confetti-piece,
  .emoji-piece,
  .spark {
    animation: none;
    display: none;
  }
}
</style>
