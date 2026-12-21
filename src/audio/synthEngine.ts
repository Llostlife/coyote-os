import { RADIO_STATIONS, SwitchProfile } from '../types';

class CoyoteSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private radioGain: GainNode | null = null;
  private radioAnalyser: AnalyserNode | null = null;
  private radioInterval: number | null = null;
  private radioStep = 0;
  private radioPlaying = false;
  private radioStationIdx = 0;
  private radioVolume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.radioGain = this.ctx.createGain();
      this.radioGain.gain.value = this.radioVolume;
      this.radioAnalyser = this.ctx.createAnalyser();
      this.radioAnalyser.fftSize = 64;
      this.radioGain.connect(this.radioAnalyser);
      this.radioAnalyser.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playBootSequence() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Relay clack
    this.playSwitchToggle();

    // Turbine spool-up sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.75);
    osc.frequency.exponentialRampToValueAtTime(98, now + 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.75);

    gain.gain.setValueAtTime(0.001, now + 0.08);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now + 0.08);
    osc.stop(now + 1.28);

    // CrystalDome optical chime
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const ch = ctx.createOscillator();
      const cg = ctx.createGain();
      ch.type = 'triangle';
      const t = now + 0.35 + idx * 0.09;
      ch.frequency.setValueAtTime(freq, t);
      cg.gain.setValueAtTime(0.001, t);
      cg.gain.linearRampToValueAtTime(0.09, t + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      ch.connect(cg);
      cg.connect(this.masterGain!);
      ch.start(t);
      ch.stop(t + 0.3);
    });

    this.startEngineLoop();
  }

  public playShutdownSequence() {
    const ctx = this.ensureContext();
    this.stopEngineLoop();
    this.stopRadio();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.55);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public startEngineLoop() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.engineOsc1) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.value = 46;
    osc2.frequency.value = 92.5;

    filter.type = 'lowpass';
    filter.frequency.value = 165;
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.075, ctx.currentTime + 0.8);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start();
    osc2.start();

    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = filter;
    this.engineGain = gain;
  }

  public updateEngineRpm(speedMph: number, overdrive: boolean, stealth: boolean) {
    if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const norm = Math.max(0, Math.min(1, speedMph / 240));
    const baseFreq = 42 + norm * 62 + (overdrive ? 26 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.14);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.14);
    this.engineFilter.frequency.setTargetAtTime(140 + norm * 320 + (overdrive ? 280 : 0), now, 0.15);
    this.engineGain.gain.setTargetAtTime(stealth ? 0.018 : overdrive ? 0.11 : 0.068, now, 0.18);
  }

  public stopEngineLoop() {
    if (this.engineOsc1) {
      try {
        this.engineOsc1.stop();
        this.engineOsc2?.stop();
      } catch {
        // ignore
      }
      this.engineOsc1.disconnect();
      this.engineOsc2?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineFilter = null;
      this.engineGain = null;
    }
  }

  public playKeySwitch(profile: SwitchProfile, isSpaceOrEnter = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const pitchScale = isSpaceOrEnter ? 0.82 : 1.0;

    if (profile === 'thock') {
      // Deep lubed linear thock: low woody thump + soft filtered noise transient
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(185 * jitter * pitchScale, now);
      body.frequency.exponentialRampToValueAtTime(62 * pitchScale, now + 0.055);
      bodyGain.gain.setValueAtTime(0.24, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      body.connect(bodyGain);
      bodyGain.connect(this.masterGain);
      body.start(now);
      body.stop(now + 0.07);

      this.playNoiseBurst(ctx, 0.025, 1100 * jitter, 1.4, 0.11);
    } else if (profile === 'clicky') {
      // Crisp mechanical click-jacket snap
      const snap = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snap.type = 'square';
      snap.frequency.setValueAtTime(2200 * jitter * pitchScale, now);
      snap.frequency.exponentialRampToValueAtTime(480, now + 0.018);
      snapGain.gain.setValueAtTime(0.11, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
      snap.connect(snapGain);
      snapGain.connect(this.masterGain);
      snap.start(now);
      snap.stop(now + 0.025);

      this.playNoiseBurst(ctx, 0.02, 3600 * jitter, 2.2, 0.16);
    } else {
      // Retro cyberdeck terminal clack + subtle digital blip
      const blip = ctx.createOscillator();
      const blipGain = ctx.createGain();
      blip.type = 'square';
      blip.frequency.setValueAtTime((isSpaceOrEnter ? 660 : 980) * jitter, now);
      blipGain.gain.setValueAtTime(0.06, now);
      blipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      blip.connect(blipGain);
      blipGain.connect(this.masterGain);
      blip.start(now);
      blip.stop(now + 0.035);

      this.playNoiseBurst(ctx, 0.018, 2100, 1.6, 0.09);
    }
  }

  private playNoiseBurst(ctx: AudioContext, duration: number, centerFreq: number, q: number, level: number) {
    if (!this.masterGain) return;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = level;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  public playSwitchToggle() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
    this.playNoiseBurst(ctx, 0.016, 2600, 2.0, 0.12);
  }

  public playRadarPing() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playEmpBlast() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.72);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.8);
    this.playNoiseBurst(ctx, 0.42, 900, 0.7, 0.22);
  }

  public playError() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [0, 0.1].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now + offset);
      gain.gain.setValueAtTime(0.09, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.08);
    });
  }

  public startRadio(stationIdx: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.radioGain) return;
    this.stopRadio();
    this.radioStationIdx = stationIdx % RADIO_STATIONS.length;
    this.radioPlaying = true;
    this.radioStep = 0;

    const station = RADIO_STATIONS[this.radioStationIdx];
    const stepMs = (60 / station.bpm / 2) * 1000;

    const triggerNote = () => {
      if (!this.ctx || !this.radioGain || !this.radioPlaying) return;
      const now = this.ctx.currentTime;
      const noteFreq = station.notes[this.radioStep % station.notes.length];

      // Bass synth
      const bass = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();
      bass.type = this.radioStationIdx === 1 ? 'sawtooth' : 'square';
      bass.frequency.setValueAtTime(noteFreq, now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(this.radioStationIdx === 2 ? 420 : 880, now);
      bassFilter.frequency.exponentialRampToValueAtTime(160, now + 0.2);

      bassGain.gain.setValueAtTime(0.22, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      bass.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.radioGain);
      bass.start(now);
      bass.stop(now + 0.25);

      // Arpeggio lead on off-beats
      if (this.radioStep % 2 === 0) {
        const arp = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arp.type = 'triangle';
        const mult = this.radioStep % 4 === 0 ? 4 : 3;
        arp.frequency.setValueAtTime(noteFreq * mult, now);
        arpGain.gain.setValueAtTime(0.09, now);
        arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        arp.connect(arpGain);
        arpGain.connect(this.radioGain);
        arp.start(now);
        arp.stop(now + 0.21);
      }

      // Kick thump on quarter beats
      if (this.radioStep % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(128, now);
        kick.frequency.exponentialRampToValueAtTime(38, now + 0.09);
        kickGain.gain.setValueAtTime(0.28, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        kick.connect(kickGain);
        kickGain.connect(this.radioGain);
        kick.start(now);
        kick.stop(now + 0.13);
      }

      this.radioStep += 1;
    };

    triggerNote();
    this.radioInterval = window.setInterval(triggerNote, stepMs);
  }

  public stopRadio() {
    this.radioPlaying = false;
    if (this.radioInterval !== null) {
      clearInterval(this.radioInterval);
      this.radioInterval = null;
    }
  }

  public setRadioVolume(vol: number) {
    this.radioVolume = Math.max(0, Math.min(1, vol));
    if (this.radioGain && this.ctx) {
      this.radioGain.gain.setTargetAtTime(this.radioVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getSpectrumData(): number[] {
    if (!this.radioAnalyser || !this.radioPlaying) {
      return new Array(16).fill(4);
    }
    const arr = new Uint8Array(this.radioAnalyser.frequencyBinCount);
    this.radioAnalyser.getByteFrequencyData(arr);
    const bars: number[] = [];
    for (let i = 0; i < 16; i++) {
      bars.push(Math.max(6, Math.round((arr[i] / 255) * 100)));
    }
    return bars;
  }
}

export const synthEngine = new CoyoteSynthEngine();
