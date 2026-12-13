// Áudio PROVISÓRIO, sintetizado na hora com Web Audio (sem arquivos, sem internet).
// Ambiente da cidade por setor, carros passando ao longe, garoa, passos e sons curtos de ação.
// Pensado para ser trocado por gravações reais depois: a interface (setScene, step, sfx) continua a mesma.

// Ambiente por setor: corte do filtro (Hz), volume do chiado da cidade, ronco grave, carros passando.
const SCENES = {
  praca:        { lp: 900,  noise: 0.10, hum: 0,    cars: 0.6 },
  ruaComercial: { lp: 1300, noise: 0.14, hum: 0,    cars: 1 },
  escadaria:    { lp: 750,  noise: 0.08, hum: 0,    cars: 0.3 },
  viaduto:      { lp: 320,  noise: 0.16, hum: 0.09, cars: 0.8 },
  beco:         { lp: 480,  noise: 0.05, hum: 0,    cars: 0.2 },
  descanso:     { lp: 600,  noise: 0.06, hum: 0,    cars: 0.2 },
  meierRua:     { lp: 1200, noise: 0.13, hum: 0,    cars: 1 },
  largo:        { lp: 850,  noise: 0.08, hum: 0,    cars: 0.35 },
  feirinha:     { lp: 1000, noise: 0.10, hum: 0,    cars: 0.2 },
  ladeira:      { lp: 700,  noise: 0.06, hum: 0,    cars: 0.25 },
  mirante:      { lp: 550,  noise: 0.09, hum: 0,    cars: 0.5 },
  escadinha:    { lp: 500,  noise: 0.05, hum: 0,    cars: 0.15 },
  menu:         { lp: 700,  noise: 0.07, hum: 0,    cars: 0.4 },
};

export function createAudio(settings) {
  let ctx = null, master, ambLP, ambGain, hum, humGain, rainGain, rainHP, noiseBuf;
  let scene = 'menu', night = false, rain = false, carTimer = 4, stepTimer = 0;

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.5 + w * 0.15; } // chiado "marrom" + um pouco de branco
    return b;
  }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }

  /** Só pode começar depois de um toque (regra dos navegadores). */
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = settings.volume; master.connect(ctx.destination);
    noiseBuf = noiseBuffer(3);
    // Cidade ao fundo
    ambLP = ctx.createBiquadFilter(); ambLP.type = 'lowpass';
    ambGain = ctx.createGain(); ambGain.gain.value = 0;
    loop(noiseBuf).connect(ambLP); ambLP.connect(ambGain); ambGain.connect(master);
    // Ronco grave do viaduto
    hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 46;
    const humLP = ctx.createBiquadFilter(); humLP.type = 'lowpass'; humLP.frequency.value = 120;
    humGain = ctx.createGain(); humGain.gain.value = 0;
    hum.connect(humLP); humLP.connect(humGain); humGain.connect(master); hum.start();
    // Garoa
    rainHP = ctx.createBiquadFilter(); rainHP.type = 'highpass'; rainHP.frequency.value = 2500;
    rainGain = ctx.createGain(); rainGain.gain.value = 0;
    loop(noiseBuf).connect(rainHP); rainHP.connect(rainGain); rainGain.connect(master);
    apply(0.1);
  }

  function apply(t = 1.5) {
    if (!ctx) return;
    const s = SCENES[scene] || SCENES.praca, now = ctx.currentTime, k = night ? 0.55 : 1;
    ambLP.frequency.setTargetAtTime(s.lp, now, t / 3);
    ambGain.gain.setTargetAtTime(s.noise * k, now, t / 3);
    humGain.gain.setTargetAtTime(s.hum * k, now, t / 3);
    rainGain.gain.setTargetAtTime((+rain || 0) * (scene === 'viaduto' ? 0.05 : 0.11), now, t / 3);   // rain: 0..2 (garoa 1, chuva forte 2)
    rainHP.frequency.setTargetAtTime(rain > 1 ? 1100 : 2500, now, t / 3);   // 11.2c: chuva mais grave e encorpada que o chiado fino da garoa
  }

  // Envelope curto: tom (sine/triangle) ou ruído filtrado.
  function tone(freq, dur, vol, type = 'sine', when = 0, slideTo = 0) {
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(dur, vol, filter, freq, q = 1, when = 0, sweepTo = 0) {
    const t = ctx.currentTime + when, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; f.type = filter; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 2); src.stop(t + dur + 0.05);
  }

  const SFX = {
    pickup: () => { tone(660, 0.09, 0.12, 'triangle'); tone(990, 0.12, 0.1, 'triangle', 0.07); },
    drink: () => { for (let i = 0; i < 3; i++) tone(320 + i * 60, 0.08, 0.08, 'sine', i * 0.09, 520 + i * 60); },
    use: () => tone(520, 0.12, 0.1, 'triangle'),
    ok: () => tone(740, 0.1, 0.08, 'triangle'),
    no: () => tone(240, 0.16, 0.1, 'triangle', 0, 200),
    talk: () => tone(440, 0.08, 0.06, 'sine'),
    notice: () => { tone(587, 0.14, 0.07); tone(784, 0.2, 0.06, 'sine', 0.12); },
    alert: () => { tone(440, 0.18, 0.09, 'triangle'); tone(330, 0.24, 0.09, 'triangle', 0.16); },
    objective: () => { tone(523, 0.2, 0.08); tone(659, 0.2, 0.07, 'sine', 0.12); tone(784, 0.35, 0.07, 'sine', 0.24); },
    click: () => tone(880, 0.05, 0.05, 'triangle'),
  };

  return {
    unlock,
    get running() { return !!ctx && ctx.state === 'running'; },
    setVolume(v) { settings.volume = v; if (ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
    /** sector: id do setor (ou 'menu'); isNight e isRain (nível 0..2, ou booleano) mudam o ambiente. */
    setScene(sector, isNight, isRain) {
      const n = sector || 'praca';
      if (n === scene && isNight === night && isRain === rain) return;
      scene = n; night = isNight; rain = isRain; apply();
    },
    /** Chamado a cada quadro: carros passando ao longe e passos. */
    update(dt, { moving = false, running = false, onGround = true } = {}) {
      if (!ctx || ctx.state !== 'running') return;
      carTimer -= dt;
      if (carTimer <= 0) {
        const s = SCENES[scene] || SCENES.praca;
        carTimer = 5 + Math.random() * 10;
        if (Math.random() < s.cars) burst(3.2, 0.05 * (night ? 0.5 : 1), 'bandpass', 220, 0.8, 0, 900);
      }
      if (moving && onGround) {
        stepTimer -= dt;
        if (stepTimer <= 0) { stepTimer = running ? 0.31 : 0.5; burst(0.07, running ? 0.09 : 0.06, 'bandpass', 1400 + Math.random() * 600, 1.2); }
      } else stepTimer = 0.12;
    },
    sfx(name) { if (ctx && ctx.state === 'running') SFX[name]?.(); },
    suspend() { ctx?.suspend(); },
    resume() { ctx?.resume(); },
  };
}
