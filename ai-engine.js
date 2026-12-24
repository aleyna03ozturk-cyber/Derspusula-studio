// DersPusula Studio - Ultra Hızlı Yapay Zeka, Görsel Sıkıştırma & Anlık Bildirim Motoru
window.DP_AI = (function () {
  async function compressImage(file, maxWidth = 1024, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Fotoğraf okunamadı."));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error("Görsel işlenemedi."));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          const base64 = dataUrl.split(",")[1];
          canvas.toBlob(
            (blob) => {
              resolve({
                dataUrl,
                base64,
                blob,
                mimeType: "image/jpeg",
                sizeKB: Math.round((blob ? blob.size : base64.length * 0.75) / 1024)
              });
            },
            "image/jpeg",
            quality
          );
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadCompressedImage(sb, userId, folder, compressed) {
    if (!sb || !compressed?.blob) return null;
    const path = `${userId}/${folder}/${Date.now()}.jpg`;
    const { error } = await sb.storage
      .from("derspusula-uploads")
      .upload(path, compressed.blob, { contentType: "image/jpeg", upsert: false });
    if (error) {
      console.warn("Storage upload hatası:", error.message);
      return null;
    }
    const { data } = sb.storage.from("derspusula-uploads").getPublicUrl(path);
    return data?.publicUrl || null;
  }

  async function callGemini(apiKey, prompt, imageBase64 = null, jsonMode = true) {
    const key = (apiKey || "").trim();
    if (!key) throw new Error("Gemini API anahtarı ayarlı değil. Kurucu öğretmen Ayarlar panelinden anahtarı girmelidir.");

    const primaryModel = window.DP_CONFIG?.GEMINI_MODEL || "gemini-2.5-flash";
    const models = [primaryModel, "gemini-2.0-flash", "gemini-1.5-flash"];

    const parts = [{ text: prompt }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: "image/jpeg", data: imageBase64 } });
    }

    const body = {
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 1400,
        ...(jsonMode ? { responseMimeType: "application/json" } : {})
      }
    };

    let lastErr = "Yapay zeka yanıt vermedi.";
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
          }
        );
        const data = await res.json();
        if (!res.ok) {
          lastErr = data?.error?.message || `HTTP ${res.status}`;
          if (res.status === 404 || res.status === 400) continue;
          throw new Error(lastErr);
        }
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (!rawText) throw new Error("Boş yanıt döndü.");
        if (!jsonMode) return rawText;
        const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        return JSON.parse(cleaned);
      } catch (err) {
        lastErr = err.message || String(err);
        if (lastErr.includes("API key") || lastErr.includes("403") || lastErr.includes("429")) {
          throw new Error(lastErr);
        }
      }
    }
    throw new Error("AI Analiz Hatası: " + lastErr);
  }

  async function analyzeMistake(apiKey, compressedImg, grade, track, studentNote = "") {
    const gradeLabel = window.DP_CURRICULUM.getGradeLabel(grade, track);
    const prompt = `Sen Türkiye MEB müfredatına hakim uzman bir özel ders koçusun.
Öğrenci seviyesi: ${gradeLabel}.
Öğrenci notu: "${studentNote || "Belirtilmedi"}".
Gönderilen soru fotoğrafını (veya metnini) analiz et ve SADECE şu JSON şemasıyla Türkçe yanıt ver:
{
  "exam_type": "${grade == 8 ? "LGS" : grade == 12 ? "TYT veya AYT" : "GENEL"}",
  "subject": "Ders adı (örn: Matematik, Fizik, Türkçe)",
  "topic": "Net konu başlığı (örn: Kareköklü İfadeler)",
  "missing_concept": "Bu hataya yol açan eksik kazanım veya temel kavram (kısa ve net)",
  "mistake_reason": "Öğrencinin muhtemelen nerede takıldığı veya kavram yanılgısı",
  "short_solution": "Adım adım anlaşılır kısa çözüm ipucu",
  "study_plan": "Öğrenciye ve öğretmene bu konu için somut çalışma önerisi (örn: önce X tekrar edilip 20 temel soru çözülmeli)",
  "priority": "Yüksek | Orta | Düşük"
}`;
    return await callGemini(apiKey, prompt, compressedImg?.base64 || null, true);
  }

  async function parseExamScorecard(apiKey, compressedImg, examType, track = "SAY") {
    const tpl = window.DP_CURRICULUM.getExamTemplate(examType, track);
    const subjectNames = tpl.subjects.map((s) => `${s.name} (max ${s.max} soru)`).join(", ");
    const prompt = `Bu bir ${examType} deneme sınavı sonuç belgesi/karnesidir.
Görseldeki doğru (D), yanlış (Y) ve boş (B) sayılarını oku.
Beklenen ders listesi: ${subjectNames}.
SADECE şu JSON formatında yanıt ver:
{
  "exam_name": "Deneme adı veya yayın adı (okunabiliyorsa, yoksa 'Yeni ${examType} Denemesi')",
  "subjects": {
    "Ders Adı": { "d": 0, "y": 0, "b": 0 }
  }
}
Not: subjects anahtarları tam olarak beklenen ders adlarıyla eşleşsin. Okunamayan dersleri 0 bırak.`;
    return await callGemini(apiKey, prompt, compressedImg.base64, true);
  }

  async function generateWeeklyRoute(apiKey, student, logs, mistakes, exams) {
    const gradeLabel = window.DP_CURRICULUM.getGradeLabel(student.grade, student.track);
    const topMistakes = mistakes
      .filter((m) => m.status === "stuck")
      .slice(0, 10)
      .map((m) => `${m.subject} - ${m.topic} (${m.ai_analysis?.missing_concept || ""})`)
      .join("; ");
    const recentLogs = logs
      .slice(0, 12)
      .map((l) => `${l.subject}/${l.topic}: ${l.correct_count}D ${l.wrong_count}Y ${l.blank_count}B`)
      .join("; ");
    const recentExams = exams
      .slice(0, 4)
      .map((e) => `${e.exam_type} ${e.exam_name}: ${e.total_net} net`)
      .join("; ");

    const prompt = `Öğrenci: ${student.full_name}, Seviye: ${gradeLabel}.
Takıldığı yanlış sorular: ${topMistakes || "Henüz kayıt yok"}.
Son soru kayıtları: ${recentLogs || "Henüz kayıt yok"}.
Son denemeler: ${recentExams || "Henüz kayıt yok"}.
Bu verilere göre hem öğrencinin hem öğretmenin uygulayabileceği net, motive edici bir haftalık çalışma rotası oluştur. SADECE şu JSON formatında dön:
{
  "summary": "2 cümlelik genel durum analizi",
  "urgent_topics": ["Acil çalışılması gereken konu 1", "Konu 2", "Konu 3"],
  "daily_plan": [
    { "day": "Pazartesi", "task": "Somut görev ve soru hedefi" },
    { "day": "Salı", "task": "..." },
    { "day": "Çarşamba", "task": "..." },
    { "day": "Perşembe", "task": "..." },
    { "day": "Cuma", "task": "..." },
    { "day": "Hafta Sonu", "task": "..." }
  ],
  "teacher_note": "Özel ders öğretmenine sıradaki derste odaklanılması gereken 1-2 cümlelik tavsiye"
}`;
    return await callGemini(apiKey, prompt, null, true);
  }

  async function getGameContent(sb, apiKey, grade, subject, topic, gameType, forceNew = false) {
    const cacheKey = `${grade}__${subject}__${topic}__${gameType}`.toLowerCase();

    if (sb && !forceNew) {
      const { data } = await sb.from("game_cache").select("payload").eq("cache_key", cacheKey).maybeSingle();
      if (data?.payload) return { fromCache: true, items: data.payload };
    }

    if (!apiKey || !apiKey.trim()) {
      return { fromCache: false, fallback: true, items: buildFallbackGame(grade, subject, topic, gameType) };
    }

    let schemaPrompt = "";
    if (gameType === "quiz") {
      schemaPrompt = `6 adet çoktan seçmeli soru üret. Format: {"items":[{"q":"Soru metni","options":["A","B","C","D"],"answer":0,"exp":"1 cümle açıklama"}]}`;
    } else if (gameType === "tf") {
      schemaPrompt = `8 adet Doğru/Yanlış ifadesi üret. Format: {"items":[{"statement":"İfade","isTrue":true,"exp":"Kısa neden"}]}`;
    } else if (gameType === "match") {
      schemaPrompt = `6 adet kavram/soru - karşılık/cevap eşleştirmesi üret (kısa ve net olsun). Format: {"items":[{"left":"Kavram veya işlem","right":"Karşılığı veya sonuç"}]}`;
    } else {
      schemaPrompt = `6 adet hafıza kartı (soru-cevap / formül-anlam) üret. Format: {"items":[{"front":"Ön yüz","back":"Arka yüz"}]}`;
    }

    const prompt = `Sen eğlenceli bir eğitim oyunu tasarımcısısın.
Seviye: ${grade}. Sınıf | Ders: ${subject} | Konu: ${topic}.
Tamamen bu sınıf seviyesine ve MEB müfredatına uygun, net, hatasız Türkçe içerik üret.
${schemaPrompt}
SADECE geçerli JSON döndür.`;

    const res = await callGemini(apiKey, prompt, null, true);
    const items = Array.isArray(res?.items) ? res.items : [];

    if (sb && items.length > 0) {
      await sb.from("game_cache").upsert(
        { cache_key: cacheKey, grade: Number(grade), subject, topic, game_type: gameType, payload: items },
        { onConflict: "cache_key" }
      );
    }
    return { fromCache: false, items: items.length ? items : buildFallbackGame(grade, subject, topic, gameType) };
  }

  function buildFallbackGame(grade, subject, topic, gameType) {
    if (gameType === "quiz") {
      return [
        { q: `${grade}. Sınıf ${subject} - "${topic}" konusunda en etkili çalışma yöntemi hangisidir?`, options: ["Temel kavramı özetleyip kademeli soru çözmek", "Sadece cevaba bakmak", "Konuyu hiç tekrar etmemek", "Rastgele şık işaretlemek"], answer: 0, exp: "Önce temel kavramı oturtup kolaydan zora soru çözmek kalıcılığı artırır." },
        { q: `"${topic}" sorularında yanlış yaptığında ilk yapman gereken nedir?`, options: ["Soruyu geçip unutmak", "Hangi adımda takıldığını Hata Defterine eklemek", "Kitabı kapatmak", "Aynı hatayı tekrarlamak"], answer: 1, exp: "Yanlışın kaynağını görmek netleri en hızlı artıran adımdır." },
        { q: `${subject} dersinde "${topic}" konusunu pekiştirmek için hangi aralıkla tekrar etmelisin?`, options: ["Sadece sınav gecesi", "3 gün ve 7 gün sonra kısa tekrarlarla", "Hiç tekrar etmeden", "Yılda bir kez"], answer: 1, exp: "Aralıklı tekrar (3-7 gün) bilgileri uzun süreli hafızaya taşır." }
      ];
    }
    if (gameType === "tf") {
      return [
        { statement: `${topic} konusunda yanlış yapılan soruları 3 gün sonra tekrar çözmek kalıcı öğrenme sağlar.`, isTrue: true, exp: "Aralıklı tekrar bilimsel olarak en etkili öğrenme yöntemidir." },
        { statement: `${subject} dersinde sadece konu okuyup hiç soru çözmeden tam ustalaşılır.`, isTrue: false, exp: "Uygulama ve soru çözümü olmadan konu pekişmez." },
        { statement: `Özel dersten önce takıldığın soruları sisteme yüklemek dersten alınan verimi artırır.`, isTrue: true, exp: "Öğretmenin eksiğini önceden görerek dersi sana göre planlar." }
      ];
    }
    if (gameType === "match") {
      return [
        { left: "Konu Tekrarı", right: "3. ve 7. gün pekiştirme" },
        { left: "Hata Defteri", right: "Yanlış sorudan öğrenme" },
        { left: "Pomodoro", right: "25 dk odak + 5 dk mola" },
        { left: topic, right: `${grade}. Sınıf ${subject}` }
      ];
    }
    return [
      { front: `${topic} Hedefi`, back: "Önce temel kavram, sonra yeni nesil soru!" },
      { front: "Altın Kural", back: "Yanlışını analiz et, 3 gün sonra tekrar çöz." },
      { front: "Odak Modu", back: "Telefonu sessize al, 25 dk kesintisiz çalış." },
      { front: "AI İpucu", back: "Kurucu Ayarlardan Gemini API eklenince bu konuya özel dinamik sorular üretilir!" }
    ];
  }

  return {
    compressImage,
    uploadCompressedImage,
    callGemini,
    analyzeMistake,
    parseExamScorecard,
    generateWeeklyRoute,
    getGameContent
  };
})();

