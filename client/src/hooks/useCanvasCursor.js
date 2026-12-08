import { useEffect } from 'react';

const useCanvasCursor = () => {
  useEffect(() => {
    const canvas = document.getElementById('canvas');
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let currentWaveValue = 0;
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let lines = [];

    const config = {
      friction: 0.5,
      trails: 20,
      size: 50,
      dampening: 0.25,
      tension: 0.98,
    };

    function Wave(opts = {}) {
      this.phase = opts.phase || 0;
      this.offset = opts.offset || 0;
      this.frequency = opts.frequency || 0.001;
      this.amplitude = opts.amplitude || 1;
    }

    Wave.prototype.update = function () {
      this.phase += this.frequency;
      currentWaveValue = this.offset + Math.sin(this.phase) * this.amplitude;
      return currentWaveValue;
    };

    function Node() {
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
    }

    function Line(opts = {}) {
      this.spring = (opts.spring || 0.45) + 0.1 * Math.random() - 0.02;
      this.friction = config.friction + 0.01 * Math.random() - 0.002;
      this.nodes = [];
      for (let i = 0; i < config.size; i++) {
        const node = new Node();
        node.x = pos.x;
        node.y = pos.y;
        this.nodes.push(node);
      }
    }

    Line.prototype.update = function () {
      let spring = this.spring;
      let node = this.nodes[0];
      node.vx += (pos.x - node.x) * spring;
      node.vy += (pos.y - node.y) * spring;

      for (let i = 0; i < this.nodes.length; i++) {
        node = this.nodes[i];
        if (i > 0) {
          const prev = this.nodes[i - 1];
          node.vx += (prev.x - node.x) * spring;
          node.vy += (prev.y - node.y) * spring;
          node.vx += prev.vx * config.dampening;
          node.vy += prev.vy * config.dampening;
        }
        node.vx *= this.friction;
        node.vy *= this.friction;
        node.x += node.vx;
        node.y += node.vy;
        spring *= config.tension;
      }
    };

    Line.prototype.draw = function () {
      let x = this.nodes[0].x;
      let y = this.nodes[0].y;
      ctx.beginPath();
      ctx.moveTo(x, y);

      let i = 1;
      for (; i < this.nodes.length - 2; i++) {
        const curr = this.nodes[i];
        const next = this.nodes[i + 1];
        x = 0.5 * (curr.x + next.x);
        y = 0.5 * (curr.y + next.y);
        ctx.quadraticCurveTo(curr.x, curr.y, x, y);
      }

      const curr = this.nodes[i];
      const next = this.nodes[i + 1];
      ctx.quadraticCurveTo(curr.x, curr.y, next.x, next.y);
      ctx.stroke();
      ctx.closePath();
    };

    const wave = new Wave({
      phase: Math.random() * 2 * Math.PI,
      amplitude: 85,
      frequency: 0.0015,
      offset: 285,
    });

    ctx.running = true;
    let rafId = null;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const updatePointer = (e) => {
      if (e.touches && e.touches.length > 0) {
        pos.x = e.touches[0].clientX;
        pos.y = e.touches[0].clientY;
      } else {
        pos.x = e.clientX;
        pos.y = e.clientY;
      }
    };

    const render = () => {
      if (!ctx.running) return;
      const hue = Math.round(wave.update());
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw crisp glowing pointer symbol at cursor position
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue}, 85%, 60%, 0.9)`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${hue}, 85%, 60%, 0.45)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw flowing ribbon trails
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `hsla(${hue}, 70%, 55%, 0.22)`;
      ctx.lineWidth = 1.25;

      for (let i = 0; i < lines.length; i++) {
        lines[i].update();
        lines[i].draw();
      }
      rafId = window.requestAnimationFrame(render);
    };

    const startTrails = (e) => {
      lines = [];
      for (let i = 0; i < config.trails; i++) {
        lines.push(new Line({ spring: 0.4 + (i / config.trails) * 0.025 }));
      }
      document.removeEventListener('mousemove', startTrails);
      document.removeEventListener('touchstart', startTrails);
      document.addEventListener('mousemove', updatePointer);
      document.addEventListener('touchmove', updatePointer, { passive: true });
      document.addEventListener('touchstart', updatePointer, { passive: true });
      updatePointer(e);
      render();
    };

    const onFocus = () => {
      if (!ctx.running) {
        ctx.running = true;
        render();
      }
    };

    resizeCanvas();
    document.addEventListener('mousemove', startTrails);
    document.addEventListener('touchstart', startTrails, { passive: true });
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('focus', onFocus);

    return () => {
      ctx.running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('mousemove', startTrails);
      document.removeEventListener('touchstart', startTrails);
      document.removeEventListener('mousemove', updatePointer);
      document.removeEventListener('touchmove', updatePointer);
      document.removeEventListener('touchstart', updatePointer);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('focus', onFocus);
    };
  }, []);
};

export default useCanvasCursor;
