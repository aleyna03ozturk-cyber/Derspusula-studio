// DersPusula Studio V2.3 - Güncel Gemini 3.5/3.8 Modelleri & Güvenli Otomatik Seçici
window.DP_AI = (function () {
  const GEMINI_BASE = "https://" + "generativelanguage.googleapis.com" + "/v1beta/models";

  // 1. GÖRSEL SIKIŞTIRMA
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

  async function uploadRawFile(sb, userId, folder, fileOrBlob, originalName = "dosya", contentType = "") {
    if (!sb || !fileOrBlob) throw new Error("Dosya bulunamadı.");
    const maxBytes = 15 * 1024 * 1024;
    if (fileOrBlob.size > maxBytes) {
      throw new Error("Dosya boyutu 15 MB'den küçük olmalıdır.");
    }
    const safeName = String(originalName || "dosya")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${folder}/${Date.now()}_${safeName}`;
    const mime = contentType || fileOrBlob.type || "application/octet-stream";

    const { error } = await sb.storage
      .from("derspusula-uploads")
      .upload(path, fileOrBlob, { contentType: mime, upsert: false });
    if (error) throw new Error("Dosya yüklenemedi: " + error.message);

    const { data } = sb.storage.from("derspusula-uploads").getPublicUrl(path);
    return {
      url: data?.publicUrl || "",
      sizeKB: Math.max(1, Math.round((fileOrBlob.size || 0) / 1024)),
      fileName: originalName || safeName,
      mime
    };
  }

  function parseSafeJson(rawText) {
    const cleaned = String(rawText || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error("AI yanıtı tamamlanamadı, tekrar dene.");
    }
  }

  // Yalnızca metin/JSON üretebilen aktif modeli otomatik bulur (TTS, ses ve görsel modellerini dışlar)
  async function discoverTextModel(key) {
    try {
      const res = await fetch(`${GEMINI_BASE}?key=${encodeURIComponent(key)}`);
      if (!res.ok) return null;
      const data = await res.json();
      const isTextModel = (name) =>
        /gemini/i.test(name) &&
        !/tts|audio|image|live|transcribe|embedding|robotics|computer-use|deep-research|veo|imagen|lyria|banana/i.test(name);
      const list = (data.models || []).filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          isTextModel(m.name || "")
      );
      const preferred =
        list.find((m) => /gemini-3\.5-flash-lite/i.test(m.name)) ||
        list.find((m) => /gemini-3\.8-flash/i.test(m.name)) ||
        list.find((m) => /gemini-3\.\d+-flash/i.test(m.name)) ||
        list.find((m) => /gemini-helium/i.test(m.name)) ||
        list.find((m) => /flash/i.test(m.name)) ||
        list[0];
      return preferred ? preferred.name.replace(/^models\//, "") : null;
    } catch (_) {
      return null;
    }
  }

  // 2. GÜNCEL GEMINI ÇAĞRISI
  async function callGemini(apiKey, prompt, imageBase64 = null, jsonMode = true, maxTokens = 4096) {
    const key = (apiKey || "").trim();
    if (!key) throw new Error("Gemini API anahtarı ayarlı değil. Kurucu öğretmen Ayarlar panelinden anahtarı girmelidir.");

    const configured = (window.DP_CONFIG?.GEMINI_MODEL || "").trim();
    const isLegacy = /gemini-(1\.5|2\.0|2\.5)-/i.test(configured);
    const models = [
      ...new Set([
        ...(configured && !isLegacy ? [configured] : []),
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-3.6-flash",
        "gemini-3.1-flash-lite",
        "gemini-3-flash-preview",
        "gemini-helium"
      ])
    ];

    const parts = [{ text: prompt }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: "image/jpeg", data: imageBase64 } });
    }

    const requestModel = async (model) => {
      const body = {
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: Math.max(4096, maxTokens),
          ...(jsonMode ? { responseMimeType: "application/json" } : {})
        }
      };
      const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        const err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!rawText) throw new Error("Boş yanıt döndü.");
      return jsonMode ? parseSafeJson(rawText) : rawText;
    };

    let primaryErr = null;

    for (const model of models) {
      try {
        return await requestModel(model);
      } catch (err) {
        const st = err.status || 0;
        const msg = err.message || String(err);
        if (st === 401 || st === 403 || msg.toLowerCase().includes("api key not valid")) {
          throw new Error("Gemini API anahtarı geçersiz veya yetkisiz. Ayarlar'dan anahtarı kontrol et.");
        }
        if (st === 429) {
          primaryErr = { status: 429, message: msg };
          continue;
        }
        if (!primaryErr) primaryErr = { status: st, message: msg };
      }
    }

    const autoModel = await discoverTextModel(key);
    if (autoModel && !models.includes(autoModel)) {
      try {
        return await requestModel(autoModel);
      } catch (err) {
        primaryErr = { status: err.status || 0, message: err.message || String(err) };
      }
    }

    if (primaryErr?.status === 429) {
      throw new Error("Ücretsiz AI istek limiti geçici olarak doldu. 1 dakika bekleyip tekrar dene.");
    }
    throw new Error("AI Analiz Hatası: " + (primaryErr?.message || "Yapay zeka yanıt vermedi."));
  }

  // 3. YANLIŞ / BOŞ SORU ANALİZİ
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
  "study_plan": "Öğrenciye ve öğretmene bu konu için somut çalışma önerisi",
  "priority": "Yüksek | Orta | Düşük"
}`;
    return await callGemini(apiKey, prompt, compressedImg?.base64 || null, true, 4096);
  }

  // 4. DENEME KARNESİ FOTOĞRAFINDAN OTOMATİK NET OKUMA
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
    return await callGemini(apiKey, prompt, compressedImg.base64, true, 4096);
  }

  // 5. KİŞİYE ÖZEL AI HAFTALIK ÇALIŞMA ROTASI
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
Bu verilere göre net, motive edici bir haftalık çalışma rotası oluştur. SADECE şu JSON formatında dön:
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
    return await callGemini(apiKey, prompt, null, true, 4096);
  }

  // 6. AI KONU ÖZET & FORMÜL CEP KİTABI
  async function getStudyGuide(sb, apiKey, grade, subject, topic, forceNew = false) {
    const cacheKey = `${grade}__${subject}__${topic}`.toLowerCase();
    if (sb && !forceNew) {
      const { data } = await sb.from("study_guides_cache").select("payload").eq("cache_key", cacheKey).maybeSingle();
      if (data?.payload) return { fromCache: true, guide: data.payload };
    }

    const prompt = `Sen MEB müfredatına hakim uzman bir öğretmensin.
${grade}. Sınıf · ${subject} dersi · "${topic}" konusu için sınav öncesi hızlı tekrara uygun bir "Cep Kitabı Özet Kartı" hazırla.
SADECE şu JSON şemasıyla Türkçe yanıt ver:
{
  "summary": "Konunun 2-3 cümlelik sade ve anlaşılır özeti",
  "formulas": ["Kritik formül veya kural 1", "Kural 2", "Kural 3"],
  "tips": ["Sınavda en sık düşülen tuzak / püf noktası 1", "Püf noktası 2", "Püf noktası 3"],
  "solved_example": {
    "question": "Bu sınıf seviyesine uygun 1 adet örnek soru",
    "steps": ["Adım 1...", "Adım 2...", "Adım 3..."],
    "answer": "Net cevap"
  }
}`;
    const guide = await callGemini(apiKey, prompt, null, true, 4096);
    if (sb && guide?.summary) {
      await sb.from("study_guides_cache").upsert(
        { cache_key: cacheKey, grade: Number(grade), subject, topic, payload: guide },
        { onConflict: "cache_key" }
      );
    }
    return { fromCache: false, guide };
  }

  // 7. OKUL YAZILI PROVASI (10 Soruluk Karma / Test Yazılı)
  async function generateSchoolExamPractice(apiKey, grade, subject, title, topics = "") {
    const prompt = `Sen Türkiye MEB müfredatına hakim bir ${subject} öğretmenisin.
${grade}. Sınıf "${title}" okul yazılısı için gerçek sınav ayarında 10 soruluk yazılı provası hazırla.
Çıkacak konular: ${topics || "Güncel dönem konuları"}.
İlk 6 soru 4 şıklı çoktan seçmeli (options dolu), son 4 soru kısa cevaplı/klasik (options boş dizi []) olsun. Açıklamalar kısa ve net (1 cümle) olsun.
SADECE şu JSON formatında yanıt ver:
{
  "title": "${grade}. Sınıf ${subject} - ${title} Provası",
  "subtitle": "Konular: ${topics || subject}",
  "questions": [
    {
      "q": "Soru metni",
      "options": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı"],
      "answer": "Doğru şık harfi veya kısa net cevap",
      "explanation": "1 cümlelik çözüm açıklaması",
      "topic": "İlgili alt konu"
    }
  ]
}`;
    return await callGemini(apiKey, prompt, null, true, 8192);
  }

  // 8. KİŞİYE ÖZEL 10 SORULUK PDF TELAFİ TESTİ
  async function generateRemedialTest(apiKey, student, mistakes = [], customTopicText = "") {
    const gradeLabel = window.DP_CURRICULUM.getGradeLabel(student.grade, student.track);
    const weakList = mistakes
      .filter((m) => m.status === "stuck")
      .slice(0, 8)
      .map((m) => `${m.subject} - ${m.topic}${m.ai_analysis?.missing_concept ? " (" + m.ai_analysis.missing_concept + ")" : ""}`);
    const focusTopics = customTopicText.trim() || (weakList.length ? weakList.join("; ") : `${gradeLabel} temel tekrar konuları`);

    const prompt = `Öğrenci: ${student.full_name} (${gradeLabel}).
Öğrencinin takıldığı konular: ${focusTopics}.
Bu konulara özel 10 adet 4 şıklı çoktan seçmeli telafi testi hazırla. Çözüm açıklamaları kısa (1 cümle) olsun.
SADECE şu JSON formatında Türkçe yanıt ver:
{
  "title": "${student.full_name} - Kişiye Özel Telafi Testi",
  "subtitle": "Hedef Konular: ${focusTopics.slice(0, 120)}",
  "questions": [
    {
      "q": "Soru metni",
      "options": ["Şık 1", "Şık 2", "Şık 3", "Şık 4"],
      "answer": "A",
      "explanation": "1 cümlelik çözüm",
      "topic": "Konu adı"
    }
  ]
}`;
    return await callGemini(apiKey, prompt, null, true, 8192);
  }

  // 9. HIZLI OYUN & 1v1 DÜELLO MOTORU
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

    const res = await callGemini(apiKey, prompt, null, true, 4096);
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
    uploadRawFile,
    callGemini,
    analyzeMistake,
    parseExamScorecard,
    generateWeeklyRoute,
    getStudyGuide,
    generateSchoolExamPractice,
    generateRemedialTest,
    getGameContent
  };
})();

