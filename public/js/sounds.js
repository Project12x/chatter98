// ==========================================================================
// AOL Sound Effects - Authentic WAV files from AOL 4.0
// ==========================================================================

const AOLSounds = (function() {
  // Pre-load audio elements for instant playback
  const sounds = {
    welcome: new Audio('/sounds/aol/Welcome.wav'),
    goodbye: new Audio('/sounds/aol/Goodbye.wav'),
    doorOpen: new Audio('/sounds/aol/dooropen.wav'),
    doorClose: new Audio('/sounds/aol/doorslam.wav'),
    imReceived: new Audio('/sounds/aol/imrcv.wav'),
    imSend: new Audio('/sounds/aol/imsend.wav'),
    youveGotMail: new Audio('/sounds/aol/youGotmail.wav')
  };

  // Set volume for all sounds
  Object.values(sounds).forEach(s => { s.volume = 0.5; });

  function play(name) {
    const snd = sounds[name];
    if (!snd) return;
    // Reset to start if already playing
    snd.currentTime = 0;
    snd.play().catch(() => {
      // Browser may block autoplay before user interaction
    });
  }

  // Modem dial-up sound (synthesized) - for sign-on screen
  // Keep synthesized version since dial-up.wav is 5MB
  function modemConnect(callback) {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const duration = 2.5;

    // Dialing tones
    const dtmfFreqs = [
      [697, 1209], [697, 1336], [770, 1209], [770, 1336],
      [852, 1209], [852, 1336], [941, 1209]
    ];

    let time = audioCtx.currentTime;
    for (let i = 0; i < 7; i++) {
      const [f1, f2] = dtmfFreqs[i % dtmfFreqs.length];
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);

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
    const noise = audioCtx.createOscillator();
    const noiseGain = audioCtx.createGain();
    noise.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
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
    const connect = audioCtx.createOscillator();
    const connectGain = audioCtx.createGain();
    connect.connect(connectGain);
    connectGain.connect(audioCtx.destination);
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
    welcome() { play('welcome'); },
    goodbye() { play('goodbye'); },
    doorOpen() { play('doorOpen'); },
    doorClose() { play('doorClose'); },
    imReceived() { play('imReceived'); },
    imSend() { play('imSend'); },
    youveGotMail() { play('youveGotMail'); },
    modemConnect
  };
})();
