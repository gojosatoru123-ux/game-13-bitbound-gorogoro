
export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicOsc: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  private isMusicPlaying: boolean = false;
  private currentTheme: number = -1;

  constructor() {
    // Context will be initialized on first user interaction
  }

  private init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.1;
    this.musicGain.connect(this.masterGain);
  }

  public resume() {
    this.init();
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 1, sweep: number = 0) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (sweep !== 0) {
      osc.frequency.exponentialRampToValueAtTime(freq + sweep, this.ctx.currentTime + duration);
    }

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  public playJump() {
    this.playTone(150, 'square', 0.1, 0.5, 400);
  }

  public playCoin() {
    this.playTone(800, 'sine', 0.1, 0.4);
    setTimeout(() => this.playTone(1000, 'sine', 0.1, 0.4), 50);
  }

  public playGem() {
    const notes = [600, 800, 1000, 1200];
    notes.forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.2, 0.3), i * 100);
    });
  }

  public playKey() {
    this.playTone(400, 'square', 0.05, 0.3, -200);
  }

  public playGenie() {
    this.playTone(200, 'sine', 0.5, 0.5, 800);
  }

  public playDeath() {
    this.playTone(300, 'sawtooth', 0.4, 0.5, -250);
  }

  public playWin() {
    const notes = [400, 500, 600, 800];
    notes.forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'square', 0.3, 0.4), i * 150);
    });
  }

  public playDoor() {
    this.playTone(100, 'sawtooth', 0.2, 0.4, 50);
  }

  public playCheckpoint() {
    this.playTone(400, 'sine', 0.1, 0.3);
    setTimeout(() => this.playTone(600, 'sine', 0.1, 0.3), 100);
  }

  public startMusic(theme: number) {
    this.resume();
    if (this.currentTheme === theme && this.isMusicPlaying) return;
    this.stopMusic();

    this.currentTheme = theme;
    this.isMusicPlaying = true;
    this.playMusicLoop();
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    this.currentTheme = -1;
  }

  private playMusicLoop() {
    if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;

    const themes = [
      [261.63, 329.63, 392.00, 523.25], // C Major
      [220.00, 261.63, 329.63, 440.00], // A Minor
      [293.66, 349.23, 440.00, 587.33], // D Minor
      [196.00, 246.94, 293.66, 392.00]  // G Major
    ];

    const melody = themes[this.currentTheme % themes.length];
    let noteIdx = 0;

    const playNextNote = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(melody[noteIdx], this.ctx.currentTime);

      g.gain.setValueAtTime(0.1, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

      osc.connect(g);
      g.connect(this.musicGain);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.5);

      noteIdx = (noteIdx + 1) % melody.length;
      setTimeout(playNextNote, 500);
    };

    playNextNote();
  }
}

export const soundManager = new SoundManager();
