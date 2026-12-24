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
          const y = cy + Math.sin(p.angle) * p.dist * 0.62;
          ctx.fillStyle = `hsla(${(p.hue + tick * 15) % 360}, 85%, 72%, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, p.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        });
        rafId = requestAnimationFrame(draw);
        return;
      }

      particles.forEach((p) => {
        if (currentTheme === "math") {
          p.y -= (0.32 + p.r * 0.08) * speed;
          p.x += Math.sin(tick + p.phase) * 0.35 * speed;
          if (p.y < -30) { p.y = h + 20; p.x = Math.random() * w; }
          ctx.fillStyle = `hsla(${p.hue}, 82%, 76%, ${p.alpha * 0.52})`;
          ctx.font = `600 ${Math.round(p.size)}px system-ui, sans-serif`;
          ctx.fillText(p.sym, p.x, p.y);
        } else if (currentTheme === "stars") {
          p.y += 0.15 * speed;
          if (p.y > h) p.y = 0;
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(tick * 1.6 + p.phase));
          ctx.fillStyle = `rgba(226, 232, 255, ${tw * 0.8})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else if (currentTheme === "fireflies") {
          p.x += Math.cos(tick + p.phase) * 0.65 * speed;
          p.y += Math.sin(tick * 0.9 + p.phase) * 0.55 * speed;
          if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
          const glow = 0.25 + 0.75 * Math.abs(Math.sin(tick * 2 + p.phase));
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.5);
          grad.addColorStop(0, `rgba(250, 204, 21, ${glow * 0.9})`);
          grad.addColorStop(1, "rgba(250, 204, 21, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (currentTheme === "rain") {
          p.y += (5.5 + p.r) * speed;
          p.x -= 0.7 * speed;
          if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 60); }
          ctx.strokeStyle = `rgba(125, 211, 252, ${p.alpha * 0.55})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 3, p.y + 15);
          ctx.stroke();
        } else if (currentTheme === "sakura") {
          p.y += (0.8 + p.r * 0.15) * speed;
          p.x += Math.sin(tick * 1.2 + p.phase) * 0.85 * speed;
          p.angle += 0.02 * speed;
          if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = `rgba(249, 168, 212, ${p.alpha * 0.75})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 2.2, p.r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (currentTheme === "confetti") {
          p.y += (0.9 + p.r * 0.2) * speed;
          p.x += Math.sin(tick + p.phase) * 0.6 * speed;
          p.angle += 0.04 * speed;
          if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = `hsla(${42 + (p.hue % 20)}, 95%, 64%, ${p.alpha * 0.85})`;
          ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2.2, p.r);
          ctx.restore();
        }
      });

      rafId = requestAnimationFrame(draw);
    }

    function init(canvasEl, initialTheme = "math") {
      canvas = canvasEl;
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      currentTheme = initialTheme || "math";
      resize();
      window.addEventListener("resize", resize);
      if (rafId) cancelAnimationFrame(rafId);
      draw();
    }

    function setTheme(themeId) {
      currentTheme = themeId || "math";
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      seedParticles();
    }

    function setOptions(opts = {}) {
      if (typeof opts.speed === "number") speed = opts.speed;
      if (typeof opts.density === "number") {
        density = opts.density;
        seedParticles();
      }
    }

    return { THEMES: BG_THEMES, init, setTheme, setOptions, isUnlocked, getTheme: () => currentTheme };
  })();

  // ============================================================
  // 2. ODAKLANMA SES MİKSERİ (Web Audio API - Sıfır Kırık Link, iPad Uyumlu)
  // ============================================================
  const audio = (function () {
    let ac = null;
    const channels = {}; // { key: { gain, nodes[] } }
    const volumes = { brown: 0, pink: 0, rain: 0, fire: 0, alpha: 0, beta: 0 };

    const TRACKS = [
      { id: "brown", name: "Kahverengi Gürültü", desc: "Derin odak & zihin sakinleştirici", icon: "🤎" },
      { id: "pink", name: "Pembe Gürültü", desc: "Dengeli yumuşak çalışma sesi", icon: "🌸" },
      { id: "rain", name: "Yağmur Ambiyansı", desc: "Pencereye vuran hafif yağmur", icon: "🌧️" },
      { id: "fire", name: "Sıcak Şömine", desc: "Kütüphane & şömine uğultusu", icon: "🔥" },
      { id: "alpha", name: "Alfa Dalgaları (10Hz)", desc: "Rahat odaklanma (Kulaklık önerilir)", icon: "🧠" },
      { id: "beta", name: "Beta Dalgaları (16Hz)", desc: "Aktif soru & problem çözme", icon: "⚡" }
    ];

    function ensureContext() {
      if (!ac) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ac = new AudioCtx();
      }
      if (ac.state === "suspended") ac.resume().catch(() => {});
      return ac;
    }

    function createNoiseBuffer(ctx, type) {
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      if (type === "brown") {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          out[i] = (last + 0.02 * white) / 1.02;
          last = out[i];
          out[i] *= 3.2;
        }
      } else if (type === "pink") {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
          b6 = w * 0.115926;
        }
      } else {
        for (let i = 0; i < len; i++) out[i] = (Math.random() * 2 - 1) * 0.5;
      }
      return buf;
    }

    function startChannel(id) {
      const ctx = ensureContext();
      if (!ctx || channels[id]) return;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      const nodes = [];

      if (id === "brown" || id === "pink") {
        const src = ctx.createBufferSource();
        src.buffer = createNoiseBuffer(ctx, id);
        src.loop = true;
        src.connect(gain);
        src.start();
        nodes.push(src);
      } else if (id === "rain") {
        const src = ctx.createBufferSource();
        src.buffer = createNoiseBuffer(ctx, "pink");
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1150;
        bp.Q.value = 0.7;
        src.connect(bp);
        bp.connect(gain);
        src.start();
        nodes.push(src, bp);
      } else if (id === "fire") {
        const src = ctx.createBufferSource();
        src.buffer = createNoiseBuffer(ctx, "brown");
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 260;
        src.connect(lp);
        lp.connect(gain);
        src.start();
        nodes.push(src, lp);
      } else if (id === "alpha" || id === "beta") {
        const baseFreq = id === "alpha" ? 200 : 220;
        const diff = id === "alpha" ? 10 : 16;
        const oscL = ctx.createOscillator();
        const oscR = ctx.createOscillator();
        oscL.type = "sine";
        oscR.type = "sine";
        oscL.frequency.value = baseFreq;
        oscR.frequency.value = baseFreq + diff;

        const merger = ctx.createChannelMerger(2);
        oscL.connect(merger, 0, 0);
        oscR.connect(merger, 0, 1);
        merger.connect(gain);
        oscL.start();
        oscR.start();
        nodes.push(oscL, oscR, merger);
      }

      channels[id] = { gain, nodes };
    }

    function setVolume(id, val) {
      const v = Math.max(0, Math.min(1, Number(val) || 0));
      volumes[id] = v;
      if (v > 0 && !channels[id]) startChannel(id);
      const ctx = ensureContext();
      if (channels[id] && ctx) {
        const scale = id === "alpha" || id === "beta" ? 0.14 : 0.45;
        channels[id].gain.gain.setTargetAtTime(v * scale, ctx.currentTime, 0.08);
      }
    }

    function stopAll() {
      Object.keys(volumes).forEach((k) => setVolume(k, 0));
    }

    function applyPreset(name) {
      stopAll();
      if (name === "deep") { setVolume("brown", 0.55); setVolume("alpha", 0.35); }
      else if (name === "rainy") { setVolume("rain", 0.65); setVolume("fire", 0.35); }
      else if (name === "exam") { setVolume("pink", 0.35); setVolume("beta", 0.4); }
    }

    function playChime() {
      const ctx = ensureContext();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.001, now + i * 0.11);
          g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.11 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.45);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + i * 0.11);
          osc.stop(now + i * 0.11 + 0.48);
        });
      } catch (_) {}
    }

    return {
      TRACKS,
      setVolume,
      stopAll,
      applyPreset,
      playChime,
      getVolumes: () => ({ ...volumes }),
      isAnyPlaying: () => Object.values(volumes).some((v) => v > 0.01)
    };
  })();

  // ============================================================
  // 3. POMODORO & SINAV KRONOMETRESİ
  // ============================================================
  const timer = (function () {
    const PRESETS = [
      { id: "pomo25", label: "Pomodoro (25 dk)", minutes: 25 },
      { id: "pomo50", label: "Derin Odak (50 dk)", minutes: 50 },
      { id: "break5", label: "Kısa Mola (5 dk)", minutes: 5 },
      { id: "lgs_soz", label: "LGS Sözel (75 dk)", minutes: 75 },
      { id: "lgs_say", label: "LGS Sayısal (80 dk)", minutes: 80 },
      { id: "tyt", label: "TYT Deneme (165 dk)", minutes: 165 },
      { id: "ayt", label: "AYT Deneme (180 dk)", minutes: 180 }
    ];

    let totalSec = 25 * 60;
    let remainingSec = 25 * 60;
    let currentPreset = PRESETS[0];
    let intervalId = null;
    let running = false;
    let listeners = { tick: null, complete: null };

    function format(sec) {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      const pad = (n) => String(n).padStart(2, "0");
      return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
    }

    function emitTick() {
      if (typeof listeners.tick === "function") {
        listeners.tick({
          formatted: format(remainingSec),
          remainingSec,
          totalSec,
          running,
          preset: currentPreset,
          percent: Math.round(((totalSec - remainingSec) / Math.max(1, totalSec)) * 100)
        });
      }
    }

    function selectPreset(id) {
      pause();
      const found = PRESETS.find((p) => p.id === id) || PRESETS[0];
      currentPreset = found;
      totalSec = found.minutes * 60;
      remainingSec = totalSec;
      emitTick();
    }

    function start() {
      if (running) return;
      running = true;
      emitTick();
      intervalId = setInterval(() => {
        remainingSec--;
        if (remainingSec <= 0) {
          remainingSec = 0;
          pause();
          audio.playChime();
          if (typeof listeners.complete === "function") {
            listeners.complete(currentPreset.minutes, currentPreset.label, currentPreset.id !== "break5");
          }
        }
        emitTick();
      }, 1000);
    }

    function pause() {
      running = false;
      if (intervalId) { clearInterval(intervalId); intervalId = null; }
      emitTick();
    }

    function reset() {
      pause();
      remainingSec = totalSec;
      emitTick();
    }

    function on(event, cb) {
      listeners[event] = cb;
      if (event === "tick") emitTick();
    }

    return { PRESETS, selectPreset, start, pause, reset, on, isRunning: () => running };
  })();

  // ============================================================
  // 4. 4 FARKLI İNTERAKTİF MİNİ OYUN MOTORU
  // ============================================================
  const games = (function () {
    let activeCleanup = null;

    function esc(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function stopCurrent() {
      if (typeof activeCleanup === "function") {
        activeCleanup();
        activeCleanup = null;
      }
    }

    function render(container, gameType, items, meta, onFinish) {
      stopCurrent();
      if (!container) return;
      if (!Array.isArray(items) || !items.length) {
        container.innerHTML = `<div class="p-6 text-center text-slate-300">Oyun içeriği yüklenemedi. Tekrar dene!</div>`;
        return;
      }

      if (gameType === "quiz") runQuiz(container, items, meta, onFinish);
      else if (gameType === "tf") runTrueFalse(container, items, meta, onFinish);
      else if (gameType === "match") runMatch(container, items, meta, onFinish);
      else runMemory(container, items, meta, onFinish);
    }

    function finishScreen(container, score, total, meta, onFinish, extraText = "") {
      const ratio = total > 0 ? score / total : 1;
      const xp = Math.max(15, Math.round(score * 15 + (ratio >= 0.8 ? 25 : 0)));
      audio.playChime();
      container.innerHTML = `
        <div style="text-align:center;padding:28px 16px;">
          <div style="font-size:52px;margin-bottom:8px;">${ratio >= 0.8 ? "🏆" : ratio >= 0.5 ? "🌟" : "💪"}</div>
          <h3 style="font-size:22px;font-weight:800;margin-bottom:6px;">Oyun Tamamlandı!</h3>
          <p style="opacity:.82;margin-bottom:14px;">${esc(meta.subject)} · ${esc(meta.topic)}</p>
          <div style="display:inline-flex;gap:14px;background:rgba(255,255,255,.07);padding:12px 22px;border-radius:16px;margin-bottom:16px;">
            <div><div style="font-size:22px;font-weight:800;color:#34d399;">${score}/${total}</div><div style="font-size:12px;opacity:.7;">Skor</div></div>
            <div style="width:1px;background:rgba(255,255,255,.15);"></div>
            <div><div style="font-size:22px;font-weight:800;color:#fbbf24;">+${xp} XP</div><div style="font-size:12px;opacity:.7;">Kazanılan</div></div>
          </div>
          ${extraText ? `<p style="font-size:13px;opacity:.8;margin-bottom:14px;">${esc(extraText)}</p>` : ""}
        </div>`;
      if (typeof onFinish === "function") onFinish({ score, total, xp });
    }

    // OYUN 1: ZAMANA KARŞI QUİZ
    function runQuiz(container, items, meta, onFinish) {
      let idx = 0, score = 0, timeLeft = 20, timerId = null, locked = false;
      activeCleanup = () => { if (timerId) clearInterval(timerId); };

      function drawQ() {
        if (idx >= items.length) {
          stopCurrent();
          return finishScreen(container, score, items.length, meta, onFinish);
        }
        locked = false;
        timeLeft = 20;
        const q = items[idx];
        container.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:13px;">
            <span>Soru <b>${idx + 1}/${items.length}</b></span>
            <span id="dp-q-timer" style="color:#fbbf24;font-weight:700;">⏱ 20 sn</span>
            <span>Skor: <b style="color:#34d399;">${score}</b></span>
          </div>
          <div style="height:6px;background:rgba(255,255,255,.1);border-radius:99px;overflow:hidden;margin-bottom:16px;">
            <div id="dp-q-bar" style="height:100%;width:100%;background:linear-gradient(90deg,#6366f1,#ec4899);transition:width 1s linear;"></div>
          </div>
          <div style="font-size:16px;font-weight:700;line-height:1.5;margin-bottom:16px;">${esc(q.q)}</div>
          <div id="dp-q-opts" style="display:grid;gap:10px;">
            ${(q.options || []).map((o, i) => `
              <button data-opt="${i}" style="text-align:left;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#fff;cursor:pointer;font-size:14px;transition:.2s;">
                <b>${String.fromCharCode(65 + i)})</b> ${esc(o)}
              </button>`).join("")}
          </div>
          <div id="dp-q-exp" style="margin-top:14px;display:none;padding:12px;border-radius:12px;background:rgba(99,102,241,.18);font-size:13px;line-height:1.45;"></div>`;

        if (timerId) clearInterval(timerId);
        timerId = setInterval(() => {
          timeLeft--;
          const tEl = container.querySelector("#dp-q-timer");
          const bEl = container.querySelector("#dp-q-bar");
          if (tEl) tEl.textContent = `⏱ ${timeLeft} sn`;
          if (bEl) bEl.style.width = `${(timeLeft / 20) * 100}%`;
          if (timeLeft <= 0) handlePick(-1);
        }, 1000);

        container.querySelectorAll("[data-opt]").forEach((btn) => {
          btn.onclick = () => handlePick(Number(btn.dataset.opt));
        });
      }

      function handlePick(choice) {
        if (locked) return;
        locked = true;
        if (timerId) clearInterval(timerId);
        const q = items[idx];
        const correct = Number(q.answer);
        if (choice === correct) score++;

        container.querySelectorAll("[data-opt]").forEach((btn) => {
          const i = Number(btn.dataset.opt);
          btn.disabled = true;
          if (i === correct) {
            btn.style.background = "rgba(16,185,129,.35)";
            btn.style.borderColor = "#34d399";
          } else if (i === choice) {
            btn.style.background = "rgba(239,68,68,.35)";
            btn.style.borderColor = "#f87171";
          }
        });

        const exp = container.querySelector("#dp-q-exp");
        if (exp) {
          exp.style.display = "block";
          exp.innerHTML = `<b>${choice === correct ? "✅ Harika!" : choice === -1 ? "⏱ Süre doldu!" : "❌ Yanlış!"}</b> ${esc(q.exp || "")}
            <div style="margin-top:10px;"><button id="dp-q-next" style="padding:8px 16px;border-radius:10px;border:none;background:#6366f1;color:#fff;font-weight:700;cursor:pointer;">Sonraki Soru →</button></div>`;
          exp.querySelector("#dp-q-next").onclick = () => { idx++; drawQ(); };
        }
      }

      drawQ();
    }

    // OYUN 2: DOĞRU - YANLIŞ YAĞMURU
    function runTrueFalse(container, items, meta, onFinish) {
      let idx = 0, score = 0, combo = 0, locked = false;

      function drawTF() {
        if (idx >= items.length) return finishScreen(container, score, items.length, meta, onFinish);
        locked = false;
        const item = items[idx];
        container.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:14px;">
            <span>İfade <b>${idx + 1}/${items.length}</b></span>
            <span style="color:#fbbf24;">🔥 Seri: ${combo}</span>
            <span>Doğru: <b style="color:#34d399;">${score}</b></span>
          </div>
          <div style="padding:22px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);text-align:center;font-size:16px;font-weight:600;line-height:1.55;margin-bottom:16px;">
            "${esc(item.statement)}"
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <button id="dp-tf-t" style="padding:14px;border-radius:14px;border:none;background:linear-gradient(135deg,#059669,#10b981);color:#fff;font-weight:800;font-size:15px;cursor:pointer;">✅ DOĞRU</button>
            <button id="dp-tf-f" style="padding:14px;border-radius:14px;border:none;background:linear-gradient(135deg,#dc2626,#ef4444);color:#fff;font-weight:800;font-size:15px;cursor:pointer;">❌ YANLIŞ</button>
          </div>
          <div id="dp-tf-res" style="display:none;margin-top:14px;padding:12px;border-radius:12px;background:rgba(99,102,241,.2);font-size:13px;"></div>`;

        const pick = (val) => {
          if (locked) return;
          locked = true;
          const ok = Boolean(val) === Boolean(item.isTrue);
          if (ok) { score++; combo++; } else combo = 0;
          const res = container.querySelector("#dp-tf-res");
          res.style.display = "block";
          res.innerHTML = `<b>${ok ? "✅ Doğru bildin!" : "❌ Dikkat!"}</b> ${esc(item.exp || "")}
            <div style="margin-top:10px;"><button id="dp-tf-next" style="padding:8px 16px;border-radius:10px;border:none;background:#6366f1;color:#fff;font-weight:700;cursor:pointer;">Devam →</button></div>`;
          res.querySelector("#dp-tf-next").onclick = () => { idx++; drawTF(); };
        };

        container.querySelector("#dp-tf-t").onclick = () => pick(true);
        container.querySelector("#dp-tf-f").onclick = () => pick(false);
      }

      drawTF();
    }

    // OYUN 3: KAVRAM - FORMÜL EŞLEŞTİRME
    function runMatch(container, items, meta, onFinish) {
      const pairs = items.slice(0, 6);
      const leftList = pairs.map((p, i) => ({ id: i, text: p.left }));
      const rightList = pairs.map((p, i) => ({ id: i, text: p.right })).sort(() => Math.random() - 0.5);
      let selLeft = null, matched = new Set(), mistakes = 0;

      function drawM() {
        if (matched.size === pairs.length) {
          const score = Math.max(1, pairs.length - Math.floor(mistakes / 2));
          return finishScreen(container, score, pairs.length, meta, onFinish, `Toplam hatalı deneme: ${mistakes}`);
        }
        container.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:12px;">
            <span>Eşleştirilen: <b style="color:#34d399;">${matched.size}/${pairs.length}</b></span>
            <span>Önce soldan, sonra sağdan seç</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div style="display:grid;gap:8px;">
              ${leftList.map((l) => {
                const done = matched.has(l.id);
                const active = selLeft === l.id;
                return `<button data-l="${l.id}" ${done ? "disabled" : ""} style="padding:11px;border-radius:12px;border:2px solid ${done ? "#10b981" : active ? "#ec4899" : "rgba(255,255,255,.15)"};background:${done ? "rgba(16,185,129,.22)" : active ? "rgba(236,72,153,.28)" : "rgba(255,255,255,.06)"};color:#fff;font-size:13px;cursor:pointer;text-align:left;">${esc(l.text)}</button>`;
              }).join("")}
            </div>
            <div style="display:grid;gap:8px;">
              ${rightList.map((r) => {
                const done = matched.has(r.id);
                return `<button data-r="${r.id}" ${done ? "disabled" : ""} style="padding:11px;border-radius:12px;border:2px solid ${done ? "#10b981" : "rgba(255,255,255,.15)"};background:${done ? "rgba(16,185,129,.22)" : "rgba(255,255,255,.06)"};color:#fff;font-size:13px;cursor:pointer;text-align:left;">${esc(r.text)}</button>`;
              }).join("")}
            </div>
          </div>`;

        container.querySelectorAll("[data-l]").forEach((b) => {
          b.onclick = () => { selLeft = Number(b.dataset.l); drawM(); };
        });
        container.querySelectorAll("[data-r]").forEach((b) => {
          b.onclick = () => {
            if (selLeft === null) return;
            const rid = Number(b.dataset.r);
            if (rid === selLeft) {
              matched.add(rid);
              selLeft = null;
              drawM();
            } else {
              mistakes++;
              b.style.borderColor = "#ef4444";
              b.style.background = "rgba(239,68,68,.3)";
              setTimeout(() => { selLeft = null; drawM(); }, 450);
            }
          };
        });
      }

      drawM();
    }

    // OYUN 4: HAFIZA KARTLARI
    function runMemory(container, items, meta, onFinish) {
      const pairs = items.slice(0, 6);
      const deck = [];
      pairs.forEach((p, i) => {
        deck.push({ uid: `a${i}`, pairId: i, text: p.front || p.left || "?" });
        deck.push({ uid: `b${i}`, pairId: i, text: p.back || p.right || "?" });
      });
      deck.sort(() => Math.random() - 0.5);

      let flipped = [];
      let solved = new Set();
      let moves = 0;
      let busy = false;

      function drawMem() {
        if (solved.size === pairs.length) {
          const score = Math.max(2, pairs.length - Math.max(0, Math.floor((moves - pairs.length) / 3)));
          return finishScreen(container, score, pairs.length, meta, onFinish, `Toplam hamle: ${moves}`);
        }
        container.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:12px;">
            <span>Eşleşen Çift: <b style="color:#34d399;">${solved.size}/${pairs.length}</b></span>
            <span>Hamle: <b>${moves}</b></span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;">
            ${deck.map((c, idx) => {
              const isOpen = solved.has(c.pairId) || flipped.includes(idx);
              const isDone = solved.has(c.pairId);
              return `<button data-card="${idx}" style="min-height:84px;padding:10px;border-radius:14px;border:1px solid ${isDone ? "#34d399" : isOpen ? "#a855f7" : "rgba(255,255,255,.15)"};background:${isDone ? "rgba(16,185,129,.22)" : isOpen ? "rgba(168,85,247,.26)" : "rgba(255,255,255,.07)"};color:#fff;font-size:12px;font-weight:600;cursor:pointer;line-height:1.35;">
                ${isOpen ? esc(c.text) : "🃏 ?"}
              </button>`;
            }).join("")}
          </div>`;

        container.querySelectorAll("[data-card]").forEach((btn) => {
          btn.onclick = () => {
            if (busy) return;
            const i = Number(btn.dataset.card);
            if (flipped.includes(i) || solved.has(deck[i].pairId)) return;
            flipped.push(i);
            drawMem();
            if (flipped.length === 2) {
              moves++;
              busy = true;
              const [a, b] = flipped;
              if (deck[a].pairId === deck[b].pairId) {
                solved.add(deck[a].pairId);
                flipped = [];
                busy = false;
                setTimeout(drawMem, 320);
              } else {
                setTimeout(() => { flipped = []; busy = false; drawMem(); }, 850);
              }
            }
          };
        });
      }

      drawMem();
    }

    return { render, stopCurrent };
  })();

  // ============================================================
  // 5. KİŞİSEL ROZET VİTRİNİ (Gizliliği Koruyan Motivasyon)
  // ============================================================
  function computeBadges(profile, logs = [], mistakes = [], exams = []) {
    const totalQ = logs.reduce((s, l) => s + (l.correct_count || 0) + (l.wrong_count || 0) + (l.blank_count || 0), 0);
    const learnedM = mistakes.filter((m) => m.status === "learned").length;
    const streak = Number(profile?.streak_days) || 0;
    const focus = Number(profile?.total_focus_minutes) || 0;
    const xp = Number(profile?.xp_points) || 0;

    return [
      { icon: "🚀", title: "İlk Adım", desc: "İlk soru kaydını girdi", earned: logs.length >= 1 },
      { icon: "🔥", title: "3 Gün Seri", desc: "3 gün üst üste çalıştı", earned: streak >= 3 },
      { icon: "⚡", title: "7 Gün Şampiyonu", desc: "7 gün kesintisiz seri", earned: streak >= 7 },
      { icon: "🎯", title: "100 Soru Kulübü", desc: "Toplam 100+ soru çözdü", earned: totalQ >= 100 },
      { icon: "🏅", title: "500 Soru Ustası", desc: "Toplam 500+ soru çözdü", earned: totalQ >= 500 },
      { icon: "🧠", title: "Hata Avcısı", desc: "5+ yanlışını öğrenip kapattı", earned: learnedM >= 5 },
      { icon: "🎧", title: "Derin Odak", desc: "60+ dakika odak sayacı", earned: focus >= 60 },
      { icon: "📊", title: "Deneme Kaşifi", desc: "3+ deneme sonucu kaydetti", earned: exams.length >= 3 },
      { icon: "🎮", title: "Oyun Bilgini", desc: "300+ XP topladı", earned: xp >= 300 }
    ];
  }

  return { bg, audio, timer, games, computeBadges };
})();
