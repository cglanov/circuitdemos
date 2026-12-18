(function () {
  const { Draw, findWire, dist } = window.CircuitDemos;

  const BAT = { x: 95, y: 235, w: 220, h: 100 };
  const SW = { cx: 480, cy: 365, w: 136, h: 78 };
  const SW_INSPECT = { x: SW.cx + SW.w / 2 - 4, y: SW.cy - SW.h / 2 - 22, r: 22 };
  const LED = { cx: 770, cy: 195 };

  const SwitchModule = {
    id: 'switch',
    label: 'SWITCH',
    isClosed: false,

    reset() {
      this.isClosed = false;
    },

    getTerminals() {
      return [
        { id: 'bat-neg', x: BAT.x - 24, y: BAT.y + BAT.h / 2, color: '#38bdf8', label: '−', labelOffsetY: -24 },
        { id: 'bat-pos', x: BAT.x + BAT.w + 32, y: BAT.y + BAT.h / 2, color: '#ff595e', label: '+', labelOffsetY: -24 },
        { id: 'sw-a', x: SW.cx - 88, y: SW.cy, color: '#10b981', label: 'A', labelOffsetY: -24 },
        { id: 'sw-b', x: SW.cx + 88, y: SW.cy, color: '#10b981', label: 'B', labelOffsetY: -24 },
        { id: 'led-neg', x: LED.cx - 22, y: LED.cy + 78, color: '#38bdf8', label: '−', labelOffsetX: -24, labelOffsetY: 4 },
        { id: 'led-pos', x: LED.cx + 22, y: LED.cy + 78, color: '#ff595e', label: '+', labelOffsetX: 24, labelOffsetY: 4 },
      ];
    },

    findSwitchPath(wires, startId, endId) {
      // Allows wiring through switch in either direction (A->B or B->A)
      const a1 = findWire(wires, startId, 'sw-a');
      const a2 = findWire(wires, 'sw-b', endId);
      if (a1 && a2) return [a1, a2];

      const b1 = findWire(wires, startId, 'sw-b');
      const b2 = findWire(wires, 'sw-a', endId);
      if (b1 && b2) return [b1, b2];
      return null;
    },

    evaluate(wires) {
      if (findWire(wires, 'bat-neg', 'bat-pos')) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          ledLit: false,
          wiredWithSwitch: false,
          switchClosed: this.isClosed,
          statusText: 'Short circuit across the battery! Wire the battery, switch, and LED in one loop.',
        };
      }

      // Case 1: Switch on negative side (bat-neg -> switch -> led-neg, led-pos -> bat-pos)
      const negSide = this.findSwitchPath(wires, 'bat-neg', 'led-neg');
      const posDirect = findWire(wires, 'led-pos', 'bat-pos');

      // Case 2: Switch on positive side (bat-neg -> led-neg, led-pos -> switch -> bat-pos)
      const negDirect = findWire(wires, 'bat-neg', 'led-neg');
      const posSide = this.findSwitchPath(wires, 'led-pos', 'bat-pos');

      let loopWires = null;
      if (negSide && posDirect) loopWires = [...negSide, posDirect];
      else if (negDirect && posSide) loopWires = [negDirect, ...posSide];

      if (loopWires) {
        if (this.isClosed) {
          return {
            flowing: true,
            flowSpeed: 0.58,
            wirePaths: loopWires,
            ledLit: true,
            wiredWithSwitch: true,
            switchClosed: true,
            statusText: 'Switch is ON! Tap the switch lever to turn it OFF, or tap 🔍 to see inside.',
          };
        }
        return {
          flowing: false,
          wirePaths: [],
          ledLit: false,
          wiredWithSwitch: true,
          switchClosed: false,
          statusText: 'Circuit is wired! Tap the switch lever to flip it ON, or tap 🔍 to see inside.',
        };
      }

      // Check reverse-biased LED loop with switch
      const revNeg = this.findSwitchPath(wires, 'bat-neg', 'led-pos');
      const revPosDirect = findWire(wires, 'led-neg', 'bat-pos');
      const revNegDirect = findWire(wires, 'bat-neg', 'led-pos');
      const revPos = this.findSwitchPath(wires, 'led-neg', 'bat-pos');
      if ((revNeg && revPosDirect) || (revNegDirect && revPos)) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          ledLit: false,
          wiredWithSwitch: true,
          reverseBiased: true,
          switchClosed: this.isClosed,
          statusText: 'The LED is wired backwards! Make sure battery (−) leads to LED (−) and (+) to (+).',
        };
      }

      // Check if user bypassed the switch directly to the LED
      if (negDirect && posDirect) {
        return {
          flowing: true,
          flowSpeed: 0.6,
          wirePaths: [negDirect, posDirect],
          ledLit: true,
          wiredWithSwitch: false,
          switchClosed: this.isClosed,
          statusText: 'LED works, but your wires bypass the switch! Route one wire through terminals A and B.',
        };
      }

      return {
        flowing: false,
        wirePaths: [],
        ledLit: false,
        wiredWithSwitch: false,
        switchClosed: this.isClosed,
        statusText: 'Wire Battery, Switch (A & B), and LED in a loop. Tap the lever to toggle • Tap 🔍 to inspect.',
      };
    },

    onTap(x, y, engine) {
      // Tap method 1: Tap the 🔍 inspect badge on the switch to open the interior popup
      if (dist(x, y, SW_INSPECT.x, SW_INSPECT.y) < SW_INSPECT.r + 6) {
        engine.openPopup(this.getSwitchPopupConfig(engine));
        return true;
      }

      // Tap method 2: Tap the switch rocker/lever body to toggle ON / OFF
      if (
        x >= SW.cx - SW.w / 2 - 6 &&
        x <= SW.cx + SW.w / 2 + 6 &&
        y >= SW.cy - SW.h / 2 - 20 &&
        y <= SW.cy + SW.h / 2 + 6
      ) {
        this.isClosed = !this.isClosed;
        engine.sound.playClick(this.isClosed ? 680 : 390, 0.05);
        engine.updateStatus();
        return true;
      }

      // Bonus: tapping the LED opens the LED popup too
      if (dist(x, y, LED.cx, LED.cy - 10) < 58 && window.CircuitDemos.LEDsModule) {
        engine.openPopup(window.CircuitDemos.LEDsModule.getPopupConfig());
        return true;
      }

      return false;
    },

    getSwitchPopupConfig(engine) {
      const self = this;
      return {
        badge: 'ZOOMED IN • MECHANICAL CONTACTS',
        title: 'Inside a Toggle Switch',
        description:
          'A switch physically breaks or bridges the metal path. When OFF, an air gap stops electrons cold. Flipping it ON presses the copper contact blade down, closing the circuit so electrons can flow.',
        controls: [
          {
            label: 'Toggle Switch Lever',
            onClick() {
              self.isClosed = !self.isClosed;
              engine.updateStatus();
            },
          },
        ],
        render(ctx, w, h, state, time) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);

          const closed = self.isClosed;
          const baseY = 270;

          // Plastic switch housing cutaway
          Draw.roundRect(ctx, 110, 120, w - 220, 195, 22);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#64748b';
          ctx.stroke();

          // Left & right copper terminal blocks
          Draw.roundRect(ctx, 130, baseY - 26, 130, 34, 8);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#fef3c7';
          ctx.stroke();

          Draw.roundRect(ctx, w - 260, baseY - 26, 130, 34, 8);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.stroke();

          // External rocker lever sticking out the top
          ctx.save();
          ctx.translate(w / 2, 122);
          ctx.rotate(closed ? 0.34 : -0.34);
          Draw.roundRect(ctx, -18, -68, 36, 72, 14);
          ctx.fillStyle = closed ? '#10b981' : '#ef4444';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();

          // Hinged conductive blade inside
          const pivotX = 248;
          const pivotY = baseY - 12;
          const targetX = w - 248;
          const targetY = closed ? baseY - 12 : baseY - 82;

          ctx.save();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(targetX, targetY);
          ctx.stroke();

          // Pivot screw
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, 12, 0, Math.PI * 2);
          ctx.fillStyle = '#e2e8f0';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0f172a';
          ctx.stroke();

          // Contact pad on right
          ctx.beginPath();
          ctx.arc(w - 248, baseY - 12, 10, 0, Math.PI * 2);
          ctx.fillStyle = '#fde68a';
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Electrons visual
          if (closed && state.flowing) {
            for (let i = 0; i < 8; i++) {
              const t = (time * 0.75 + i / 8) % 1;
              const ex = 140 + t * (w - 280);
              Draw.drawElectron(ctx, ex, baseY - 12, 7);
            }
          } else if (!closed) {
            // Waiting electrons stopped before the air gap
            for (let i = 0; i < 3; i++) {
              const jitter = Math.sin(time * 5 + i) * 2;
              Draw.drawElectron(ctx, 160 + i * 32, baseY - 10 + jitter, 6.5);
            }
            // Air gap callout
            ctx.save();
            ctx.setLineDash([6, 5]);
            ctx.strokeStyle = '#ff595e';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(w - 248, baseY - 26);
            ctx.lineTo(w - 248, baseY - 72);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '700 15px Fredoka, sans-serif';
            ctx.fillStyle = '#ff595e';
            ctx.textAlign = 'left';
            ctx.fillText('AIR GAP', w - 230, baseY - 46);
            ctx.restore();
          }

          // Top status text
          ctx.font = '700 18px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = closed ? '#34d399' : '#f87171';
          const headline = closed
            ? state.flowing
              ? 'CLOSED CIRCUIT — ELECTRONS CROSS THE METAL BRIDGE!'
              : 'CONTACTS CLOSED — WIRE THE LOOP TO SEND ELECTRONS'
            : 'OPEN CIRCUIT — AIR GAP BLOCKS ELECTRONS';
          ctx.fillText(headline, w / 2, 36);

          ctx.font = '700 14px Fredoka, sans-serif';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText('TERMINAL A', 195, baseY + 32);
          ctx.fillText('TERMINAL B', w - 195, baseY + 32);
        },
      };
    },

    render(ctx, state, time) {
      // Battery leads
      ctx.save();
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(BAT.x - 24, BAT.y + BAT.h / 2);
      ctx.lineTo(BAT.x, BAT.y + BAT.h / 2);
      ctx.moveTo(BAT.x + BAT.w + 14, BAT.y + BAT.h / 2);
      ctx.lineTo(BAT.x + BAT.w + 32, BAT.y + BAT.h / 2);
      ctx.stroke();
      ctx.restore();

      Draw.drawSolidBattery(ctx, BAT.x, BAT.y, BAT.w, BAT.h);
      Draw.drawLED(ctx, LED.cx, LED.cy, state.ledLit, time);

      // Switch leads
      ctx.save();
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(SW.cx - 88, SW.cy);
      ctx.lineTo(SW.cx - SW.w / 2, SW.cy);
      ctx.moveTo(SW.cx + SW.w / 2, SW.cy);
      ctx.lineTo(SW.cx + 88, SW.cy);
      ctx.stroke();

      // Switch base shadow
      const sx = SW.cx - SW.w / 2;
      const sy = SW.cy - SW.h / 2;
      Draw.roundRect(ctx, sx + 4, sy + 5, SW.w, SW.h, 18);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      // Switch housing
      Draw.roundRect(ctx, sx, sy, SW.w, SW.h, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Chunky toggle track
      Draw.roundRect(ctx, SW.cx - 46, SW.cy - 20, 92, 40, 20);
      ctx.fillStyle = this.isClosed ? '#10b981' : '#cbd5e1';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Chunky sliding toggle knob
      const knobX = this.isClosed ? SW.cx + 24 : SW.cx - 24;
      ctx.beginPath();
      ctx.arc(knobX, SW.cy, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // ON / OFF label inside track
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.isClosed ? '#ffffff' : '#334155';
      ctx.fillText(this.isClosed ? 'ON' : 'OFF', this.isClosed ? SW.cx - 16 : SW.cx + 16, SW.cy + 1);

      // Helper label below switch
      ctx.fillStyle = '#1e2430';
      ctx.font = '700 14px Fredoka, sans-serif';
      ctx.fillText('Tap switch to toggle', SW.cx, SW.cy + SW.h / 2 + 22);

      // Separate dedicated 🔍 inspect button on top-right corner of the switch
      ctx.beginPath();
      ctx.arc(SW_INSPECT.x + 2, SW_INSPECT.y + 3, SW_INSPECT.r, 0, Math.PI * 2);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(SW_INSPECT.x, SW_INSPECT.y, SW_INSPECT.r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.fillStyle = '#1e2430';
      ctx.fillText('🔍', SW_INSPECT.x, SW_INSPECT.y + 1);
      ctx.restore();
    },
  };

  window.CircuitDemos.SwitchModule = SwitchModule;
})();