/**
 * Sintetizador de Áudio Automotivo e Mecânico (Web Audio API)
 * - Emite som de partida do motor (arranque/crank) e marcha lenta contínua da Fiat Doblò
 * - Emite som de rolamentos de esferas de aço nos trilhos telescópicos
 * - Emite clique metálico das travas de retenção
 */
export class MechanicalAudio {
  audioCtx: AudioContext | null = null;
  enabled: boolean = true;
  slidingOsc: OscillatorNode | null = null;
  slidingGain: GainNode | null = null;

  // Áudio do Motor da Van (Partida + Marcha Lenta Contínua)
  isEngineRunning: boolean = false;
  engineMasterGain: GainNode | null = null;
  starterMasterGain: GainNode | null = null;
  starterNodes: AudioNode[] = [];
  engineOsc1: OscillatorNode | null = null;
  engineOsc2: OscillatorNode | null = null;
  engineAlternatorOsc: OscillatorNode | null = null;
  engineLFO: OscillatorNode | null = null;
  engineLFOGain: GainNode | null = null;
  engineFilter: BiquadFilterNode | null = null;
  starterTimer: any = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Áudio do Ar-Condicionado 12V (Soprador + Compressor Inverter)
  isAcRunning: boolean = false;
  acIntensity: number = 0.7;
  acMasterGain: GainNode | null = null;
  acNodes: AudioNode[] = [];
  acNoiseLoop: AudioBufferSourceNode | null = null;
  acAirFilter: BiquadFilterNode | null = null;
  acCompOsc1: OscillatorNode | null = null;
  acCompOsc2: OscillatorNode | null = null;

