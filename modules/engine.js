(function () {
  window.CircuitDemos = window.CircuitDemos || {};

  const LOGICAL_W = 960;
  const LOGICAL_H = 552;
  const POPUP_W = 680;
  const POPUP_H = 382;
  const WIRE_COLORS = ['#fb923c', '#8b5cf6', '#10b981', '#ec4899', '#f59e0b'];

  /* ---------- Sound Manager (Web Audio API) ---------- */
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.piezoOsc = null;
      this.piezoGain = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    playClick(freq = 520, duration = 0.05) {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + duration);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    setPiezoActive(active) {
      if (!active || this.muted) {
        if (this.piezoGain && this.ctx) {
          this.piezoGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
        }
        return;
      }
      this.ensureContext();
      if (!this.ctx) return;
      if (!this.piezoOsc) {
        this.piezoOsc = this.ctx.createOscillator();
        this.piezoGain = this.ctx.createGain();
        this.piezoOsc.type = 'square';
        this.piezoOsc.frequency.setValueAtTime(1180, this.ctx.currentTime);
        this.piezoGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        this.piezoOsc.connect(this.piezoGain);
        this.piezoGain.connect(this.ctx.destination);
        this.piezoOsc.start();
      }
      this.piezoGain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.03);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) this.setPiezoActive(false);
      return this.muted;
    }
  }

  /* ---------- Geometry & Wire Helpers ---------- */
  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function getWireControlPoint(p1, p2) {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const d = dist(p1.x, p1.y, p2.x, p2.y);
    const sag = Math.min(130, Math.max(38, d * 0.28));
    // Curve slightly toward the outer edge away from canvas center
    const dirY = my < LOGICAL_H * 0.5 ? -1 : 1;
    return { x: mx, y: my + dirY * sag };
  }

  function quadPoint(p0, cp, p1, t) {
    const u = 1 - t;
    return {
      x: u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x,
      y: u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y,
    };
  }

  function findWire(wires, a, b) {
    for (const w of wires) {
      if (w.from === a && w.to === b) return { wire: w, direction: 1 };
      if (w.from === b && w.to === a) return { wire: w, direction: -1 };
    }
    return null;
  }

  /* ---------- Shared Chunky Drawing Primitives ---------- */
  const Draw = {
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },

    drawTerminal(ctx, term, isHover, isSelected) {
      ctx.save();
      if (isHover || isSelected) {
        ctx.beginPath();
        ctx.arc(term.x, term.y, 23, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 209, 102, 0.45)';
        ctx.fill();
      }

      // Outer chunky ring
      ctx.beginPath();
      ctx.arc(term.x, term.y, 15, 0, Math.PI * 2);
      ctx.fillStyle = term.color || '#cbd5e1';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Inner metallic hole
      ctx.beginPath();
      ctx.arc(term.x, term.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      if (term.label) {
        ctx.font = '800 16px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1e2430';
        const lx = term.x + (term.labelOffsetX || 0);
        const ly = term.y + (term.labelOffsetY !== undefined ? term.labelOffsetY : -28);
        ctx.fillText(term.label, lx, ly);
      }
      ctx.restore();
    },

    drawSolidBattery(ctx, x, y, w, h, options = {}) {
      ctx.save();
      // Drop shadow
      this.roundRect(ctx, x + 5, y + 6, w, h, 18);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      // Positive nub on right
      this.roundRect(ctx, x + w - 4, y + h * 0.3, 18, h * 0.4, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Main body
      this.roundRect(ctx, x, y, w, h, 18);
      ctx.fillStyle = '#2b303a';
      ctx.fill();
      ctx.clip();

      // Yellow top/right stripe
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x + w * 0.56, y, w * 0.44, h);

      // Shine highlight
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 12, y + 10, w - 24, 14);
      ctx.restore();

      // Outer border stroke
      ctx.save();
      this.roundRect(ctx, x, y, w, h, 18);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Symbols
      ctx.font = '700 32px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('−', x + 36, y + h / 2);

      ctx.fillStyle = '#1e2430';
      ctx.fillText('+', x + w - 36, y + h / 2);

      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('1.5V', x + w * 0.36, y + h / 2);

      if (options.tapHint) {
        this.drawInspectPill(ctx, x + w / 2, y + h + 26, options.tapHint);
      }
      ctx.restore();
    },

    drawLED(ctx, cx, cy, lit, time, options = {}) {
      ctx.save();
      // Glow halo when lit
      if (lit) {
        const pulse = 1 + Math.sin(time * 9) * 0.04;
        const grad = ctx.createRadialGradient(cx, cy - 18, 8, cx, cy - 18, 95 * pulse);
        grad.addColorStop(0, 'rgba(255, 89, 94, 0.85)');
        grad.addColorStop(0.5, 'rgba(255, 145, 77, 0.35)');
        grad.addColorStop(1, 'rgba(255, 89, 94, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy - 18, 95 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Light rays
        ctx.strokeStyle = '#ff595e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI * 0.92 + (i * Math.PI * 0.84) / 6;
          const r1 = 54;
          const r2 = 68 + Math.sin(time * 10 + i) * 4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * r1, cy - 18 + Math.sin(ang) * r1);
          ctx.lineTo(cx + Math.cos(ang) * r2, cy - 18 + Math.sin(ang) * r2);
          ctx.stroke();
        }
      }

      // Metal legs
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 28);
      ctx.lineTo(cx - 22, cy + 68);
      ctx.moveTo(cx + 22, cy + 28);
      ctx.lineTo(cx + 22, cy + 74);
      ctx.stroke();

      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 25.5, cy + 26, 7, 42);
      ctx.strokeRect(cx + 18.5, cy + 26, 7, 48);

      // Dome body
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 38, Math.PI, 0, false);
      ctx.lineTo(cx + 38, cy + 24);
      ctx.lineTo(cx - 38, cy + 24);
      ctx.closePath();
      ctx.fillStyle = lit ? '#ff4d6d' : '#fca5a5';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Internal anvil & post silhouette
      ctx.fillStyle = lit ? '#fff3b0' : 'rgba(30, 36, 48, 0.28)';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 22);
      ctx.lineTo(cx - 16, cy - 8);
      ctx.lineTo(cx - 2, cy - 14);
      ctx.lineTo(cx - 2, cy + 4);
      ctx.lineTo(cx - 10, cy + 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(cx + 8, cy - 12, 8, 34);

      // Base rim
      this.roundRect(ctx, cx - 44, cy + 20, 88, 14, 6);
      ctx.fillStyle = lit ? '#e11d48' : '#f87171';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Gloss reflection
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 26, 16, Math.PI * 1.1, Math.PI * 1.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      if (options.showBadge !== false) {
        this.drawInspectPill(ctx, cx, cy - 80, '🔍 Tap LED');
      }
      ctx.restore();
    },

    drawInspectPill(ctx, cx, cy, text) {
      ctx.save();
      ctx.font = '700 13px Fredoka, sans-serif';
      const w = ctx.measureText(text).width + 22;
      const h = 26;
      this.roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 13);
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();
      ctx.fillStyle = '#1e2430';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy + 1);
      ctx.restore();
    },

    drawElectron(ctx, x, y, r = 6) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r + 3.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0c4a6e';
      ctx.stroke();

      // Minus sign inside
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.45, y);
      ctx.lineTo(x + r * 0.45, y);
      ctx.stroke();
      ctx.restore();
    },
  };

  /* ---------- Main Engine ---------- */
  class CircuitEngine {
    constructor(canvas, popupCanvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.popupCanvas = popupCanvas;
      this.popupCtx = popupCanvas.getContext('2d');
      this.sound = new SoundFX();

      this.modules = [];
      this.activeModule = null;
      this.wires = [];
      this.wireColorIdx = 0;
      this.electronPhase = 0;

      // Pointer & drag state
      this.pointer = { x: 0, y: 0, down: false };
      this.draggingFrom = null;
      this.hoverTerminal = null;
      this.hoverWireId = null;
      this.pointerDownPos = null;
      this.pointerMoved = false;

      // Popup state
      this.popupOpen = false;
      this.activePopup = null;

      this.lastTime = performance.now();
      this.statusDot = document.getElementById('statusDot');
      this.statusText = document.getElementById('statusText');

      this.bindEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      requestAnimationFrame((t) => this.loop(t));
    }

    registerModule(mod) {
      this.modules.push(mod);
    }

    setModule(id) {
      if (this.activeModule && this.activeModule.onExit) {
        this.activeModule.onExit(this);
      }
      this.closePopup();
      this.sound.setPiezoActive(false);
      this.wires = [];
      this.draggingFrom = null;
      this.activeModule = this.modules.find((m) => m.id === id) || this.modules[0];
      if (this.activeModule.reset) this.activeModule.reset(this);
      this.updateStatus();
    }

    clearWires() {
      this.wires = [];
      this.sound.playClick(340, 0.06);
      this.updateStatus();
    }

    resetModule() {
      this.wires = [];
      this.closePopup();
      if (this.activeModule && this.activeModule.reset) {
        this.activeModule.reset(this);
      }
      this.sound.playClick(460, 0.06);
      this.updateStatus();
    }

    openPopup(config) {
      this.activePopup = config;
      this.popupOpen = true;
      document.getElementById('popupBadge').textContent = config.badge || 'INSIDE VIEW';
      document.getElementById('popupTitle').textContent = config.title;
      document.getElementById('popupDescription').textContent = config.description;

      const controlsEl = document.getElementById('popupControls');
      controlsEl.innerHTML = '';
      if (config.controls) {
        config.controls.forEach((ctrl) => {
          const btn = document.createElement('button');
          btn.className = 'chunky-btn secondary-btn';
          btn.textContent = ctrl.label;
          btn.addEventListener('click', () => {
            ctrl.onClick();
            this.sound.playClick(580, 0.05);
          });
          controlsEl.appendChild(btn);
        });
      }

      document.getElementById('popupModal').classList.remove('hidden');
      this.resizePopup();
      this.sound.playClick(640, 0.06);
    }

    closePopup() {
      this.popupOpen = false;
      this.activePopup = null;
      document.getElementById('popupModal').classList.add('hidden');
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
      if (this.popupOpen) this.resizePopup();
    }

    resizePopup() {
      const rect = this.popupCanvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.popupCanvas.width = Math.max(1, Math.round(rect.width * dpr));
      this.popupCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    }

    toLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
        y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
      };
    }

    getTerminals() {
      return this.activeModule ? this.activeModule.getTerminals() : [];
    }

    findTerminalAt(x, y, radius = 28) {
      const terms = this.getTerminals();
      let best = null;
      let bestDist = radius;
      for (const t of terms) {
        const d = dist(x, y, t.x, t.y);
        if (d < bestDist) {
          best = t;
          bestDist = d;
        }
      }
      return best;
    }

    findWireAt(x, y) {
      const terms = this.getTerminals();
      const byId = Object.fromEntries(terms.map((t) => [t.id, t]));
      for (const w of this.wires) {
        const p1 = byId[w.from];
        const p2 = byId[w.to];
        if (!p1 || !p2) continue;
        const cp = getWireControlPoint(p1, p2);
        for (let i = 1; i <= 15; i++) {
          const pt = quadPoint(p1, cp, p2, i / 16);
          if (dist(x, y, pt.x, pt.y) < 16) return w;
        }
      }
      return null;
    }

    addWire(fromId, toId) {
      if (fromId === toId) return;
      const exists = this.wires.some(
        (w) => (w.from === fromId && w.to === toId) || (w.from === toId && w.to === fromId)
      );
      if (exists) return;
      const color = WIRE_COLORS[this.wireColorIdx % WIRE_COLORS.length];
      this.wireColorIdx++;
      this.wires.push({ id: `${fromId}_${toId}_${Date.now()}`, from: fromId, to: toId, color });
      this.sound.playClick(540, 0.05);
      this.updateStatus();
    }

    removeWire(wireId) {
      this.wires = this.wires.filter((w) => w.id !== wireId);
      this.sound.playClick(300, 0.05);
      this.updateStatus();
    }

    bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        this.canvas.setPointerCapture(e.pointerId);
        const pos = this.toLogical(e.clientX, e.clientY);
        this.pointer = { ...pos, down: true };
        this.pointerDownPos = pos;
        this.pointerMoved = false;

        const term = this.findTerminalAt(pos.x, pos.y);
        if (term) {
          this.draggingFrom = term;
          this.sound.playClick(420, 0.04);
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const pos = this.toLogical(e.clientX, e.clientY);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        if (this.pointerDownPos && dist(pos.x, pos.y, this.pointerDownPos.x, this.pointerDownPos.y) > 8) {
          this.pointerMoved = true;
        }
        this.hoverTerminal = this.findTerminalAt(pos.x, pos.y);
        const hw = !this.draggingFrom && !this.hoverTerminal ? this.findWireAt(pos.x, pos.y) : null;
        this.hoverWireId = hw ? hw.id : null;
        this.canvas.style.cursor = this.hoverTerminal || this.draggingFrom ? 'crosshair' : hw ? 'pointer' : 'default';
      });

      const handleUp = (e) => {
        const pos = this.toLogical(e.clientX, e.clientY);
        if (this.draggingFrom) {
          const target = this.findTerminalAt(pos.x, pos.y, 32);
          if (target && target.id !== this.draggingFrom.id) {
            this.addWire(this.draggingFrom.id, target.id);
          }
          this.draggingFrom = null;
        } else if (!this.pointerMoved) {
          // Check module tap targets first, then wire snip
          const handled =
            this.activeModule && this.activeModule.onTap
              ? this.activeModule.onTap(pos.x, pos.y, this)
              : false;
          if (!handled) {
            const w = this.findWireAt(pos.x, pos.y);
            if (w) this.removeWire(w.id);
          }
        }
        this.pointer.down = false;
        this.pointerDownPos = null;
        this.updateStatus();
      };

      this.canvas.addEventListener('pointerup', handleUp);
      this.canvas.addEventListener('pointercancel', () => {
        this.draggingFrom = null;
        this.pointer.down = false;
      });
    }

    evaluate() {
      if (!this.activeModule) return { flowing: false, wirePaths: [], statusText: '' };
      return this.activeModule.evaluate(this.wires);
    }

    updateStatus() {
      const state = this.evaluate();
      this.statusText.textContent = state.statusText || 'Drag between terminals to connect a circuit.';
      this.statusDot.classList.remove('active', 'warn');
      if (state.flowing) {
        this.statusDot.classList.add('active');
      } else if (state.warn) {
        this.statusDot.classList.add('warn');
      }
    }

    renderWires(ctx, state) {
      const terms = this.getTerminals();
      const byId = Object.fromEntries(terms.map((t) => [t.id, t]));
      const activeMap = new Map();
      (state.wirePaths || []).forEach((wp) => activeMap.set(wp.wire.id, wp.direction));

      for (const w of this.wires) {
        const p1 = byId[w.from];
        const p2 = byId[w.to];
        if (!p1 || !p2) continue;
        const cp = getWireControlPoint(p1, p2);
        const isHovered = this.hoverWireId === w.id;

        ctx.save();
        ctx.lineCap = 'round';
        // Outer dark border
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(cp.x, cp.y, p2.x, p2.y);
        ctx.strokeStyle = isHovered ? '#ff595e' : '#1e2430';
        ctx.lineWidth = isHovered ? 16 : 14;
        ctx.stroke();

        // Colored insulation core
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 7.5;
        ctx.stroke();

        // Subtle snip indicator when hovered
        if (isHovered) {
          const mid = quadPoint(p1, cp, p2, 0.5);
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#ff595e';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#1e2430';
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 13px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✕', mid.x, mid.y + 0.5);
        }
        ctx.restore();

        // Flowing electrons along active wires
        const dir = activeMap.get(w.id);
        if (state.flowing && dir) {
          const wireLen = dist(p1.x, p1.y, p2.x, p2.y);
          const count = Math.max(3, Math.floor(wireLen / 54));
          for (let i = 0; i < count; i++) {
            let t = (i / count + this.electronPhase) % 1;
            if (dir < 0) t = 1 - t;
            const pt = quadPoint(p1, cp, p2, t);
            Draw.drawElectron(ctx, pt.x, pt.y, 6.2);
          }
        }
      }

      // Wire currently being dragged
      if (this.draggingFrom) {
        const p1 = this.draggingFrom;
        const p2 = this.hoverTerminal && this.hoverTerminal.id !== p1.id ? this.hoverTerminal : this.pointer;
        const cp = getWireControlPoint(p1, p2);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(cp.x, cp.y, p2.x, p2.y);
        ctx.strokeStyle = '#1e2430';
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const timeSec = now / 1000;

      if (this.activeModule) {
        const state = this.evaluate();
        if (state.flowing) {
          const speed = state.flowSpeed || 0.55;
          this.electronPhase = (this.electronPhase + dt * speed) % 1;
        }
        if (this.activeModule.update) {
          this.activeModule.update(dt, state, this);
        }

        // Render main workspace
        const ctx = this.ctx;
        ctx.save();
        ctx.scale(this.canvas.width / LOGICAL_W, this.canvas.height / LOGICAL_H);
        ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Subtle breadboard grid dots
        ctx.fillStyle = '#e5e7eb';
        for (let gx = 32; gx < LOGICAL_W; gx += 32) {
          for (let gy = 32; gy < LOGICAL_H; gy += 32) {
            ctx.beginPath();
            ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        this.activeModule.render(ctx, state, timeSec, this);
        this.renderWires(ctx, state);

        // Terminals always on top for effortless dragging
        for (const t of this.getTerminals()) {
          const isHover = this.hoverTerminal && this.hoverTerminal.id === t.id;
          const isSelected = this.draggingFrom && this.draggingFrom.id === t.id;
          Draw.drawTerminal(ctx, t, isHover, isSelected);
        }
        ctx.restore();

        // Render active popup animation
        if (this.popupOpen && this.activePopup && this.activePopup.render) {
          const pctx = this.popupCtx;
          pctx.save();
          pctx.scale(this.popupCanvas.width / POPUP_W, this.popupCanvas.height / POPUP_H);
          pctx.clearRect(0, 0, POPUP_W, POPUP_H);
          this.activePopup.render(pctx, POPUP_W, POPUP_H, state, timeSec);
          pctx.restore();
        }
      }

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.CircuitDemos.LOGICAL_W = LOGICAL_W;
  window.CircuitDemos.LOGICAL_H = LOGICAL_H;
  window.CircuitDemos.Draw = Draw;
  window.CircuitDemos.findWire = findWire;
  window.CircuitDemos.dist = dist;
  window.CircuitDemos.CircuitEngine = CircuitEngine;
})();
