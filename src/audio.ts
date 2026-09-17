export class Soundscape {
  context: AudioContext | null = null;
  enabled = true;
  timer: ReturnType<typeof setInterval> | null = null;
  note = 0;
  start() {
    if (!this.enabled) return;
    this.context ??= new AudioContext();
    void this.context.resume().catch(() => {});
    if (this.timer) return;
    this.timer = setInterval(() => {
      const melody = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66];
      this.tone(melody[this.note++ % melody.length], 1.8, 0.022, "sine");
    }, 720);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.context) void this.context.suspend().catch(() => {});
  }
  tone(
    frequency: number,
    duration: number,
    volume = 0.055,
    type: OscillatorType = "sine",
  ) {
    if (!this.enabled || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, this.context.currentTime);
    gain.gain.linearRampToValueAtTime(volume, this.context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      this.context.currentTime + duration,
    );
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + duration);
  }
  play(event: string) {
    const tones: Record<string, number> = {
      jump: 330,
      attack: 185,
      magic: 660,
      collect: 880,
      hit: 220,
      hurt: 130,
      win: 1046,
    };
    this.tone(
      tones[event] ?? 440,
      event === "win" ? 1.3 : 0.22,
      0.05,
      event === "hurt" ? "triangle" : "sine",
    );
  }
}
