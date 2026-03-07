// ==========================================================================
// AOL Sound Effects - Synthesized via Web Audio API
// ==========================================================================

const AOLSounds = (function() {
  let audioCtx = null;

  function getCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  // Door open sound (user joins) - quick ascending tone
  function doorOpen() {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.2);
  }

  // Door close sound (user leaves) - quick descending tone
  function doorClose() {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.25);
  }

  // IM received chime - two quick tones
  function imReceived() {
    const ctx = getCtx();

    function playTone(freq, startTime, duration) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    }

    playTone(880, ctx.currentTime, 0.1);
    playTone(1100, ctx.currentTime + 0.12, 0.15);
  }

  // "You've Got Mail" style notification - three ascending tones
  function youveGotMail() {
    const ctx = getCtx();

    function playTone(freq, startTime, duration) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    }

    playTone(523, ctx.currentTime, 0.2);
    playTone(659, ctx.currentTime + 0.22, 0.2);
    playTone(784, ctx.currentTime + 0.44, 0.3);
  }

  // Modem dial-up sound (simplified) - for sign-on screen
  function modemConnect(callback) {
    const ctx = getCtx();
    const duration = 2.5;

    // Dialing tones
    const dtmfFreqs = [
      [697, 1209], [697, 1336], [770, 1209], [770, 1336],
      [852, 1209], [852, 1336], [941, 1209]
    ];

    let time = ctx.currentTime;
    for (let i = 0; i < 7; i++) {
      const [f1, f2] = dtmfFreqs[i % dtmfFreqs.length];
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.frequency.setValueAtTime(f1, time);
      osc2.frequency.setValueAtTime(f2, time);
      gain.gain.setValueAtTime(0.1, time);
      gain.gain.setValueAtTime(0, time + 0.08);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + 0.08);
      osc2.stop(time + 0.08);

      time += 0.1;
    }

    // Carrier tone / handshake noise
    time += 0.2;
    const noise = ctx.createOscillator();
    const noiseGain = ctx.createGain();
    noise.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.type = 'sawtooth';
    noise.frequency.setValueAtTime(2400, time);
    noise.frequency.linearRampToValueAtTime(1200, time + 0.5);
    noise.frequency.linearRampToValueAtTime(2400, time + 1.0);
    noiseGain.gain.setValueAtTime(0.08, time);
    noiseGain.gain.linearRampToValueAtTime(0.04, time + 1.0);
    noiseGain.gain.linearRampToValueAtTime(0, time + 1.2);
    noise.start(time);
    noise.stop(time + 1.2);

    // Final connect tone
    const connect = ctx.createOscillator();
    const connectGain = ctx.createGain();
    connect.connect(connectGain);
    connectGain.connect(ctx.destination);
    connect.type = 'sine';
    connect.frequency.setValueAtTime(1000, time + 1.3);
    connectGain.gain.setValueAtTime(0.15, time + 1.3);
    connectGain.gain.exponentialRampToValueAtTime(0.01, time + 1.8);
    connect.start(time + 1.3);
    connect.stop(time + 1.8);

    if (callback) {
      setTimeout(callback, duration * 1000);
    }
  }

  return {
    doorOpen,
    doorClose,
    imReceived,
    youveGotMail,
    modemConnect
  };
})();
