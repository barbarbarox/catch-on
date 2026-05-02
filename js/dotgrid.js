// catch on - Interactive DotGrid (Vanilla JS Canvas)
(function () {
  'use strict';

  function hexToRgb(hex) {
    const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (!m) return { r: 0, g: 0, b: 0 };
    return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
  }

  function throttle(func, limit) {
    let lastCall = 0;
    return function (...args) {
      const now = performance.now();
      if (now - lastCall >= limit) { lastCall = now; func.apply(this, args); }
    };
  }

  // Ease out elastic
  function easeOutElastic(t) {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1
      : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }

  class DotGrid {
    constructor(container, opts = {}) {
      this.container = container;
      this.opts = Object.assign({
        dotSize: 5,
        gap: 18,
        baseColor: '#2a1a4a',
        activeColor: '#7C3AED',
        glowColor: '#a855f7',
        proximity: 150,
        shockRadius: 280,
        shockStrength: 8,
        maxPush: 22,
        returnSpeed: 0.07,
        friction: 0.84,
        maxSpeed: 5000,
        speedTrigger: 60,
        scaleBoost: 2.8,   // how much dots grow near cursor
      }, opts);

      this.canvas = document.createElement('canvas');
      this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
      this.container.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');

      this.dots = [];
      this.ripples = [];
      this.pointer = { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, lastTime: 0, lastX: 0, lastY: 0 };
      this.baseRgb   = hexToRgb(this.opts.baseColor);
      this.activeRgb = hexToRgb(this.opts.activeColor);
      this.dpr = window.devicePixelRatio || 1;

      this.buildGrid();
      this.bindEvents();
      this.loop();
    }

    buildGrid() {
      const { width, height } = this.container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.dpr = dpr;
      this.canvas.width  = width * dpr;
      this.canvas.height = height * dpr;
      this.canvas.style.width  = width + 'px';
      this.canvas.style.height = height + 'px';
      this.ctx.scale(dpr, dpr);
      this.w = width;
      this.h = height;

      const { dotSize, gap } = this.opts;
      const cell = dotSize + gap;
      const cols = Math.floor((width + gap) / cell);
      const rows = Math.floor((height + gap) / cell);
      const gridW = cell * cols - gap;
      const gridH = cell * rows - gap;
      const startX = (width - gridW) / 2 + dotSize / 2;
      const startY = (height - gridH) / 2 + dotSize / 2;

      this.dots = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          this.dots.push({
            cx: startX + x * cell,
            cy: startY + y * cell,
            ox: 0, oy: 0,
            vx: 0, vy: 0,
            glow: 0,   // 0-1 glow intensity
            scale: 1,  // current rendered size multiplier
          });
        }
      }
    }

    bindEvents() {
      const onMove = (e) => {
        const now = performance.now();
        const pr = this.pointer;
        const dt = pr.lastTime ? now - pr.lastTime : 16;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const dx = clientX - pr.lastX;
        const dy = clientY - pr.lastY;
        let vx = (dx / dt) * 1000;
        let vy = (dy / dt) * 1000;
        let speed = Math.hypot(vx, vy);
        if (speed > this.opts.maxSpeed) {
          const sc = this.opts.maxSpeed / speed;
          vx *= sc; vy *= sc; speed = this.opts.maxSpeed;
        }
        pr.lastTime = now; pr.lastX = clientX; pr.lastY = clientY;
        pr.vx = vx; pr.vy = vy; pr.speed = speed;

        const rect = this.canvas.getBoundingClientRect();
        pr.x = clientX - rect.left;
        pr.y = clientY - rect.top;

        // Push dots when moving fast
        if (speed > this.opts.speedTrigger) {
          const { proximity, maxPush } = this.opts;
          for (const dot of this.dots) {
            const dist = Math.hypot(dot.cx - pr.x, dot.cy - pr.y);
            if (dist < proximity) {
              const falloff = 1 - dist / proximity;
              const strength = falloff * falloff * 0.18;
              dot.vx += (vx * strength + (dot.cx - pr.x) * falloff * 0.4);
              dot.vy += (vy * strength + (dot.cy - pr.y) * falloff * 0.4);
              // Cap
              const spd = Math.hypot(dot.vx, dot.vy);
              if (spd > maxPush * 60) { dot.vx = dot.vx / spd * maxPush * 60; dot.vy = dot.vy / spd * maxPush * 60; }
            }
          }
        }
      };

      const onClick = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        // Ripple
        this.ripples.push({ x: cx, y: cy, r: 0, maxR: this.opts.shockRadius * 1.4, alpha: 1, t: 0 });
        // Shock dots
        for (const dot of this.dots) {
          const dist = Math.hypot(dot.cx - cx, dot.cy - cy);
          if (dist < this.opts.shockRadius) {
            const falloff = Math.max(0, 1 - dist / this.opts.shockRadius);
            const strength = Math.pow(falloff, 1.5) * this.opts.shockStrength;
            dot.vx += (dot.cx - cx) / (dist || 1) * strength * 60;
            dot.vy += (dot.cy - cy) / (dist || 1) * strength * 60;
            dot.glow = Math.max(dot.glow, falloff);
          }
        }
      };

      const throttledMove = throttle(onMove, 14);
      window.addEventListener('mousemove', throttledMove, { passive: true });
      window.addEventListener('touchmove', throttledMove, { passive: true });
      window.addEventListener('click', onClick);

      const ro = new ResizeObserver(() => {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset before rebuild
        this.buildGrid();
      });
      ro.observe(this.container);
    }

    loop() {
      const { proximity, friction, returnSpeed, dotSize, scaleBoost } = this.opts;
      const proxSq = proximity * proximity;
      const dt = 1 / 60;

      const draw = () => {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.w, this.h);

        const { x: px, y: py } = this.pointer;

        // Draw ripples
        for (let i = this.ripples.length - 1; i >= 0; i--) {
          const rp = this.ripples[i];
          rp.t += dt * 1.8;
          rp.r = rp.maxR * easeOutElastic(Math.min(rp.t, 1));
          rp.alpha = Math.max(0, 1 - rp.t * 0.9);
          if (rp.alpha <= 0) { this.ripples.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(168,85,247,${rp.alpha * 0.35})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          // Second ring
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(124,58,237,${rp.alpha * 0.2})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        for (const dot of this.dots) {
          // Physics
          dot.vx *= friction;
          dot.vy *= friction;
          dot.ox += dot.vx * dt;
          dot.oy += dot.vy * dt;
          // Clamp offset
          const maxOff = dotSize * 3.5;
          dot.ox = Math.max(-maxOff, Math.min(maxOff, dot.ox));
          dot.oy = Math.max(-maxOff, Math.min(maxOff, dot.oy));
          // Return spring
          dot.ox += (0 - dot.ox) * returnSpeed;
          dot.oy += (0 - dot.oy) * returnSpeed;
          // Decay glow
          dot.glow = Math.max(0, dot.glow - dt * 1.2);

          const ox = dot.cx + dot.ox;
          const oy = dot.cy + dot.oy;
          const dx = dot.cx - px;
          const dy = dot.cy - py;
          const dsq = dx * dx + dy * dy;

          let t = 0;
          if (dsq <= proxSq) {
            t = 1 - Math.sqrt(dsq) / proximity;
          }

          // Combine hover proximity + residual glow
          const effective = Math.max(t, dot.glow * 0.6);

          // Dot radius with scale boost
          const radius = (dotSize / 2) * (1 + (scaleBoost - 1) * effective);

          // Color interpolation: base → vivid active with extra saturation boost
          const br = this.baseRgb, ar = this.activeRgb;
          const r = Math.round(br.r + (ar.r - br.r) * effective);
          const g = Math.round(br.g + (ar.g - br.g) * effective);
          const b = Math.round(br.b + (ar.b - br.b) * effective);

          ctx.save();
          ctx.translate(ox, oy);

          if (effective > 0.05) {
            // Glow shadow
            const glowAlpha = Math.pow(effective, 0.7);
            ctx.shadowBlur  = radius * 5 * glowAlpha;
            ctx.shadowColor = `rgba(${ar.r},${ar.g},${ar.b},${glowAlpha * 0.9})`;

            // Outer soft halo for very close dots
            if (effective > 0.4) {
              const haloGrad = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 3.5);
              haloGrad.addColorStop(0, `rgba(${ar.r},${ar.g},${ar.b},${effective * 0.25})`);
              haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.beginPath();
              ctx.arc(0, 0, radius * 3.5, 0, Math.PI * 2);
              ctx.fillStyle = haloGrad;
              ctx.fill();
              ctx.shadowBlur = 0;
            }
          }

          // Main dot
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fill();

          ctx.restore();
        }

        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    }
  }

  // Auto-init all .dot-grid-bg elements
  function initDotGrids() {
    document.querySelectorAll('.dot-grid-bg').forEach(el => {
      el.style.position = 'relative';
      new DotGrid(el, {
        dotSize:       parseFloat(el.dataset.dotSize)       || 5,
        gap:           parseFloat(el.dataset.gap)           || 18,
        baseColor:     el.dataset.baseColor                 || '#2a1a4a',
        activeColor:   el.dataset.activeColor               || '#7C3AED',
        proximity:     parseFloat(el.dataset.proximity)     || 150,
        shockRadius:   parseFloat(el.dataset.shockRadius)   || 280,
        shockStrength: parseFloat(el.dataset.shockStrength) || 8,
        scaleBoost:    parseFloat(el.dataset.scaleBoost)    || 2.8,
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDotGrids);
  } else {
    initDotGrids();
  }

  window.DotGrid = DotGrid;
})();