// ============================================================
// ANLIK BİLDİRİM MOTORU (Resmi Supabase RPC + Hata Gösterimi)
// ============================================================
window.DP_NOTIFY = (function () {
  let _pushSb = null;

  function getPushClient() {
    if (_pushSb) return _pushSb;
    const cfg = window.DP_CONFIG || {};
    if (window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      _pushSb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    }
    return _pushSb;
  }

  function showPushError(msg) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "pointer-events-auto px-4 py-3 rounded-2xl border text-white text-xs sm:text-sm font-semibold shadow-xl bg-red-600/95 border-red-300/40";
    el.textContent = "Push Hatası: " + msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 7000);
  }

  async function sendPhonePush(channel, title, body) {
    const ch = (channel || "").trim();
    if (!ch) return false;
    const client = getPushClient();
    if (!client) {
      showPushError("Supabase bağlantısı bulunamadı.");
      return false;
    }
    try {
      const { data, error } = await client.rpc("send_phone_push", {
        p_channel: ch,
        p_title: title || "DersPusula Studio",
        p_body: body || ""
      });
      if (error) {
        console.warn("Push RPC hatası:", error.message);
        showPushError(error.message);
        return false;
      }
      if (data === false) {
        showPushError("Kanal veritabanında eşleşmedi (" + ch + ").");
        return false;
      }
      return true;
    } catch (e) {
      console.warn("Push gönderimi atlandı:", e.message);
      showPushError(e.message);
      return false;
    }
  }

  function showLocalNotification(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(title, { body, tag: "derspusula-" + Date.now() });
        });
      } else {
        new Notification(title, { body });
      }
    } catch (_) {}
  }

  async function notifyTeachers(sb, studentProfile, title, body, type = "student_update") {
    if (!sb || !studentProfile) return;
    try {
      await sb.from("notifications").insert({
        recipient_role: "teachers",
        sender_id: studentProfile.id,
        sender_name: studentProfile.full_name,
        title,
        body,
        type
      });

      const { data: channels } = await sb.rpc("get_teacher_push_channels", {
        p_student_id: studentProfile.id
      });
      if (Array.isArray(channels)) {
        await Promise.allSettled(
          channels.map((c) => sendPhonePush(c.ntfy_channel, `${studentProfile.full_name}: ${title}`, body))
        );
      }
    } catch (e) {
      console.warn("Öğretmen bildirim hatası:", e.message);
    }
  }

  async function notifyStudent(sb, studentProfile, senderProfile, title, body, type = "teacher_update") {
    if (!sb || !studentProfile) return;
    try {
      await sb.from("notifications").insert({
        recipient_id: studentProfile.id,
        sender_id: senderProfile?.id || null,
        sender_name: senderProfile?.full_name || "Öğretmenin",
        title,
        body,
        type
      });
      if (studentProfile.ntfy_channel) {
        await sendPhonePush(studentProfile.ntfy_channel, `${senderProfile?.full_name || "Öğretmenin"}: ${title}`, body);
      }
    } catch (e) {
      console.warn("Öğrenci bildirim hatası:", e.message);
    }
  }

  async function notifyTeam(sb, senderProfile, allTeachers, title, body) {
    if (!sb || !senderProfile) return;
    try {
      await sb.from("notifications").insert({
        recipient_role: "teachers",
        sender_id: senderProfile.id,
        sender_name: senderProfile.full_name,
        title,
        body,
        type: "team"
      });
      if (Array.isArray(allTeachers)) {
        const others = allTeachers.filter((t) => t.id !== senderProfile.id && t.ntfy_channel);
        await Promise.allSettled(
          others.map((t) => sendPhonePush(t.ntfy_channel, `Ekip Panosu (${senderProfile.full_name}): ${title}`, body))
        );
      }
    } catch (e) {
      console.warn("Ekip bildirim hatası:", e.message);
    }
  }

  return {
    sendPhonePush,
    showLocalNotification,
    notifyTeachers,
    notifyStudent,
    notifyTeam
  };
})();
