// Call sounds of the v82 prototype: 425 Hz ring (1 s on, every 1.6 s) and the 880 Hz blip when Eva answers.
export function createRingtone(): (answered?: boolean) => void {
  const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return () => undefined;
  const context = new Context();
  const play = (frequency: number, shape: (gain: AudioParam, t: number) => number) => {
    const oscillator = context.createOscillator(), gain = context.createGain(), t = context.currentTime;
    oscillator.frequency.value = frequency;
    oscillator.connect(gain); gain.connect(context.destination);
    const end = shape(gain.gain, t);
    oscillator.start(t); oscillator.stop(end + .02);
  };
  const ring = () => play(425, (gain, t) => {
    gain.setValueAtTime(0, t); gain.linearRampToValueAtTime(.09, t + .03);
    gain.setValueAtTime(.09, t + .95); gain.linearRampToValueAtTime(0, t + 1);
    return t + 1;
  });
  void context.resume().catch(() => undefined);
  ring();
  const timer = window.setInterval(ring, 1600);
  let stopped = false;
  return (answered = false) => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    if (answered) play(880, (gain, t) => { gain.setValueAtTime(.07, t); gain.exponentialRampToValueAtTime(.001, t + .18); return t + .18; });
    window.setTimeout(() => void context.close().catch(() => undefined), answered ? 260 : 0);
  };
}
