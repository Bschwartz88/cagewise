/** Four rising notes, made on the spot so there is no sound file to load. */
export function chime() {
  try {
    const ctx = new AudioContext();
    const start = ctx.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const t = start + i * 0.12;
      const long = i === 3 ? 1.1 : 0.35;
      const tone = ctx.createOscillator();
      const vol = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.value = hz;
      vol.gain.setValueAtTime(0, t);
      vol.gain.linearRampToValueAtTime(0.16, t + 0.015);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + long);
      tone.connect(vol).connect(ctx.destination);
      tone.start(t);
      tone.stop(t + long);
    });
    setTimeout(() => void ctx.close(), 2000);
  } catch {
    // No sound device or sound blocked: the message still shows.
  }
}
