(function () {
  const { Draw, findWire } = window.CircuitDemos;

  const BAT_X = 270;
  const BAT_Y = 205;
  const BAT_W = 420;
  const BAT_H = 150;
  const TOTAL_ELECTRONS = 78;

  const BatteriesModule = {
    id: 'batteries',
    label: 'BATTERIES',
    crossSection: false,
    charge: 1.0,
    particles: [],

    reset() {
      this.crossSection = false;
      this.charge = 1.0;
      this.initParticles();
    },

    initParticles() {
      this.particles = [];
      for (let i = 0; i < TOTAL_ELECTRONS; i++) {
        this.particles.push({
          chamber: 'neg',
          x: BAT_X + 26 + Math.random() * 155,
          y: BAT_Y + 24 + Math.random() * (BAT_H - 48),
          vx: (Math.random() - 0.5) * 44,
          vy: (Math.random() - 0.5) * 44,
        });
      }
    },

    getTerminals() {
      return [
        {
          id: 'bat-neg',
          x: BAT_X - 28,
          y: BAT_Y + BAT_H / 2,
          color: '#38bdf8',
          label: '− NEG',
          labelOffsetX: -4,
          labelOffsetY: -30,
        },
        {
          id: 'bat-pos',
          x: BAT_X + BAT_W + 40,
          y: BAT_Y + BAT_H / 2,
          color: '#ff595e',
          label: '+ POS',
          labelOffsetX: 4,
          labelOffsetY: -30,
        },
      ];
    },

    evaluate(wires) {
      const link = findWire(wires, 'bat-neg', 'bat-pos');
      if (link && this.charge > 0.015) {
        return {
          flowing: true,
          flowSpeed: 0.72,
          wirePaths: [link],
          statusText: this.crossSection
            ? `Electrons are flowing from (−) to (+)! Battery charge: ${Math.round(this.charge * 100)}%`
            : `Electrons are flowing! Tap the battery to see the cross-section (${Math.round(this.charge * 100)}%).`,
        };
      }
      if (link && this.charge <= 0.015) {
        return {
          flowing: false,
          warn: true,
          wirePaths: [],
          statusText: 'Battery is drained! The positive side is full of electrons. Click Reset to recharge.',
        };
      }
      return {
        flowing: false,
        wirePaths: [],
        statusText: this.crossSection
          ? 'Drag a wire from (−) to (+) to let the densely packed electrons flow!'
          : 'Tap the battery to inspect its cross-section, or drag a wire from (−) to (+).',
      };
    },

    onTap(x, y, engine) {
      if (x >= BAT_X && x <= BAT_X + BAT_W + 20 && y >= BAT_Y && y <= BAT_Y + BAT_H) {
        this.crossSection = !this.crossSection;
        engine.sound.playClick(this.crossSection ? 620 : 440, 0.06);
        return true;
      }
      return false;
    },

    update(dt, state, engine) {
      const sepX = BAT_X + BAT_W * 0.5;
      if (state.flowing) {
        const prevPct = Math.round(this.charge * 100);
        this.charge = Math.max(0, this.charge - dt * 0.06);
        if (Math.round(this.charge * 100) !== prevPct) {
          engine.updateStatus();
        }
      }

      // Transfer particles from negative chamber to positive chamber as battery discharges
      const targetNeg = Math.round(TOTAL_ELECTRONS * this.charge);
      const negParticles = this.particles.filter((p) => p.chamber === 'neg');
      if (negParticles.length > targetNeg) {
        const toMove = negParticles.length - targetNeg;
        for (let i = 0; i < toMove; i++) {
          const p = negParticles[i];
          p.chamber = 'pos';
          p.x = BAT_X + BAT_W - 26 - Math.random() * 25;
          p.y = BAT_Y + 30 + Math.random() * (BAT_H - 60);
        }
      }

      // Animate particle jitter inside respective chambers
      for (const p of this.particles) {
        const energy = state.flowing ? 1.55 : 0.85;
        p.x += p.vx * dt * energy;
        p.y += p.vy * dt * energy;

        // Gentle drift toward the exit on neg side when flowing
        if (state.flowing && p.chamber === 'neg') {
          p.x -= 12 * dt;
        }

        const minX = p.chamber === 'neg' ? BAT_X + 18 : sepX + 18;
        const maxX = p.chamber === 'neg' ? sepX - 18 : BAT_X + BAT_W - 18;
        const minY = BAT_Y + 20;
        const maxY = BAT_Y + BAT_H - 20;

        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        }
        if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }
        if (p.y < minY) {
          p.y = minY;
          p.vy = Math.abs(p.vy);
        }
        if (p.y > maxY) {
          p.y = maxY;
          p.vy = -Math.abs(p.vy);
        }
      }
    },

    render(ctx, state) {
      // Short terminal leads
      ctx.save();
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(BAT_X - 28, BAT_Y + BAT_H / 2);
      ctx.lineTo(BAT_X, BAT_Y + BAT_H / 2);
      ctx.moveTo(BAT_X + BAT_W + 14, BAT_Y + BAT_H / 2);
      ctx.lineTo(BAT_X + BAT_W + 40, BAT_Y + BAT_H / 2);
      ctx.stroke();
      ctx.restore();

      if (!this.crossSection) {
        Draw.drawSolidBattery(ctx, BAT_X, BAT_Y, BAT_W, BAT_H, {
          tapHint: '🔍 Tap battery for cross-section',
        });
        return;
      }

      // Cross-section view
      ctx.save();
      // Drop shadow
      Draw.roundRect(ctx, BAT_X + 5, BAT_Y + 6, BAT_W, BAT_H, 18);
      ctx.fillStyle = '#1e2430';
      ctx.fill();

      // Positive terminal nub
      Draw.roundRect(ctx, BAT_X + BAT_W - 4, BAT_Y + BAT_H * 0.3, 18, BAT_H * 0.4, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Interior cutaway casing
      Draw.roundRect(ctx, BAT_X, BAT_Y, BAT_W, BAT_H, 18);
      ctx.fillStyle = '#141c2b';
      ctx.fill();
      ctx.clip();

      const sepX = BAT_X + BAT_W * 0.5;
      // Negative chamber tint
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(BAT_X, BAT_Y, BAT_W * 0.5, BAT_H);

      // Positive chamber tint
      ctx.fillStyle = 'rgba(255, 89, 94, 0.12)';
      ctx.fillRect(sepX, BAT_Y, BAT_W * 0.5, BAT_H);

      // Separator membrane
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(sepX - 6, BAT_Y, 12, BAT_H);
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sepX - 6, BAT_Y, 12, BAT_H);

      // Chamber labels
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
      ctx.fillText('NEGATIVE CHAMBER', BAT_X + BAT_W * 0.25, BAT_Y + 18);
      ctx.fillStyle = 'rgba(254, 202, 202, 0.7)';
      ctx.fillText('POSITIVE CHAMBER', BAT_X + BAT_W * 0.75, BAT_Y + 18);

      // Draw electron particles
      for (const p of this.particles) {
        Draw.drawElectron(ctx, p.x, p.y, 5.5);
      }
      ctx.restore();

      // Outer chunky border
      ctx.save();
      Draw.roundRect(ctx, BAT_X, BAT_Y, BAT_W, BAT_H, 18);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      // Charge meter pill above battery
      const pct = Math.round(this.charge * 100);
      const barW = 200;
      const barX = BAT_X + BAT_W / 2 - barW / 2;
      const barY = BAT_Y - 46;
      Draw.roundRect(ctx, barX, barY, barW, 24, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e2430';
      ctx.stroke();

      if (pct > 0) {
        Draw.roundRect(ctx, barX + 3, barY + 3, ((barW - 6) * pct) / 100, 18, 9);
        ctx.fillStyle = pct > 30 ? '#10b981' : '#ff595e';
        ctx.fill();
      }
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.fillStyle = '#1e2430';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`CHARGE: ${pct}%`, barX + barW / 2, barY + 12.5);

      Draw.drawInspectPill(ctx, BAT_X + BAT_W / 2, BAT_Y + BAT_H + 26, 'Tap battery to close view');
      ctx.restore();
    },
  };

  window.CircuitDemos.BatteriesModule = BatteriesModule;
})();