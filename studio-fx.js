// DersPusula Studio - Canlı Arka Planlar, Odaklanma Ses Mikseri, Kronometre, 4 Oyun Motoru & Rozetler
window.DP_STUDIO = (function () {
  // ============================================================
  // 1. CANLI ARKA PLAN STÜDYOSU (Canvas - Hafif & iPad/Mobil Uyumlu)
  // ============================================================
  const BG_THEMES = [
    { id: "math", name: "Matematik Sembolleri", icon: "∑", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "stars", name: "Yıldızlı Uzay", icon: "✨", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "fireflies", name: "Ateş Böcekleri", icon: "🪲", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "rain", name: "Yağmur Damlaları", icon: "🌧️", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "sakura", name: "Kiraz Çiçekleri", icon: "🌸", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "neon", name: "Neon Izgara", icon: "🌐", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "minimal", name: "Minimal Sade", icon: "🌙", unlockText: "Herkese Açık", reqStreak: 0, reqXp: 0 },
    { id: "galaxy", name: "Galaksi Girdabı", icon: "🌌", unlockText: "3 Gün Seri veya 300 XP", reqStreak: 3, reqXp: 300 },
    { id: "matrix", name: "Matrix Akışı", icon: "💻", unlockText: "5 Gün Seri veya 600 XP", reqStreak: 5, reqXp: 600 },
    { id: "confetti", name: "Altın Parıltı", icon: "🏆", unlockText: "7 Gün Seri veya 1000 XP", reqStreak: 7, reqXp: 1000 }
  ];

  const bg = (function () {
    let canvas = null;
    let ctx = null;
    let rafId = null;
    let currentTheme = "math";
    let speed = 1;
    let density = 1;
    let particles = [];
    let matrixCols = [];
    let tick = 0;

    const MATH_SYMBOLS = ["π", "∑", "√", "∞", "Δ", "∫", "α", "β", "θ", "≠", "≈", "x²", "f(x)", "÷", "±", "%"];

    function isUnlocked(themeId, profile, unlockAll = false) {
      if (unlockAll || !profile || profile.role === "founder" || profile.role === "teacher") return true;
      const t = BG_THEMES.find((x) => x.id === themeId);
      if (!t || (t.reqStreak === 0 && t.reqXp === 0)) return true;
      return (Number(profile.streak_days) || 0) >= t.reqStreak || (Number(profile.xp_points) || 0) >= t.reqXp;
    }

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      seedParticles();
    }

    function seedParticles() {
      if (!canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const baseCount = Math.min(75, Math.max(24, Math.floor((w * h) / 22000)));
      const count = Math.max(10, Math.round(baseCount * density));
      particles = [];

      if (currentTheme === "matrix") {
        const cols = Math.floor(w / 22);
        matrixCols = Array.from({ length: cols }, () => Math.random() * -40);
        return;
      }

      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.7,
          vy: (Math.random() - 0.5) * 0.7,
          size: 12 + Math.random() * 18,
          r: 1.5 + Math.random() * 3.5,
          alpha: 0.18 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          angle: Math.random() * Math.PI * 2,
          dist: 30 + Math.random() * Math.min(w, h) * 0.52,
          sym: MATH_SYMBOLS[i % MATH_SYMBOLS.length],
          hue: [235, 270, 325, 195, 45][i % 5]
        });
      }
    }

    function draw() {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      tick += 0.015 * speed;

      if (currentTheme === "minimal") {
        ctx.clearRect(0, 0, w, h);
        rafId = requestAnimationFrame(draw);
        return;
      }

      if (currentTheme === "matrix") {
        ctx.fillStyle = "rgba(8, 12, 26, 0.14)";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(52, 211, 153, 0.55)";
        ctx.font = "14px monospace";
        const chars = "01∑π√∞Δ∫xyz";
        for (let i = 0; i < matrixCols.length; i++) {
          const text = chars[Math.floor(Math.random() * chars.length)];
          ctx.fillText(text, i * 22, matrixCols[i] * 20);
          if (matrixCols[i] * 20 > h && Math.random() > 0.975) matrixCols[i] = 0;
          matrixCols[i] += 0.45 * speed;
        }
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      if (currentTheme === "neon") {
        const horizon = h * 0.55;
        ctx.strokeStyle = "rgba(99, 102, 241, 0.22)";
        ctx.lineWidth = 1;
        for (let i = -12; i <= 12; i++) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + i * 32, horizon);
          ctx.lineTo(w / 2 + i * 190, h);
          ctx.stroke();
        }
        const offset = (tick * 45) % 40;
        for (let y = horizon; y < h; y += 28) {
          const yy = y + (offset * (y - horizon)) / (h - horizon);
          ctx.beginPath();
          ctx.moveTo(0, yy);
          ctx.lineTo(w, yy);
          ctx.stroke();
        }
        // Yüzen neon küreler
        particles.slice(0, 18).forEach((p) => {
          p.y -= 0.35 * speed;
          if (p.y < -10) p.y = horizon;
          ctx.fillStyle = `hsla(${p.hue}, 90%, 68%, ${p.alpha * 0.7})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
        rafId = requestAnimationFrame(draw);
        return;
      }

      if (currentTheme === "galaxy") {
        const cx = w / 2;
        const cy = h / 2;
        particles.forEach((p) => {
          p.angle += (0.004 + 60 / (p.dist * p.dist + 800)) * speed;
          const x = cx + Math.cos(p.angle) * p.dist;
          const y = cy + Math
