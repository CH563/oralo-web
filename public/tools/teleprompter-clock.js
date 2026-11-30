// Time-based scrolling: independent of display refresh rate and paused time.
export class PrompterClock {
  constructor() { this.reset(); }
  reset() { this.state = 'idle'; this.position = 0; this.elapsed = 0; this.remaining = 0; this.last = null; }
  start(now, countdown = 0) {
    if (this.state === 'finished') this.reset();
    this.remaining = this.state === 'idle' ? countdown * 1000 : 0;
    this.state = this.remaining > 0 ? 'countdown' : 'playing';
    this.last = now;
  }
  pause() { if (['playing', 'countdown'].includes(this.state)) this.state = 'paused'; this.last = null; }
  seek(position, max) { this.position = Math.min(Math.max(0, position), Math.max(0, max)); }
  tick(now, speed, max) {
    if (!['countdown', 'playing'].includes(this.state)) return;
    let delta = Math.max(0, Math.min(100, now - (this.last ?? now)));
    this.last = now;
    if (this.state === 'countdown') {
      const waiting = Math.min(delta, this.remaining);
      this.remaining -= waiting; delta -= waiting;
      if (this.remaining > 0) return;
      this.state = 'playing';
    }
    this.elapsed += delta;
    this.position = Math.min(Math.max(0, max), this.position + speed * delta / 1000);
    if (this.position >= max) { this.state = 'finished'; this.last = null; }
  }
}
export function formatElapsed(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
