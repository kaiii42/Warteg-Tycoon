import { preferences } from '../core/game'
import { current, type Batch } from '../core/kitchen'

let audio: AudioContext | undefined
let noise: AudioBuffer | undefined
export function suspendAudio() {
  if (audio?.state === 'running') void audio.suspend().catch(() => {})
}
export function tone(frequency = 543) {
  if (!preferences.sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state !== 'running') void audio.resume().catch(() => {})
  const osc = audio.createOscillator(),
    g = audio.createGain()
  osc.connect(g).connect(audio.destination)
  osc.frequency.value = frequency
  g.gain.setValueAtTime(0.061, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.131)
  osc.start()
  osc.stop(audio.currentTime + 0.145)
}
function burst(hz: number, seconds: number) {
  if (!audio || !preferences.sound) return
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    g = audio.createGain()
  src.buffer = noise
  src.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = hz
  const now = audio.currentTime
  g.gain.setValueAtTime(0.141, now)
  g.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
  src.connect(filter).connect(g).connect(audio.destination)
  src.start()
  src.stop(now + seconds)
}
export function kitchenSound(batch: Batch) {
  const op = current(batch)
  if (op === 'fry' || op === 'brew' || op === 'steam') {
    tone(266)
    burst(op === 'fry' ? 5600 : 1300, 1.85)
  } else if (op === 'chop' || op === 'grind') {
    tone(163)
    burst(710, 0.116)
  } else burst(1800, 0.637)
}