  initContext() {
    if (!this.audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const durationSec = 1.6;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private createSoftClipCurve(drive: number = 2.8): Float32Array<ArrayBuffer> {
    const samples = 512;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  toggleSound(enable: boolean) {
    this.enabled = enable;
    if (!this.enabled) {
      if (this.engineMasterGain && this.audioCtx) {
        this.engineMasterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      }
      if (this.starterMasterGain && this.audioCtx) {
        this.starterMasterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      }
      if (this.slidingGain && this.audioCtx) {
        this.slidingGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      }
      if (this.acMasterGain && this.audioCtx) {
        this.acMasterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      }
    } else {
      if (this.isEngineRunning) {
        this.startEngineSound();
      }
      if (this.isAcRunning) {
        this.startAirConditionerSound(this.acIntensity);
      }
    }
  }

  /**
   * Toca o som realista de ignição automotiva (clique do solenoide/bendix +
   * motor de arranque girando os 4 cilindros em compressão + explosão inicial)
   * e entra suavemente na marcha lenta contínua da Fiat Doblò.
   */
  startEngineSound() {
    this.initContext();
    this.isEngineRunning = true;
    if (!this.enabled || !this.audioCtx) return;

    this.stopEngineSound(false);
    this.isEngineRunning = true;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const noiseBuf = this.getNoiseBuffer(ctx);
    const softClip = this.createSoftClipCurve(2.6);

    // Master gain do motor em marcha lenta
    this.engineMasterGain = ctx.createGain();
    this.engineMasterGain.gain.setValueAtTime(0.0001, now);
    this.engineMasterGain.connect(ctx.destination);

    // Master gain dedicado da ignição / arranque (permite mutar/parar no meio da partida)
    const starterMaster = ctx.createGain();
    starterMaster.gain.setValueAtTime(0.95, now);
    starterMaster.connect(ctx.destination);
    this.starterMasterGain = starterMaster;
    this.starterNodes = [];

    const trackNode = <T extends AudioNode>(node: T): T => {
      this.starterNodes.push(node);
      return node;
    };

    // ── FASE 1A: Clique Metálico do Solenoide / Engate do Bendix (0.00s – 0.045s) ──
    const clickNoise = trackNode(ctx.createBufferSource());
    clickNoise.buffer = noiseBuf;
    const clickBp = ctx.createBiquadFilter();
    clickBp.type = 'bandpass';
    clickBp.frequency.setValueAtTime(2150, now);
    clickBp.Q.setValueAtTime(3.0, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(0.24, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    clickNoise.connect(clickBp);
    clickBp.connect(clickGain);
    clickGain.connect(starterMaster);
    clickNoise.start(now);
    clickNoise.stop(now + 0.045);

    const clackOsc = trackNode(ctx.createOscillator());
    clackOsc.type = 'triangle';
    clackOsc.frequency.setValueAtTime(560, now);
    clackOsc.frequency.exponentialRampToValueAtTime(110, now + 0.028);
    const clackGain = ctx.createGain();
    clackGain.gain.setValueAtTime(0.18, now);
    clackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    clackOsc.connect(clackGain);
    clackGain.connect(starterMaster);
    clackOsc.start(now);
    clackOsc.stop(now + 0.042);

    // ── FASE 1B: Motor de Arranque (Cranking — 5 ciclos de compressão: "tche-tche-tche-tche-tche") ──
    // Tempos de cada pulso de compressão (o 1º vence a inércia, o último acelera quando o motor pega)
    const strokes: Array<[number, number, number]> = [
      [0.042, 0.212, 0.92],
      [0.212, 0.372, 1.00],
      [0.372, 0.526, 1.03],
      [0.526, 0.676, 1.06],
      [0.676, 0.818, 1.14],
    ];
    const crankStart = strokes[0][0];
    const tCrankStart = now + crankStart;
    const catchTime = strokes[strokes.length - 1][1]; // ~0.818s
    const starterEnd = catchTime + 0.11;

    // Camada 1: Engrenagem do Pinhão/Volante + Motor Elétrico DC do Arranque
    const gearOsc1 = trackNode(ctx.createOscillator());
    gearOsc1.type = 'sawtooth';
    const gearOsc2 = trackNode(ctx.createOscillator());
    gearOsc2.type = 'triangle';

    const gearOsc2Gain = ctx.createGain();
    gearOsc2Gain.gain.setValueAtTime(0.32, tCrankStart);

    const gearShaper = ctx.createWaveShaper();
    gearShaper.curve = softClip;
    gearShaper.oversample = '2x';

    const gearBp = ctx.createBiquadFilter();
    gearBp.type = 'bandpass';
    gearBp.frequency.setValueAtTime(540, tCrankStart);
    gearBp.Q.setValueAtTime(1.45, tCrankStart);

    const gearLp = ctx.createBiquadFilter();
    gearLp.type = 'lowpass';
    gearLp.frequency.setValueAtTime(2200, tCrankStart);

    const gearGain = ctx.createGain();
    gearGain.gain.setValueAtTime(0.0001, now);

    // Camada 2: Peso de compressão dos pistões / bloco virando (grave mecânico)
    const crankBodyOsc = trackNode(ctx.createOscillator());
    crankBodyOsc.type = 'sawtooth';
    const crankBodyFilter = ctx.createBiquadFilter();
    crankBodyFilter.type = 'lowpass';
    crankBodyFilter.frequency.setValueAtTime(210, tCrankStart);
    crankBodyFilter.Q.setValueAtTime(2.2, tCrankStart);
    const crankBodyGain = ctx.createGain();
    crankBodyGain.gain.setValueAtTime(0.0001, now);

    // Camada 3: Ruído mecânico filtrado ("tche-tche" das escovas, dentes da cremalheira e admissão)
    const mechNoise = trackNode(ctx.createBufferSource());
    mechNoise.buffer = noiseBuf;
    mechNoise.loop = true;

    const mechChugFilter = ctx.createBiquadFilter();
    mechChugFilter.type = 'bandpass';
    mechChugFilter.frequency.setValueAtTime(420, tCrankStart);
    mechChugFilter.Q.setValueAtTime(1.5, tCrankStart);
    const mechChugGain = ctx.createGain();
    mechChugGain.gain.setValueAtTime(0.0001, now);

    const mechBrushFilter = ctx.createBiquadFilter();
    mechBrushFilter.type = 'bandpass';
    mechBrushFilter.frequency.setValueAtTime(1450, tCrankStart);
    mechBrushFilter.Q.setValueAtTime(2.1, tCrankStart);
    const mechBrushGain = ctx.createGain();
    mechBrushGain.gain.setValueAtTime(0.0001, now);

    // Programa cada ciclo de compressão (queda de rotação no PMS + avanço pós-PMS)
    strokes.forEach(([sStart, sEnd, speedMul]) => {
      const t0 = now + sStart;
      const dur = sEnd - sStart;
      const tComp = t0 + dur * 0.36; // Pico de esforço de compressão (rotação cai)
      const tSurge = t0 + dur * 0.78; // Alívio pós-PMS (arranque embala)
      const tEnd = now + sEnd;

      // Engrenagem / motor DC (fundamental ~320–500Hz + harmônico do pinhão ~2.03x)
      gearOsc1.frequency.setValueAtTime(405 * speedMul, t0);
      gearOsc1.frequency.linearRampToValueAtTime(305 * speedMul, tComp);
      gearOsc1.frequency.linearRampToValueAtTime(475 * speedMul, tSurge);
      gearOsc1.frequency.linearRampToValueAtTime(395 * speedMul, tEnd);

      gearOsc2.frequency.setValueAtTime(825 * speedMul, t0);
      gearOsc2.frequency.linearRampToValueAtTime(620 * speedMul, tComp);
      gearOsc2.frequency.linearRampToValueAtTime(975 * speedMul, tSurge);
      gearOsc2.frequency.linearRampToValueAtTime(805 * speedMul, tEnd);

      gearGain.gain.setValueAtTime(0.045, t0);
      gearGain.gain.linearRampToValueAtTime(0.165, t0 + dur * 0.22);
      gearGain.gain.linearRampToValueAtTime(0.125, tComp);
      gearGain.gain.linearRampToValueAtTime(0.185, tSurge);
      gearGain.gain.linearRampToValueAtTime(0.042, tEnd);

      // Peso de compressão dos cilindros (grave pulsante)
      crankBodyOsc.frequency.setValueAtTime(54 * speedMul, t0);
      crankBodyOsc.frequency.linearRampToValueAtTime(34 * speedMul, tComp);
      crankBodyOsc.frequency.linearRampToValueAtTime(62 * speedMul, tSurge);
      crankBodyOsc.frequency.linearRampToValueAtTime(48 * speedMul, tEnd);

      crankBodyGain.gain.setValueAtTime(0.04, t0);
      crankBodyGain.gain.linearRampToValueAtTime(0.22, tComp);
      crankBodyGain.gain.linearRampToValueAtTime(0.07, tEnd);

      // Textura percussiva "tche" de admissão/cremalheira em cada golpe
      mechChugGain.gain.setValueAtTime(0.03, t0);
      mechChugGain.gain.linearRampToValueAtTime(0.24, t0 + dur * 0.25);
      mechChugGain.gain.linearRampToValueAtTime(0.05, tEnd);

      mechBrushGain.gain.setValueAtTime(0.015, t0);
      mechBrushGain.gain.linearRampToValueAtTime(0.085, tSurge);
      mechBrushGain.gain.linearRampToValueAtTime(0.02, tEnd);
    });

    // Desengate do bendix quando o volante ultrapassa a rotação do motor de arranque
    const tCatch = now + catchTime;
    const tStarterEnd = now + starterEnd;
    gearOsc1.frequency.linearRampToValueAtTime(690, tStarterEnd);
    gearOsc2.frequency.linearRampToValueAtTime(1380, tStarterEnd);
    gearGain.gain.exponentialRampToValueAtTime(0.0001, tStarterEnd);
    crankBodyGain.gain.exponentialRampToValueAtTime(0.0001, tCatch + 0.05);
    mechChugGain.gain.exponentialRampToValueAtTime(0.0001, tCatch + 0.06);
    mechBrushGain.gain.exponentialRampToValueAtTime(0.0001, tStarterEnd);

    // Conexões das camadas de arranque
    gearOsc1.connect(gearShaper);
    gearOsc2.connect(gearOsc2Gain);
    gearOsc2Gain.connect(gearShaper);
    gearShaper.connect(gearBp);
    gearBp.connect(gearLp);
    gearLp.connect(gearGain);
    gearGain.connect(starterMaster);

    crankBodyOsc.connect(crankBodyFilter);
    crankBodyFilter.connect(crankBodyGain);
    crankBodyGain.connect(starterMaster);

    mechNoise.connect(mechChugFilter);
    mechChugFilter.connect(mechChugGain);
    mechChugGain.connect(starterMaster);

    mechNoise.connect(mechBrushFilter);
    mechBrushFilter.connect(mechBrushGain);
    mechBrushGain.connect(starterMaster);

    gearOsc1.start(now + crankStart);
    gearOsc2.start(now + crankStart);
    crankBodyOsc.start(now + crankStart);
    mechNoise.start(now + crankStart);

    gearOsc1.stop(tStarterEnd + 0.02);
    gearOsc2.stop(tStarterEnd + 0.02);
    crankBodyOsc.stop(tCatch + 0.07);
    mechNoise.stop(tStarterEnd + 0.02);

    // ── FASE 1C: Sopro/Explosão de Combustão (Motor Pegando — 0.80s a 1.22s) ──
    const barkNoise = trackNode(ctx.createBufferSource());
    barkNoise.buffer = noiseBuf;
    const barkFilter = ctx.createBiquadFilter();
    barkFilter.type = 'lowpass';
    barkFilter.frequency.setValueAtTime(480, tCatch);
    barkFilter.frequency.exponentialRampToValueAtTime(150, tCatch + 0.40);
    barkFilter.Q.setValueAtTime(1.8, tCatch);

    const barkGain = ctx.createGain();
    barkGain.gain.setValueAtTime(0.0001, tCatch - 0.02);
    barkGain.gain.linearRampToValueAtTime(0.18, tCatch + 0.06);
    barkGain.gain.exponentialRampToValueAtTime(0.0001, tCatch + 0.42);

    barkNoise.connect(barkFilter);
    barkFilter.connect(barkGain);
    barkGain.connect(starterMaster);
    barkNoise.start(tCatch - 0.02);
    barkNoise.stop(tCatch + 0.45);

    // ── FASE 2: Ignição e Marcha Lenta Contínua (Idle Engine — timbre original preservado) ──
    const idleStart = tCatch - 0.015;

    // 1. Oscilador Principal de Escape (4 cilindros: pico de combustão ~88Hz -> estabiliza em ~30Hz)
    this.engineOsc1 = ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.setValueAtTime(76, idleStart);
    this.engineOsc1.frequency.linearRampToValueAtTime(92, idleStart + 0.08);
    this.engineOsc1.frequency.exponentialRampToValueAtTime(30, idleStart + 0.58);

    // 2. Sub-grave do bloco do motor
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.setValueAtTime(46, idleStart);
    this.engineOsc2.frequency.exponentialRampToValueAtTime(15, idleStart + 0.58);

    // 3. LFO para pulsar a exaustão (ciclo dos 4 tempos do motor a 14.5Hz)
    this.engineLFO = ctx.createOscillator();
    this.engineLFO.type = 'sine';
    this.engineLFO.frequency.setValueAtTime(14.5, idleStart);

    this.engineLFOGain = ctx.createGain();
    this.engineLFOGain.gain.setValueAtTime(0.12, idleStart);
    this.engineLFO.connect(this.engineLFOGain.gain);

    // 4. Filtro passa-baixa ressonante do escapamento (abre no ronco inicial e estabiliza em 140Hz)
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(320, idleStart);
    this.engineFilter.frequency.exponentialRampToValueAtTime(140, idleStart + 0.55);
    this.engineFilter.Q.setValueAtTime(2.6, idleStart);

    // 5. Zumbido sutil do alternador gerando carga (360Hz)
    this.engineAlternatorOsc = ctx.createOscillator();
    this.engineAlternatorOsc.type = 'sine';
    this.engineAlternatorOsc.frequency.setValueAtTime(360, idleStart);

    const altGain = ctx.createGain();
    altGain.gain.setValueAtTime(0.012, idleStart);
    this.engineAlternatorOsc.connect(altGain);
    altGain.connect(this.engineMasterGain);

    // Conexões de áudio
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineLFOGain);
    this.engineLFOGain.connect(this.engineMasterGain);

    // Entrada sincronizada na explosão inicial -> estabiliza no nível da marcha lenta (0.18)
    this.engineMasterGain.gain.cancelScheduledValues(now);
    this.engineMasterGain.gain.setValueAtTime(0.0001, now);
    this.engineMasterGain.gain.setValueAtTime(0.0001, idleStart);
    this.engineMasterGain.gain.linearRampToValueAtTime(0.24, idleStart + 0.08);
    this.engineMasterGain.gain.exponentialRampToValueAtTime(0.18, idleStart + 0.55);

    this.engineOsc1.start(idleStart);
    this.engineOsc2.start(idleStart);
    this.engineLFO.start(idleStart);
    this.engineAlternatorOsc.start(idleStart);
  }

  /**
   * Desliga o motor com desaceleração realista
   */
  stopEngineSound(setRunningFlag: boolean = true) {
    if (setRunningFlag) {
      this.isEngineRunning = false;
    }
    if (this.starterTimer) {
      clearTimeout(this.starterTimer);
      this.starterTimer = null;
    }
    if (!this.audioCtx) return;

    const t = this.audioCtx.currentTime;

    // Interrompe imediatamente qualquer som de partida em andamento
    if (this.starterMasterGain) {
      const sMaster = this.starterMasterGain;
      const sNodes = this.starterNodes;
      this.starterMasterGain = null;
      this.starterNodes = [];
      try {
        sMaster.gain.cancelScheduledValues(t);
        sMaster.gain.setValueAtTime(sMaster.gain.value, t);
        sMaster.gain.linearRampToValueAtTime(0.0001, t + 0.04);
      } catch {
        // ignore
      }
      setTimeout(() => {
        sNodes.forEach((node) => {
          try {
            if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
              (node as OscillatorNode).stop();
            }
            node.disconnect();
          } catch {
            // ignore
          }
        });
        try {
          sMaster.disconnect();
        } catch {
          // ignore
        }
      }, 60);
    }

    if (this.engineMasterGain) {
      if (this.engineOsc1) {
        this.engineOsc1.frequency.cancelScheduledValues(t);
        this.engineOsc1.frequency.setValueAtTime(this.engineOsc1.frequency.value, t);
        this.engineOsc1.frequency.linearRampToValueAtTime(8, t + 0.42);
      }
      if (this.engineOsc2) {
        this.engineOsc2.frequency.cancelScheduledValues(t);
        this.engineOsc2.frequency.setValueAtTime(this.engineOsc2.frequency.value, t);
        this.engineOsc2.frequency.linearRampToValueAtTime(4, t + 0.42);
      }
      this.engineMasterGain.gain.cancelScheduledValues(t);
      this.engineMasterGain.gain.setValueAtTime(this.engineMasterGain.gain.value, t);
      this.engineMasterGain.gain.linearRampToValueAtTime(0.0001, t + 0.45);

      const osc1 = this.engineOsc1;
      const osc2 = this.engineOsc2;
      const lfo = this.engineLFO;
      const alt = this.engineAlternatorOsc;
      const master = this.engineMasterGain;

      setTimeout(() => {
        try {
          osc1?.stop();
          osc2?.stop();
          lfo?.stop();
          alt?.stop();
          osc1?.disconnect();
          osc2?.disconnect();
          lfo?.disconnect();
          alt?.disconnect();
          master?.disconnect();
        } catch (e) {
          // ignore
        }
      }, 480);

      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineLFO = null;
      this.engineAlternatorOsc = null;
      this.engineMasterGain = null;
    }
  }

  /**
   * Toca o clique mecânico da trava de segurança (quando fecha 0% ou abre 100%)
   */
  playLockClick() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.audioCtx) return;

    const t = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.06);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start(t);
    osc.stop(t + 0.07);
  }

