let audio: AudioContext | null = null

/** Phones only allow sound that a tap has prepared, so call this from the start button. */
export function readyChime() {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch { /* No sound here; the timer still works. */ }
}

/** Two soft notes, made here so there is no sound file to load. Silent if not prepared. */
export function chime() {
  if (audio?.state !== 'running') return
  const out = audio
  ;[523.25, 783.99].forEach((pitch, i) => {
    const from = out.currentTime + i * 0.28
    const note = out.createOscillator()
    const volume = out.createGain()
    note.frequency.value = pitch
    volume.gain.setValueAtTime(0.0001, from)
    volume.gain.exponentialRampToValueAtTime(0.18, from + 0.03)
    volume.gain.exponentialRampToValueAtTime(0.0001, from + 1.6)
    note.connect(volume).connect(out.destination)
    note.start(from)
    note.stop(from + 1.7)
  })
}
