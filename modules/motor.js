(function () {
  const { Draw, findWire, dist } = window.CircuitDemos;

  const BAT = { x: 135, y: 235, w: 245, h: 108 };
  const MOT = { cx: 685, cy: 305, w: 120, h: 112 };
  const FAN = { cx: 685, cy: 195 };

  const MotorModule = {
    id: 'motor',
    label: 'MOTOR',
    angle: 0,
    angularVel: 0,

    reset() {
      this.angle = 0;
      this.angularVel = 0;
    },

    getTerminals() {
      return [
        { id: 'bat-neg', x: BAT.x - 26, y: BAT.y + BAT.h / 2, color: '#38bdf8', label: '−', labelOffsetY: -26 },
        { id: 'bat-pos', x: BAT.x + BAT.w + 36, y: BAT.y + BAT.h / 2, color: '#ff595e', label: '+', labelOffsetY: -26 },
        { id: 'mot-a', x: MOT.cx - 88, y: MOT.cy + 14, color: '#fb923c', label: 'A', labelOffsetY: -24 },
        { id: 'mot-b', x: MOT.cx + 88, y: MOT.cy + 14, color: '#fb923c', label: 'B', labelOffsetY: -24 },
      ];
    },

    evaluate(wires) {
      if (findWire(wires, 'bat-neg', 'bat-pos')) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          direction: 0,
          statusText: 'Short circuit across the battery! Connect the battery wires to motor terminals A and B.',
        };
      }

      // Direction 1 (Clockwise): bat-neg -> mot-a, mot-b -> bat-pos
      const cw1 = findWire(wires, 'bat-neg', 'mot-a');
      const cw2 = findWire(wires, 'mot-b', 'bat-pos');
      if (cw1 && cw2) {
        return {
          flowing: true,
          flowSpeed: 0.72,
          wirePaths: [cw1, cw2],
          direction: 1,
          statusText: 'Motor spinning CLOCKWISE ↻! Swap the wires on A & B to reverse direction. Tap motor to peek inside.',
        };
      }

      // Direction -1 (Counter-Clockwise): bat-neg -> mot-b, mot-a -> bat-pos
      const ccw1 = findWire(wires, 'bat-neg', 'mot-b');
      const ccw2 = findWire(wires, 'mot-a', 'bat-pos');
      if (ccw1 && ccw2) {
        return {
          flowing: true,
          flowSpeed: 0.72,
          wirePaths: [ccw1, ccw2],
          direction: -1,
          statusText: 'Motor spinning COUNTER-CLOCKWISE ↺! Swap the wires on A & B to reverse. Tap motor to peek inside.',
        };
      }

      return {
        flowing: false,
        wirePaths: [],
        direction: 0,
        statusText: 'Wire the battery to terminals A & B to spin the fan. Swap the wires to flip its direction!',
      };
    },

    update(dt, state) {
      const targetVel = state.direction * 9.5; // rad/s
      const accel = state.direction !== 0 ? 7.5 : 3.2; // coasts smoothly when unpowered
      this.angularVel += (targetVel - this.angularVel) * Math.min(1, dt * accel);
      if (Math.abs(this.angularVel) < 0.02 && state.direction === 0) {
        this.angularVel = 0;
      }
      this.angle += this.angularVel * dt;
    },

    onTap(x, y, engine) {
      const hitBody =
        x >= MOT.cx - MOT.w / 2 - 8 &&
        x <= MOT.cx + MOT.w / 2 + 8 &&
        y >= MOT.cy - MOT.h / 2 - 8 &&
        y <= MOT.cy + MOT.h / 2 + 8;
      const hitFan = dist(x, y, FAN.cx, FAN.cy) < 62;
      if (hitBody || hitFan) {
        engine.openPopup(this.getPopupConfig());
        return true;
      }
      return false;
    },

    getPopupConfig() {
      const self = this;
      return {
        badge: 'ZOOMED IN • ELECTROMAGNETISM',
        title: 'Inside a DC Motor',
        description:
          'Electrons flowing through the copper coil turn it into an electromagnet. Its poles are pushed and pulled by the permanent North and South magnets around it, spinning the shaft. Reversing the wires flips the coil’s magnetic force—spinning the motor backwards!',
        render(ctx, w, h, state, time) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);

          const cx = w / 2;
          const cy = h / 2 + 12;

          // Permanent North magnet (left arc)
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, 132, Math.PI * 0.68, Math.PI * 1.32);
          ctx.arc(cx, cy, 94, Math.PI * 1.32, Math.PI * 0.68, true);
          ctx.closePath();
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#fecaca';
          ctx.stroke();

          // Permanent South magnet (right arc)
          ctx.beginPath();
          ctx.arc(cx, cy, 132, -Math.PI * 0.32, Math.PI * 0.32);
          ctx.arc(cx, cy, 94, Math.PI * 0.32, -Math.PI * 0.32, true);
          ctx.closePath();
          ctx.fillStyle = '#3b82f6';
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#bfdbfe';
          ctx.stroke();

          // N & S labels
          ctx.font = '700 26px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText('N', cx - 113, cy);
          ctx.fillText('S', cx + 113, cy);

          // Subtle magnetic field lines
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 2;
          for (let dy = -48; dy <= 48; dy += 24) {
            ctx.beginPath();
            ctx.moveTo(cx - 88, cy + dy);
            ctx.lineTo(cx + 88, cy + dy);
            ctx.stroke();
          }
          ctx.setLineDash([]);

          // Rotating armature + copper coils
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(self.angle * 0.55);

          // Iron rotor core
          Draw.roundRect(ctx, -68, -22, 136, 44, 18);
          ctx.fillStyle = '#475569';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#cbd5e1';
          ctx.stroke();

          // Copper coil windings on both ends
          ctx.fillStyle = '#fb923c';
          ctx.strokeStyle = '#fed7aa';
          ctx.lineWidth = 2.5;
          for (let side of [-1, 1]) {
            Draw.roundRect(ctx, side * 42 - 18, -28, 36, 56, 8);
            ctx.fill();
            ctx.stroke();
          }

          // Split-ring commutator
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0.15, Math.PI - 0.15);
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 8;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 22, Math.PI + 0.15, Math.PI * 2 - 0.15);
          ctx.stroke();

          // Center shaft
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
          ctx.restore();

          // Carbon brushes feeding the commutator
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cx - 10, cy - 42, 20, 14);
          ctx.fillRect(cx - 10, cy + 28, 20, 14);

          // Force & rotation arrows when powered
          if (state.direction !== 0) {
            const dir = state.direction;
            ctx.strokeStyle = '#34d399';
            ctx.fillStyle = '#34d399';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';

            // Curved rotation indicator arrow at top
            const startA = dir > 0 ? -Math.PI * 0.72 : -Math.PI * 0.28;
            const endA = dir > 0 ? -Math.PI * 0.28 : -Math.PI * 0.72;
            ctx.beginPath();
            ctx.arc(cx, cy, 154, startA, endA, dir < 0);
            ctx.stroke();

            // Flowing electrons entering brushes
            const eOffset = (time * 60) % 40;
            Draw.drawElectron(ctx, cx - 150 - (dir > 0 ? -eOffset : eOffset) * 0.4, cy + 125, 6.5);
            Draw.drawElectron(ctx, cx + 150 + (dir > 0 ? -eOffset : eOffset) * 0.4, cy + 125, 6.5);
          }

          // Headline & legend
          ctx.font = '700 18px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = state.direction === 0 ? '#94a3b8' : '#34d399';
          const title =
            state.direction > 0
              ? '↻ MAGNETIC FORCE PUSHING CLOCKWISE'
              : state.direction < 0
              ? '↺ REVERSED CURRENT → SPINNING COUNTER-CLOCKWISE'
              : 'CONNECT WIRES TO ENERGIZE THE ELECTROMAGNET COIL';
          ctx.fillText(title, cx, 36);

          ctx.font = '700 13px Fredoka, sans-serif';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText('PERMANENT MAGNETS (N / S)  •  COPPER COIL  •  COMMUTATOR', cx, h - 18);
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

      ctx.save();
      // Motor terminal leads
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(MOT.cx - 88, MOT.cy + 14);
      ctx.lineTo(MOT.cx - MOT.w / 2, MOT.cy + 14);
      ctx.moveTo(MOT.cx + MOT.w / 2, MOT.cy + 14);
      ctx.lineTo(MOT.cx + 88, MOT.cy + 14);
      ctx.stroke();

      // Motor shaft connecting body to fan
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 4;
      ctx.fillRect(MOT.cx - 10, FAN.cy, 20, MOT.cy - MOT.h / 2 - FAN.cy + 6);
      ctx.strokeRect(MOT.cx - 10, FAN.cy, 20, MOT.cy - MOT.h / 2 - FAN.cy + 6);

      // Motor body shadow
      const mx = MOT.cx - MOT.w / 2;
      const my = MOT.cy - MOT.h / 2;
      Draw.roundRect(ctx, mx + 5, my + 6, MOT.w, MOT.h, 20);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      // Motor cylindrical housing
      Draw.roundRect(ctx, mx, my, MOT.w, MOT.h, 20);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Orange end cap & metallic sheen
      ctx.save();
      Draw.roundRect(ctx, mx, my, MOT.w, MOT.h, 20);
      ctx.clip();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(mx, my + MOT.h - 28, MOT.w, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(mx + 14, my + 8, 18, MOT.h - 36);
      ctx.restore();

      // Re-stroke outline
      Draw.roundRect(ctx, mx, my, MOT.w, MOT.h, 20);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Label on motor body
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.fillStyle = '#1e2430';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DC', MOT.cx, MOT.cy - 18);
      ctx.font = '700 15px Fredoka, sans-serif';
      ctx.fillText('MOTOR', MOT.cx, MOT.cy + 4);

      // Airflow swoosh rings behind fan when spinning
      if (Math.abs(this.angularVel) > 0.6) {
        const dir = this.angularVel > 0 ? 1 : -1;
        ctx.save();
        ctx.translate(FAN.cx, FAN.cy);
        ctx.rotate(this.angle * 0.6);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, 74, a, a + dir * 0.7, dir < 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3-Blade Fan Attachment on top
      ctx.save();
      ctx.translate(FAN.cx, FAN.cy);
      ctx.rotate(this.angle);
      const bladeColors = ['#38bdf8', '#ffd166', '#ff595e'];
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -34, 18, 30, 0, 0, Math.PI * 2);
        ctx.fillStyle = bladeColors[i];
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#1e2430';
        ctx.stroke();
        ctx.restore();
      }

      // Fan center hub
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();
      ctx.restore();

      // Direction badge
      const badgeText =
        state.direction > 0
          ? '↻ CLOCKWISE'
          : state.direction < 0
          ? '↺ COUNTER-CLOCKWISE'
          : '🔍 Tap Motor';
      Draw.drawInspectPill(ctx, MOT.cx, MOT.cy + MOT.h / 2 + 26, badgeText);
      ctx.restore();
    },
  };

  window.CircuitDemos.MotorModule = MotorModule;
})();