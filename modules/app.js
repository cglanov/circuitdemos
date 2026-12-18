(function () {
  const {
    CircuitEngine,
    BatteriesModule,
    LEDsModule,
    PiezoModule,
    SwitchModule,
    MotorModule,
  } = window.CircuitDemos;

  const canvas = document.getElementById('circuitCanvas');
  const popupCanvas = document.getElementById('popupCanvas');
  const nav = document.getElementById('moduleNav');

  const engine = new CircuitEngine(canvas, popupCanvas);

  const modules = [
    BatteriesModule,
    LEDsModule,
    PiezoModule,
    SwitchModule,
    MotorModule,
  ];

  modules.forEach((mod) => {
    engine.registerModule(mod);
    const btn = document.createElement('button');
    btn.className = 'chunky-btn module-tab';
    btn.textContent = mod.label;
    btn.dataset.moduleId = mod.id;
    btn.addEventListener('click', () => {
      selectModule(mod.id);
      engine.sound.playClick(500, 0.05);
    });
    nav.appendChild(btn);
  });

  function selectModule(id) {
    engine.setModule(id);
    nav.querySelectorAll('.module-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.moduleId === id);
    });
  }

  // Top action controls
  document.getElementById('clearWiresBtn').addEventListener('click', () => {
    engine.clearWires();
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    engine.resetModule();
  });

  const soundBtn = document.getElementById('soundToggleBtn');
  soundBtn.addEventListener('click', () => {
    const muted = engine.sound.toggleMute();
    soundBtn.textContent = muted ? '🔇' : '🔊';
  });

  // Popup modal close handlers
  document.getElementById('closePopupBtn').addEventListener('click', () => {
    engine.closePopup();
  });

  document.getElementById('popupModal').addEventListener('click', (e) => {
    if (e.target.id === 'popupModal') engine.closePopup();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && engine.popupOpen) engine.closePopup();
  });

  // Start on BATTERIES
  selectModule('batteries');
})();
