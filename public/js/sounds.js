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

  // Modem dial-up sound - authentic WAV recording from AOL 4.0
  const modemSound = new Audio('/sounds/aol/dial-up-modem.wav');
  modemSound.volume = 0.5;

  function modemConnect(callback) {
    const duration = 4000; // Play 4 seconds of the recording
    modemSound.currentTime = 0;
    modemSound.play().catch(() => {});

    if (callback) {
      setTimeout(function() {
        modemSound.pause();
        modemSound.currentTime = 0;
        callback();
      }, duration);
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
