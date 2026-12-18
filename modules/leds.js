(function () {
  const { Draw, findWire, dist } = window.CircuitDemos;

  const BAT = { x: 140, y: 225, w: 250, h: 110 };
  const LED = { cx: 690, cy: 250 };

  const LEDsModule = {
    id: 'leds',
    label: 'LEDs',

    reset() {},

    getTerminals() {
      return [
        { id: 'bat-neg', x: BAT.x - 26, y: BAT.y + BAT.h / 2, color: '#38bdf8', label: '−', labelOffsetY: -26 },
        { id: 'bat-pos', x: BAT.x + BAT.w + 36, y: BAT.y + BAT.h / 2, color: '#ff595e', label: '+', labelOffsetY: -26 },
        { id: 'led-neg', x: LED.cx - 22, y: LED.cy + 78, color: '#38bdf8', label: '−', labelOffsetX: -24, labelOffsetY: 4 },
        { id: 'led-pos', x: LED.cx + 22, y: LED.cy + 78, color: '#ff595e', label: '+', labelOffsetX: 24, labelOffsetY: 4 },
      ];
    },

    evaluate(wires) {
      if (findWire(wires, 'bat-neg', 'bat-pos')) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          ledLit: false,
          statusText: 'Short circuit! Remove the direct wire across the battery and connect through the LED.',
        };
      }

      const f1 = findWire(wires, 'bat-neg', 'led-neg');
      const f2 = findWire(wires, 'led-pos', 'bat-pos');
      if (f1 && f2) {
        return {
          flowing: true,
          flowSpeed: 0.62,
          wirePaths: [f1, f2],
          ledLit: true,
          reverseBiased: false,
          statusText: 'LED is lit! Electrons flow from (−) through the LED to (+). Tap the LED to zoom inside.',
        };
      }

      const r1 = findWire(wires, 'bat-neg', 'led-pos');
      const r2 = findWire(wires, 'led-neg', 'bat-pos');
      if (r1 && r2) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          ledLit: false,
          reverseBiased: true,
          statusText: 'Wired backwards! LEDs only allow one-way flow. Connect (−) to (−) and (+) to (+).',
        };
      }

      return {
        flowing: false,
        wirePaths: [],
        ledLit: false,
        reverseBiased: false,
        statusText: 'Connect battery (−) to LED (−) and battery (+) to LED (+). Tap the LED to peek inside!',
      };
    },

    onTap(x, y, engine) {
      if (dist(x, y, LED.cx, LED.cy - 10) < 62) {
        engine.openPopup(this.getPopupConfig());
        return true;
      }
      // Battery intentionally does NOT open cross-section in this module
      return false;
    },

    getPopupConfig() {
      return {
        badge: 'ZOOMED IN • SEMICONDUCTOR',
        title: 'Inside an LED (Light-Emitting Diode)',
        description:
          'An LED has an N-type layer full of electrons and a P-type layer with empty "holes." When wired (−) to (−) and (+) to (+), electrons cross the junction, drop into holes, and release bursts of light (photons). If wired backwards, the barrier widens and blocks flow.',
        render(ctx, w, h, state, time) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);

          // Translucent dome background
          ctx.save();
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.72, 230, Math.PI, 0);
          ctx.fillStyle = state.ledLit ? 'rgba(255, 77, 109, 0.22)' : 'rgba(148, 163, 184, 0.08)';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = state.ledLit ? '#ff595e' : '#475569';
          ctx.stroke();
          ctx.restore();

          const boxX = 110;
          const boxY = 170;
          const boxW = w - 220;
          const boxH = 126;
          const gapW = state.reverseBiased ? 76 : state.ledLit ? 12 : 34;
          const halfW = (boxW - gapW) / 2;

          // N-Type semiconductor (left)
          Draw.roundRect(ctx, boxX, boxY, halfW, boxH, 12);
          ctx.fillStyle = '#0284c7';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#bae6fd';
          ctx.stroke();

          // P-Type semiconductor (right)
          Draw.roundRect(ctx, boxX + halfW + gapW, boxY, halfW, boxH, 12);
          ctx.fillStyle = '#e11d48';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#fecdd3';
          ctx.stroke();

          // Junction barrier zone
          ctx.fillStyle = state.reverseBiased
            ? 'rgba(255, 89, 94, 0.28)'
            : state.ledLit
            ? 'rgba(255, 209, 102, 0.45)'
            : 'rgba(148, 163, 184, 0.25)';
          ctx.fillRect(boxX + halfW, boxY, gapW, boxH);

          // Labels
          ctx.font = '700 16px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.fillText('N-TYPE (−)', boxX + halfW / 2, boxY + 24);
          ctx.fillText('P-TYPE (+)', boxX + halfW + gapW + halfW / 2, boxY + 24);

          ctx.font = '700 13px Fredoka, sans-serif';
          ctx.fillStyle = '#ffd166';
          ctx.fillText(
            state.reverseBiased ? 'WIDE BARRIER (BLOCKED!)' : state.ledLit ? 'LIGHT JUNCTION' : 'JUNCTION',
            w / 2,
            boxY + boxH + 26
          );

          // Draw electrons & holes
          if (state.ledLit) {
            // Flowing electrons crossing left -> right
            for (let i = 0; i < 8; i++) {
              const t = (time * 0.7 + i / 8) % 1;
              const ex = boxX + 20 + t * (boxW - 40);
              const ey = boxY + 52 + (i % 3) * 26;
              Draw.drawElectron(ctx, ex, ey, 7);
            }

            // Holes on right waiting
            for (let i = 0; i < 4; i++) {
              const hx = boxX + halfW + gapW + 40 + (i % 2) * 65;
              const hy = boxY + 62 + Math.floor(i / 2) * 34;
              ctx.beginPath();
              ctx.arc(hx, hy, 8, 0, Math.PI * 2);
              ctx.setLineDash([4, 3]);
              ctx.strokeStyle = '#fff1f2';
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.setLineDash([]);
            }

            // Emitted light photons shooting upward from the junction
            for (let i = 0; i < 5; i++) {
              const pt = (time * 0.9 + i * 0.2) % 1;
              const angle = -Math.PI * 0.8 + i * (Math.PI * 0.6) / 4;
              const distOut = 20 + pt * 125;
              const px = w / 2 + Math.cos(angle) * distOut;
              const py = boxY + 20 + Math.sin(angle) * distOut;
              ctx.save();
              ctx.globalAlpha = 1 - pt;
              ctx.strokeStyle = '#ffd166';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(px, py, 9, 0, Math.PI * 2);
              ctx.fillStyle = '#fff3b0';
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }

            ctx.font = '700 18px Fredoka, sans-serif';
            ctx.fillStyle = '#ffd166';
            ctx.fillText('✨ PHOTONS (LIGHT) EMITTED! ✨', w / 2, 54);
          } else if (state.reverseBiased) {
            // Electrons pulled far left, holes pulled far right
            for (let i = 0; i < 6; i++) {
              const ex = boxX + 22 + (i % 2) * 28;
              const ey = boxY + 52 + Math.floor(i / 2) * 26;
              Draw.drawElectron(ctx, ex, ey, 7);
            }
            for (let i = 0; i < 6; i++) {
              const hx = boxX + boxW - 22 - (i % 2) * 28;
              const hy = boxY + 52 + Math.floor(i / 2) * 26;
              ctx.beginPath();
              ctx.arc(hx, hy, 8, 0, Math.PI * 2);
              ctx.setLineDash([4, 3]);
              ctx.strokeStyle = '#fff1f2';
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.font = '700 18px Fredoka, sans-serif';
            ctx.fillStyle = '#ff595e';
            ctx.fillText('⛔ REVERSE WIRED — ELECTRONS PULLED AWAY', w / 2, 54);
          } else {
            // Idle electrons & holes
            for (let i = 0; i < 6; i++) {
              const ex = boxX + 35 + (i % 3) * 45 + Math.sin(time * 2 + i) * 3;
              const ey = boxY + 58 + Math.floor(i / 3) * 34;
              Draw.drawElectron(ctx, ex, ey, 6.5);
            }
            for (let i = 0; i < 6; i++) {
              const hx = boxX + halfW + gapW + 35 + (i % 3) * 45;
              const hy = boxY + 58 + Math.floor(i / 3) * 34;
              ctx.beginPath();
              ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
              ctx.setLineDash([4, 3]);
              ctx.strokeStyle = '#fff1f2';
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.font = '700 17px Fredoka, sans-serif';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('CONNECT THE CIRCUIT TO WATCH PHOTONS FORM', w / 2, 54);
          }
        },
      };
    },

    render(ctx, state, time) {
      // Battery leads
      ctx.save();
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(BAT.x - 26, BAT.y + BAT.h / 2);
      ctx.lineTo(BAT.x, BAT.y + BAT.h / 2);
      ctx.moveTo(BAT.x + BAT.w + 14, BAT.y + BAT.h / 2);
      ctx.lineTo(BAT.x + BAT.w + 36, BAT.y + BAT.h / 2);
      ctx.stroke();
      ctx.restore();

      Draw.drawSolidBattery(ctx, BAT.x, BAT.y, BAT.w, BAT.h);
      Draw.drawLED(ctx, LED.cx, LED.cy, state.ledLit, time);
    },
  };

  window.CircuitDemos.LEDsModule = LEDsModule;
})();