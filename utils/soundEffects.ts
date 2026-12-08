class SoundEffect {
  private audioContext: AudioContext | null = null;

  constructor(private generateSound: (context: AudioContext) => void) {}

  play() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    this.generateSound(this.audioContext);
  }
}

const tone = (type: OscillatorType, from: number, to: number | null, gain: number, dur: number) =>
  (context: AudioContext) => {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, context.currentTime);
    if (to !== null) oscillator.frequency.linearRampToValueAtTime(to, context.currentTime + dur);
    gainNode.gain.setValueAtTime(gain, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + dur);
    oscillator.start();
    oscillator.stop(context.currentTime + dur);
  };

export const flagSound = new SoundEffect(tone('sine', 800, null, 0.1, 0.1));
export const clearSound = new SoundEffect(tone('sine', 880, null, 0.1, 0.1));
export const refreshSound = new SoundEffect(tone('triangle', 523.25, 987.77, 0.1, 0.2));
export const bombSound = new SoundEffect(tone('sawtooth', 100, 10, 0.3, 0.5));

export const winSound = new SoundEffect((context) => {
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.type = 'sine';
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  const noteDuration = 0.15;
  notes.forEach((note, index) => {
    oscillator.frequency.setValueAtTime(note, context.currentTime + index * noteDuration);
    gainNode.gain.setValueAtTime(0.2, context.currentTime + index * noteDuration);
    gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + (index + 1) * noteDuration);
  });
  oscillator.start();
  oscillator.stop(context.currentTime + notes.length * noteDuration);
});