  /**
   * Toca o ruído de deslizamento das esferas de aço nos trilhos de gaveta
   */
  playSlideSound(speed: number = 1.0) {
    if (!this.enabled) return;
    this.initContext();
    if (!this.audioCtx) return;

    if (!this.slidingOsc) {
      this.slidingOsc = this.audioCtx.createOscillator();
      this.slidingGain = this.audioCtx.createGain();

      this.slidingOsc.type = 'sawtooth';
      this.slidingOsc.frequency.setValueAtTime(120, this.audioCtx.currentTime);

      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, this.audioCtx.currentTime);

      this.slidingGain.gain.setValueAtTime(0, this.audioCtx.currentTime);

      this.slidingOsc.connect(filter);
      filter.connect(this.slidingGain);
      this.slidingGain.connect(this.audioCtx.destination);
      this.slidingOsc.start();
    }

    const t = this.audioCtx.currentTime;
    const targetFreq = 110 + speed * 60;
    this.slidingOsc.frequency.linearRampToValueAtTime(targetFreq, t + 0.05);
    this.slidingGain!.gain.cancelScheduledValues(t);
    this.slidingGain!.gain.setValueAtTime(0.06, t);
    this.slidingGain!.gain.linearRampToValueAtTime(0, t + 0.15);
  }

  /**
   * Toca o som realista de fechamento da porta traseira da Doblò (baque na borracha + dupla trava)
   */
  playDoorCloseSound(delaySec: number = 0, isHeavy: boolean = true, volumeMultiplier: number = 1.0) {
    if (!this.enabled) return;
    this.initContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const t = ctx.currentTime + Math.max(0, delaySec);
    const vol = Math.max(0.1, Math.min(2.4, volumeMultiplier));

    // 1. Baque grave da lataria e vedação de borracha ("thud")
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(isHeavy ? 115 : 135, t);
    thudOsc.frequency.exponentialRampToValueAtTime(34, t + 0.11);

    thudGain.gain.setValueAtTime(0.001, t);
    thudGain.gain.linearRampToValueAtTime(Math.min(0.95, 0.38 * vol), t + 0.005);
    thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(t);
    thudOsc.stop(t + 0.15);

    // 2. Impacto seco na borracha / ar comprimido (ruído filtrado)
    const bufferSize = Math.floor(ctx.sampleRate * 0.1);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(isHeavy ? 380 : 460, t);
    noiseFilter.Q.setValueAtTime(1.2, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(Math.min(0.9, 0.26 * vol), t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(t);
    noiseSrc.stop(t + 0.1);

    // 3. Duplo estalo metálico da fechadura automotiva ("clack-clunk")
    const latchOffsets = [0.008, 0.038];
    latchOffsets.forEach((offset, idx) => {
      const lt = t + offset;
      const latchOsc = ctx.createOscillator();
      const latchGain = ctx.createGain();
      latchOsc.type = 'triangle';
      latchOsc.frequency.setValueAtTime(idx === 0 ? 950 : 1320, lt);
      latchOsc.frequency.exponentialRampToValueAtTime(idx === 0 ? 240 : 300, lt + 0.03);

      latchGain.gain.setValueAtTime(Math.min(0.85, (idx === 0 ? 0.15 : 0.2) * vol), lt);
      latchGain.gain.exponentialRampToValueAtTime(0.001, lt + 0.035);

      latchOsc.connect(latchGain);
      latchGain.connect(ctx.destination);
      latchOsc.start(lt);
      latchOsc.stop(lt + 0.04);
    });
  }

  /**
   * Inicia o som contínuo do Ar-Condicionado 12V Inverter (bip inicial + fluxo de ar + compressor suave)
   */
  startAirConditionerSound(intensity: number = 0.7) {
    this.initContext();
    const clampedIntensity = Math.max(0.35, Math.min(1, intensity));
    const wasRunning = this.isAcRunning;
    this.isAcRunning = true;
    this.acIntensity = clampedIntensity;

    if (!this.enabled || !this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // Se já está tocando, apenas ajusta suavemente o filtro e ganho conforme temperatura/velocidade
    if (wasRunning && this.acMasterGain && this.acAirFilter && this.acCompOsc1 && this.acCompOsc2) {
      this.acAirFilter.frequency.setTargetAtTime(340 + clampedIntensity * 320, now, 0.25);
      this.acCompOsc1.frequency.setTargetAtTime(52 + clampedIntensity * 16, now, 0.3);
      this.acCompOsc2.frequency.setTargetAtTime(104 + clampedIntensity * 32, now, 0.3);
      this.acMasterGain.gain.setTargetAtTime(0.11 + clampedIntensity * 0.08, now, 0.25);
      return;
    }

    this.stopAirConditionerSound(false);
    this.isAcRunning = true;

    // 1. Bip eletrônico característico de partida da evaporadora
    const beepOsc = ctx.createOscillator();
    const beepGain = ctx.createGain();
    beepOsc.type = 'sine';
    beepOsc.frequency.setValueAtTime(2350, now);
    beepGain.gain.setValueAtTime(0.001, now);
    beepGain.gain.linearRampToValueAtTime(0.055, now + 0.012);
    beepGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
    beepOsc.connect(beepGain);
    beepGain.connect(ctx.destination);
    beepOsc.start(now);
    beepOsc.stop(now + 0.15);

    // 2. Master gain com fade-in suave
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.11 + clampedIntensity * 0.08, now + 0.7);
    masterGain.connect(ctx.destination);
    this.acMasterGain = masterGain;

    // 3. Fluxo de ar da turbina/evaporadora (ruído filtrado em banda suave)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    noiseSrc.loop = true;

    const airBand = ctx.createBiquadFilter();
    airBand.type = 'bandpass';
    airBand.frequency.setValueAtTime(340 + clampedIntensity * 320, now);
    airBand.Q.setValueAtTime(0.75, now);

    const airLowpass = ctx.createBiquadFilter();
    airLowpass.type = 'lowpass';
    airLowpass.frequency.setValueAtTime(1400, now);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.75, now);

    noiseSrc.connect(airBand);
    airBand.connect(airLowpass);
    airLowpass.connect(airGain);
    airGain.connect(masterGain);
    noiseSrc.start(now);

    this.acNoiseLoop = noiseSrc;
    this.acAirFilter = airBand;

    // 4. Zumbido grave suave do compressor Inverter 12V
    const comp1 = ctx.createOscillator();
    comp1.type = 'sine';
    comp1.frequency.setValueAtTime(52 + clampedIntensity * 16, now);

    const comp2 = ctx.createOscillator();
    comp2.type = 'triangle';
    comp2.frequency.setValueAtTime(104 + clampedIntensity * 32, now);

    const compFilter = ctx.createBiquadFilter();
    compFilter.type = 'lowpass';
    compFilter.frequency.setValueAtTime(180, now);

    const compGain = ctx.createGain();
    compGain.gain.setValueAtTime(0.16, now);

    comp1.connect(compFilter);
    comp2.connect(compFilter);
    compFilter.connect(compGain);
    compGain.connect(masterGain);

    comp1.start(now);
    comp2.start(now);

    this.acCompOsc1 = comp1;
    this.acCompOsc2 = comp2;
    this.acNodes.push(noiseSrc, airBand, airLowpass, airGain, comp1, comp2, compFilter, compGain);
  }

  /**
   * Desliga o som do Ar-Condicionado 12V com spin-down suave
   */
  stopAirConditionerSound(markStopped: boolean = true) {
    if (markStopped) {
      this.isAcRunning = false;
    }

    const noiseSrc = this.acNoiseLoop;
    const comp1 = this.acCompOsc1;
    const comp2 = this.acCompOsc2;
    const masterGain = this.acMasterGain;
    const nodesToDisconnect = [...this.acNodes];

    this.acNoiseLoop = null;
    this.acAirFilter = null;
    this.acCompOsc1 = null;
    this.acCompOsc2 = null;
    this.acMasterGain = null;
    this.acNodes = [];

    if (!this.audioCtx) return;
    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    if (masterGain) {
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      } catch {}
    }

    setTimeout(() => {
      try { noiseSrc?.stop(); } catch {}
      try { comp1?.stop(); } catch {}
      try { comp2?.stop(); } catch {}
      nodesToDisconnect.forEach((n) => {
        try { n.disconnect(); } catch {}
      });
      try { masterGain?.disconnect(); } catch {}
    }, 380);
  }
}

