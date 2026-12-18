(function () {
  const { Draw, findWire, dist } = window.CircuitDemos;

  const BAT = { x: 140, y: 225, w: 250, h: 110 };
  const PIEZO = { cx: 690, cy: 255, r: 62 };

  const PiezoModule = {
    id: 'piezo',
    label: 'PIEZO BUZZER',

    reset(engine) {
      if (engine) engine.sound.setPiezoActive(false);
    },

    onExit(engine) {
      engine.sound.setPiezoActive(false);
    },

    getTerminals() {
      return [
        { id: 'bat-neg', x: BAT.x - 26, y: BAT.y + BAT.h / 2, color: '#38bdf8', label: '−', labelOffsetY: -26 },
        { id: 'bat-pos', x: BAT.x + BAT.w + 36, y: BAT.y + BAT.h / 2, color: '#ff595e', label: '+', labelOffsetY: -26 },
        { id: 'piezo-neg', x: PIEZO.cx - 28, y: PIEZO.cy + 92, color: '#38bdf8', label: '−', labelOffsetX: -24, labelOffsetY: 4 },
        { id: 'piezo-pos', x: PIEZO.cx + 28, y: PIEZO.cy + 92, color: '#ff595e', label: '+', labelOffsetX: 24, labelOffsetY: 4 },
      ];
    },

    evaluate(wires) {
      if (findWire(wires, 'bat-neg', 'bat-pos')) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          buzzing: false,
          statusText: 'Short circuit! Remove the direct battery wire and connect through the piezo buzzer.',
        };
      }

      const f1 = findWire(wires, 'bat-neg', 'piezo-neg');
      const f2 = findWire(wires, 'piezo-pos', 'bat-pos');
      if (f1 && f2) {
        return {
          flowing: true,
          flowSpeed: 0.65,
          wirePaths: [f1, f2],
          buzzing: true,
          statusText: 'Buzzer is vibrating and making sound! Tap the piezo buzzer to zoom inside.',
        };
      }

      const r1 = findWire(wires, 'bat-neg', 'piezo-pos');
      const r2 = findWire(wires, 'piezo-neg', 'bat-pos');
      if (r1 && r2) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          buzzing: false,
          statusText: 'Wired backwards! Connect battery (−) to buzzer (−) and battery (+) to buzzer (+).',
        };
      }

      return {
        flowing: false,
        wirePaths: [],
        buzzing: false,
        statusText: 'Wire the battery to the piezo buzzer (−) to (−) and (+) to (+). Tap the buzzer to peek inside!',
      };
    },

    update(dt, state, engine) {
      engine.sound.setPiezoActive(Boolean(state.buzzing));
    },

    onTap(x, y, engine) {
      if (dist(x, y, PIEZO.cx, PIEZO.cy) < PIEZO.r + 12) {
        engine.openPopup(this.getPopupConfig());
        return true;
      }
      return false;
    },

    getPopupConfig() {
      return {
        badge: 'ZOOMED IN • PIEZOELECTRIC EFFECT',
        title: 'Inside a Piezo Buzzer',
        description:
          'A piezo buzzer holds a thin crystal disc glued to a brass plate. Electricity makes the crystal rapidly flex up and down thousands of times per second—pushing air molecules out the sound hole as audible sound waves.',
        render(ctx, w, h, state, time) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);

          const cx = w / 2;
          const baseY = 275;
          const flex = state.buzzing ? Math.sin(time * 42) * 20 : 0;

          // Sound waves emerging above opening
          if (state.buzzing) {
            for (let i = 0; i < 4; i++) {
              const p = (time * 1.4 + i * 0.25) % 1;
              ctx.save();
              ctx.globalAlpha = 1 - p;
              ctx.beginPath();
              ctx.arc(cx, 128, 22 + p * 115, Math.PI * 1.18, Math.PI * 1.82);
              ctx.strokeStyle = '#a78bfa';
              ctx.lineWidth = 5;
              ctx.lineCap = 'round';
              ctx.stroke();
              ctx.restore();
            }
          }

          // Cutaway plastic casing walls
          ctx.save();
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3.5;

          // Left & right walls + top with sound hole
          ctx.beginPath();
          ctx.moveTo(cx - 190, baseY + 34);
          ctx.lineTo(cx - 190, 125);
          ctx.lineTo(cx - 46, 125);
          ctx.lineTo(cx - 46, 145);
          ctx.lineTo(cx - 166, 145);
          ctx.lineTo(cx - 166, baseY + 34);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx + 190, baseY + 34);
          ctx.lineTo(cx + 190, 125);
          ctx.lineTo(cx + 46, 125);
          ctx.lineTo(cx + 46, 145);
          ctx.lineTo(cx + 166, 145);
          ctx.lineTo(cx + 166, baseY + 34);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bottom casing
          ctx.fillRect(cx - 190, baseY + 28, 380, 18);
          ctx.strokeRect(cx - 190, baseY + 28, 380, 18);

          // Brass metal plate (flexes!)
          ctx.beginPath();
          ctx.moveTo(cx - 158, baseY);
          ctx.quadraticCurveTo(cx, baseY - flex, cx + 158, baseY);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Piezo ceramic crystal bonded on top
          ctx.beginPath();
          ctx.moveTo(cx - 115, baseY - 12);
          ctx.quadraticCurveTo(cx, baseY - 12 - flex * 1.15, cx + 115, baseY - 12);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 10;
          ctx.stroke();

          // Air molecules inside cavity
          for (let i = 0; i < 16; i++) {
            const col = (i % 4) - 1.5;
            const row = Math.floor(i / 4);
            const push = state.buzzing ? Math.sin(time * 26 - row * 0.9) * 10 : Math.sin(time * 2 + i) * 2;
            const ax = cx + col * 52 + Math.sin(i * 3) * 8;
            const ay = 225 - row * 24 + push;
            ctx.beginPath();
            ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = state.buzzing ? '#c4b5fd' : '#64748b';
            ctx.fill();
          }

          // Labels
          ctx.font = '700 14px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText('SOUND HOLE', cx, 114);
          ctx.fillStyle = '#fbbf24';
          ctx.fillText('BRASS PLATE + PIEZO CRYSTAL', cx, baseY + 72);

          ctx.font = '700 18px Fredoka, sans-serif';
          ctx.fillStyle = state.buzzing ? '#a78bfa' : '#94a3b8';
          ctx.fillText(
            state.buzzing ? '🔊 CRYSTAL FLEXING → SOUND WAVES!' : 'CONNECT CIRCUIT TO VIBRATE THE CRYSTAL',
            cx,
            46
          );
          ctx.restore();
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

      // Piezo Buzzer graphic
      const jitterX = state.buzzing ? Math.sin(time * 75) * 2.5 : 0;
      const jitterY = state.buzzing ? Math.cos(time * 68) * 2.5 : 0;
      const px = PIEZO.cx + jitterX;
      const py = PIEZO.cy + jitterY;

      ctx.save();
      // Expanding sound waves around buzzer when buzzing
      if (state.buzzing) {
        for (let i = 0; i < 3; i++) {
          const p = (time * 1.5 + i / 3) % 1;
          ctx.beginPath();
          ctx.arc(px, py, PIEZO.r + 10 + p * 54, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(139, 92, 246, ${(1 - p) * 0.85})`;
          ctx.lineWidth = 5;
          ctx.stroke();
        }
      }

      // Legs
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(PIEZO.cx - 28, PIEZO.cy + 48);
      ctx.lineTo(PIEZO.cx - 28, PIEZO.cy + 92);
      ctx.moveTo(PIEZO.cx + 28, PIEZO.cy + 48);
      ctx.lineTo(PIEZO.cx + 28, PIEZO.cy + 92);
      ctx.stroke();

      // Shadow
      ctx.beginPath();
      ctx.arc(px + 5, py + 6, PIEZO.r, 0, Math.PI * 2);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      // Outer black housing
      ctx.beginPath();
      ctx.arc(px, py, PIEZO.r, 0, Math.PI * 2);
      ctx.fillStyle = '#2b303a';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Purple accent ring
      ctx.beginPath();
      ctx.arc(px, py, PIEZO.r - 12, 0, Math.PI * 2);
      ctx.strokeStyle = state.buzzing ? '#a78bfa' : '#6d28d9';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Center acoustic hole showing brass disc inside
      ctx.beginPath();
      ctx.arc(px, py, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();

      // Polarity markings on casing
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('−', px - 36, py + 24);
      ctx.fillText('+', px + 36, py + 24);

      Draw.drawInspectPill(ctx, PIEZO.cx, PIEZO.cy - PIEZO.r - 24, '🔍 Tap Buzzer');
      ctx.restore();
    },
  };

  window.CircuitDemos.PiezoModule = PiezoModule;
})();