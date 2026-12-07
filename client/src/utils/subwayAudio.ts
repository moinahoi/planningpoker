// Lightweight procedural Hamburg U-Bahn sound cues via Web Audio API.
// Fails silently in headless/jsdom environments or before user gesture.

let ctx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    ctx ??= new Ctor()
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    return ctx
  } catch {
    return null
  }
}

/** Mechanical Hamburg paper-ticket validator click ("ka-chunk"). */
export function playTicketPunch(): void {
  const audio = getContext()
  if (!audio) return
  const now = audio.currentTime

  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(520, now)
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.055)
  gain.gain.setValueAtTime(0.08, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
  osc.connect(gain).connect(audio.destination)
  osc.start(now)
  osc.stop(now + 0.07)
}

/** Iconic two-tone descending U-Bahn door-closing warning beep ("dü-dü"). */
export function playDoorChime(step: number): void {
  const audio = getContext()
  if (!audio) return
  const now = audio.currentTime
  const base = step === 1 ? 880 : 740

  for (const [offset, freq] of [
    [0, base],
    [0.12, base * 0.78],
  ] as const) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + offset)
    gain.gain.setValueAtTime(0.0001, now + offset)
    gain.gain.linearRampToValueAtTime(0.055, now + offset + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1)
    osc.connect(gain).connect(audio.destination)
    osc.start(now + offset)
    osc.stop(now + offset + 0.11)
  }
}

/** Pneumatic door hiss + gentle DT5 traction-motor hum on departure or arrival. */
export function playTrainTransition(mode: 'depart' | 'arrive'): void {
  const audio = getContext()
  if (!audio) return
  const now = audio.currentTime

  // Short filtered white-noise pneumatic door hiss
  const length = Math.floor(audio.sampleRate * 0.28)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.35

  const noise = audio.createBufferSource()
  noise.buffer = buffer
  const filter = audio.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(mode === 'depart' ? 1400 : 1900, now)
  filter.Q.value = 1.6
  const noiseGain = audio.createGain()
  noiseGain.gain.setValueAtTime(0.04, now)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27)
  noise.connect(filter).connect(noiseGain).connect(audio.destination)
  noise.start(now)

  // Electric traction inverter sweep
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'sawtooth'
  const lp = audio.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 340
  if (mode === 'depart') {
    osc.frequency.setValueAtTime(75, now + 0.18)
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.95)
  } else {
    osc.frequency.setValueAtTime(210, now)
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.72)
  }
  gain.gain.setValueAtTime(0.0001, now + (mode === 'depart' ? 0.18 : 0))
  gain.gain.linearRampToValueAtTime(0.032, now + 0.32)
  gain.gain.exponentialRampToValueAtTime(0.001, now + (mode === 'depart' ? 1.0 : 0.78))
  osc.connect(lp).connect(gain).connect(audio.destination)
  osc.start(now + (mode === 'depart' ? 0.18 : 0))
  osc.stop(now + 1.05)
}