// ============================================================
// ANLIK BİLDİRİM MOTORU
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

  async function sendPhonePush(channel, title, body) {
    const ch = (channel || "").trim();
    if (!ch) return false;
    const client = getPushClient();
    if (!client) return false;
    try {
      const { data, error } = await client.rpc("send_phone_push", {
        p_channel: ch,
        p_title: title || "DersPusula Studio",
        p_body: body || ""
      });
      return !error && data !== false;
    } catch (_) {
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
      const { data: channels } = await sb.rpc("get_teacher_push_channels", { p_student_id: studentProfile.id });
      if (Array.isArray(channels)) {
        await Promise.allSettled(channels.map((c) => sendPhonePush(c.ntfy_channel, `${studentProfile.full_name}: ${title}`, body)));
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

  async function notifyUser(sb, recipientId, senderProfile, title, body, type = "info") {
    if (!sb || !recipientId) return;
    try {
      await sb.from("notifications").insert({
        recipient_id: recipientId,
        sender_id: senderProfile?.id || null,
        sender_name: senderProfile?.full_name || "DersPusula",
        title,
        body,
        type
      });
    } catch (e) {
      console.warn("Kullanıcı bildirim hatası:", e.message);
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
        await Promise.allSettled(others.map((t) => sendPhonePush(t.ntfy_channel, `Ekip Panosu (${senderProfile.full_name}): ${title}`, body)));
      }
    } catch (e) {
      console.warn("Ekip bildirim hatası:", e.message);
    }
  }

  return { sendPhonePush, showLocalNotification, notifyTeachers, notifyStudent, notifyUser, notifyTeam };
})();
