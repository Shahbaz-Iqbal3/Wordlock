// Confetti on a canvas plus a short synthesized chime. No audio or image files needed.
export function chime() {
  try {
    const ctx = new AudioContext(), t0 = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.11;
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 4 ? 1.1 : 0.45));
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.2);
    });
    setTimeout(() => ctx.close(), 2500);
  } catch {}
}

export function confetti(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!, dpr = window.devicePixelRatio || 1;
  const w = (canvas.width = innerWidth * dpr), h = (canvas.height = innerHeight * dpr);
  const colors = ["#0fae75", "#f5b50a", "#ef476f", "#4a63d8", "#22b8cf", "#f2641a"];
  const bits = Array.from({ length: 150 }, (_, i) => ({
    x: w / 2 + (Math.random() - .5) * w * .3, y: h * .35, vx: (Math.random() - .5) * 16 * dpr, vy: (-Math.random() * 15 - 6) * dpr,
    s: (6 + Math.random() * 7) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: colors[i % colors.length], round: i % 3 === 0,
  }));
  let raf = 0, start = performance.now();
  const frame = (now: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += .45 * dpr; b.vx *= .992; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.globalAlpha = Math.max(0, 1 - (now - start) / 4200);
      if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.s / 2, 0, 7); ctx.fill(); } else ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    }
    if (now - start < 4200) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
