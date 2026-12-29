(() => {
  const button = document.getElementById('sound-toggle');
  const label = button.querySelector('.sound-label');
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let master = null;
  let oscillators = [];
  let lfo = null;
  let lfoDepth = null;
  let enabled = false;

  if (!AudioContext) {
    button.disabled = true;
    button.setAttribute('aria-label', 'Ambient sound is not supported in this browser');
    label.textContent = 'SOUND N/A';
    return;
  }

  function setEnabled(nextEnabled) {
    enabled = nextEnabled;
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Turn ambient game sound off' : 'Turn ambient game sound on');
    label.textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
    button.classList.toggle('is-on', enabled);
  }

  function createAmbience() {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.012;
    master.connect(context.destination);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.55;
    filter.connect(master);

    oscillators = [55, 82.41, 110.2].map((frequency, index) => {
      const oscillator = context.createOscillator();
      const layer = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index === 1 ? -5 : index === 2 ? 4 : 0;
      layer.gain.value = index === 0 ? 0.42 : 0.18;
      oscillator.connect(layer);
      layer.connect(filter);
      oscillator.start();
      return oscillator;
    });

    lfo = context.createOscillator();
    lfo.frequency.value = 0.08;
    lfoDepth = context.createGain();
    lfoDepth.gain.value = 0.003;
    lfo.connect(lfoDepth);
    lfoDepth.connect(master.gain);
    lfo.start();
  }

  button.addEventListener('click', async () => {
    try {
      if (!context) createAmbience();
      if (enabled) {
        await context.suspend();
        setEnabled(false);
        return;
      }
      await context.resume();
      setEnabled(true);
    } catch {
      setEnabled(false);
      button.setAttribute('aria-label', 'Could not start ambient sound; tap to try again');
    }
  });

  window.addEventListener('pagehide', () => {
    if (context) {
      oscillators.forEach((oscillator) => oscillator.stop());
      if (lfo) lfo.stop();
      context.close();
      context = null;
      master = null;
      oscillators = [];
      lfo = null;
      lfoDepth = null;
      setEnabled(false);
    }
  });

  setEnabled(false);
})();
