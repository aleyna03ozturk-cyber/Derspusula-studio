// DersPusula Studio - Ana Uygulama Motoru (Öğrenci & Öğretmen Tam Sürüm)
(function () {
  const CFG = window.DP_CONFIG || {};
  const CUR = window.DP_CURRICULUM;
  const AI = window.DP_AI;
  const NOTIFY = window.DP_NOTIFY;
  const STUDIO = window.DP_STUDIO;

  let sb = null;
  let realtimeSub = null;
  let activeChart = null;
  let activeModalType = null;

  const S = {
    user: null,
    profile: null,
    studio: {},
    customCurriculum: [],
    notifications: [],
    tab: "overview",
    // Öğrenci verileri
    logs: [],
    mistakes: [],
    exams: [],
    agendas: [],
    progress: [],
    homeworks: [],
    lessonRequests: [],
    aiRoute: null,
    // Öğretmen verileri
    students: [],
    teachers: [],
    assignments: [],
    allLogs: [],
    allMistakes: [],
    allExams: [],
    allHomeworks: [],
    allSharedAgendas: [],
    allLessons: [],
    teacherAgendas: [],
    selectedStudentId: null,
    studentSubTab: "summary",
    teacherAgendaSub: "private",
    // Geçici form durumları
    pendingMistakeImg: null,
    pendingMistakeAI: null,
    pendingExamType: "LGS",
    pendingExamScores: {},
    gameSelection: { secKey: "", subject: "", topic: "", gameType: "quiz" }
  };

  // ============================================================
  // YARDIMCILAR
  // ============================================================
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const isTeacher = () => S.profile && (S.profile.role === "founder" || S.profile.role === "teacher");
  const isFounder = () => S.profile && S.profile.role === "founder";

  function toast(msg, type = "info") {
    const el = document.createElement("div");
    const cls = type === "error" ? "bg-red-500/90 border-red-300/40" : type === "success" ? "bg-emerald-500/90 border-emerald-300/40" : "bg-indigo-600/90 border-indigo-300/40";
    el.className = `pointer-events-auto px-4 py-3 rounded-2xl border text-white text-xs sm:text-sm font-semibold shadow-xl ${cls}`;
    el.textContent = msg;
    $("toast-container").appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const diff = Math.ceil((new Date(dateStr + "T09:00:00") - new Date()) / 86400000);
    return diff > 0 ? diff : 0;
  }

  function openModal(title, html, type = null) {
    activeModalType = type;
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal-overlay").classList.remove("hidden");
  }

  function closeModal() {
    activeModalType = null;
    $("modal-overlay").classList.add("hidden");
  }

  // ============================================================
  // BAŞLATMA VE KİMLİK DOĞRULAMA
  // ============================================================
  async function boot() {
    STUDIO.bg.init($("bg-canvas"), "math");
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

    // Kronometre dinleyicileri
    STUDIO.timer.on("tick", (st) => {
      const pill = $("topbar-timer-pill");
      if (st.running) {
        pill.classList.remove("hidden");
        pill.textContent = `⏱ ${st.formatted}`;
      } else {
        pill.classList.add("hidden");
      }
      const disp = $("focus-timer-display");
      if (disp) disp.textContent = st.formatted;
      const bar = $("focus-timer-bar");
      if (bar) bar.style.width = st.percent + "%";
    });

    STUDIO.timer.on("complete", async (mins, label, isStudy) => {
      toast(`🎉 ${label} tamamlandı!`, "success");
      NOTIFY.showLocalNotification("Süre Doldu!", `${label} tamamlandı.`);
      if (isStudy && S.profile) {
        const newFocus = (Number(S.profile.total_focus_minutes) || 0) + mins;
        const newXp = (Number(S.profile.xp_points) || 0) + mins * 2;
        await sb.from("profiles").update({ total_focus_minutes: newFocus, xp_points: newXp }).eq("id", S.profile.id);
        S.profile.total_focus_minutes = newFocus;
        S.profile.xp_points = newXp;
        renderMain();
      }
    });

    // Modal & Üstbar olayları
    $("btn-close-modal").onclick = closeModal;
    $("modal-overlay").onclick = (e) => { if (e.target === $("modal-overlay")) closeModal(); };
    $("btn-open-bg").onclick = openBgStudioModal;
    $("btn-open-focus").onclick = openFocusModal;
    $("topbar-timer-pill").onclick = openFocusModal;
    $("btn-open-notif").onclick = openNotificationsModal;
    $("btn-logout").onclick = async () => {
      if (realtimeSub) sb.removeChannel(realtimeSub);
      await sb.auth.signOut();
      location.reload();
    };

    bindAuthUI();

    if (!CFG.SUPABASE_URL || CFG.SUPABASE_URL.includes("BURAYA_") || !CFG.SUPABASE_ANON_KEY || CFG.SUPABASE_ANON_KEY.includes("BURAYA_")) {
      $("loading-screen").innerHTML = `<div class="glass rounded-3xl p-8 max-w-md text-center"><div class="text-4xl mb-2">⚠️</div><h2 class="font-bold text-lg">config.js Eksik</h2><p class="text-sm text-slate-300 mt-2">Lütfen config.js dosyasına Supabase URL ve Publishable Key bilgilerini gir.</p></div>`;
      return;
    }

    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

    const { data: { session } } = await sb.auth.getSession();
    $("loading-screen").classList.add("hidden");
    if (session?.user) {
      await initSession(session.user);
    } else {
      $("auth-screen").classList.remove("hidden");
    }
  }

  function bindAuthUI() {
    const showErr = (m) => { const e = $("auth-error"); e.textContent = m; e.classList.remove("hidden"); };
    const clearErr = () => $("auth-error").classList.add("hidden");

    $("auth-tab-login").onclick = () => {
      clearErr();
      $("login-form").classList.remove("hidden");
      $("register-form").classList.add("hidden");
      $("auth-tab-login").className = "py-2 rounded-xl text-sm font-bold bg-indigo-500 text-white";
      $("auth-tab-register").className = "py-2 rounded-xl text-sm font-bold text-slate-300";
    };
    $("auth-tab-register").onclick = () => {
      clearErr();
      $("register-form").classList.remove("hidden");
      $("login-form").classList.add("hidden");
      $("auth-tab-register").className = "py-2 rounded-xl text-sm font-bold bg-indigo-500 text-white";
      $("auth-tab-login").className = "py-2 rounded-xl text-sm font-bold text-slate-300";
    };

    $("reg-role").onchange = () => {
      const isT = $("reg-role").value === "teacher";
      $("reg-student-fields").classList.toggle("hidden", isT);
      $("reg-teacher-fields").classList.toggle("hidden", !isT);
    };
    $("reg-grade").onchange = () => {
      $("reg-track-wrap").classList.toggle("hidden", Number($("reg-grade").value) !== 12);
    };

    $("login-form").onsubmit = async (e) => {
      e.preventDefault();
      clearErr();
      const { data, error } = await sb.auth.signInWithPassword({
        email: $("login-email").value.trim(),
        password: $("login-password").value
      });
      if (error) return showErr("Giriş hatası: " + error.message);
      await initSession(data.user);
    };

    $("register-form").onsubmit = async (e) => {
      e.preventDefault();
      clearErr();
      const email = $("reg-email").value.trim();
      const password = $("reg-password").value;
      const fullName = $("reg-name").value.trim();
      const role = $("reg-role").value;
      const grade = role === "student" ? Number($("reg-grade").value) : null;
      const track = role === "student" && grade === 12 ? $("reg-track").value : null;
      const invite = role === "teacher" ? $("reg-invite").value.trim() : "";

      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) return showErr("Kayıt hatası: " + error.message);
      if (!data.session) {
        return showErr("E-posta onayı açık kalmış! Supabase → Authentication → Providers → Email bölümünden 'Confirm email' ayarını kapatıp tekrar dene.");
      }

      const { error: rpcErr } = await sb.rpc("register_profile", {
        p_full_name: fullName,
        p_email: email,
        p_role: role,
        p_invite_code: invite,
        p_grade: grade,
        p_track: track
      });
      if (rpcErr) {
        await sb.auth.signOut();
        return showErr(rpcErr.message);
      }
      await initSession(data.user);
    };
  }

  async function initSession(user) {
    S.user = user;
    const { data: prof } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (!prof) {
      $("auth-screen").classList.remove("hidden");
      toast("Profil bulunamadı, lütfen tekrar kayıt ol.", "error");
      await sb.auth.signOut();
      return;
    }
    S.profile = prof;
    $("auth-screen").classList.add("hidden");
    $("app-shell").classList.remove("hidden");

    const { data: cfg } = await sb.rpc("get_studio_config");
    S.studio = cfg || {};
    $("topbar-title").textContent = S.studio.studio_name || "DersPusula Studio";
    $("topbar-user").textContent = prof.full_name;
    $("topbar-role-badge").textContent = prof.role === "founder" ? "Kurucu Öğretmen" : prof.role === "teacher" ? "Öğretmen" : CUR.getGradeLabel(prof.grade, prof.track);

    STUDIO.bg.setTheme(prof.selected_bg || "math");

    S.tab = isTeacher() ? "students" : "overview";
    S.pendingExamType = prof.grade === 8 ? "LGS" : prof.grade === 12 ? "TYT" : "GENEL";

    await loadAllData();
    subscribeRealtime();
    renderNav();
    renderMain();
  }

  async function loadAllData() {
    const [ccRes, ntRes] = await Promise.all([
      sb.from("custom_curriculum").select("*").order("created_at", { ascending: false }),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(35)
    ]);
    S.customCurriculum = ccRes.data || [];
    S.notifications = ntRes.data || [];
    updateNotifBadge();

    if (isTeacher()) {
      const [pRes, tsRes, lRes, mRes, eRes, hRes, agRes, lbRes] = await Promise.all([
        sb.from("profiles").select("*").order("full_name"),
        sb.from("teacher_students").select("*"),
        sb.from("question_logs").select("*").order("log_date", { ascending: false }).limit(400),
        sb.from("mistakes").select("*").order("created_at", { ascending: false }).limit(300),
        sb.from("exams").select("*").order("exam_date", { ascending: true }).limit(200),
        sb.from("homeworks").select("*").order("created_at", { ascending: false }).limit(200),
        sb.from("agendas").select("*").order("entry_date", { ascending: false }).limit(200),
        sb.from("lessons_billing").select("*").order("lesson_date", { ascending: false }).limit(200)
      ]);
      const allProfiles = pRes.data || [];
      S.students = allProfiles.filter((x) => x.role === "student");
      S.teachers = allProfiles.filter((x) => x.role === "founder" || x.role === "teacher");
      S.assignments = tsRes.data || [];
      S.allLogs = lRes.data || [];
      S.allMistakes = mRes.data || [];
      S.allExams = eRes.data || [];
      S.allHomeworks = hRes.data || [];
      S.allLessons = lbRes.data || [];
      const ag = agRes.data || [];
      S.allSharedAgendas = ag.filter((x) => x.agenda_type === "student" && x.is_shared_with_teacher);
      S.teacherAgendas = ag.filter((x) => x.agenda_type === "teacher_private" || x.agenda_type === "teacher_team");
    } else {
      const uid = S.profile.id;
      const [lRes, mRes, eRes, aRes, tpRes, hRes, lrRes] = await Promise.all([
        sb.from("question_logs").select("*").eq("student_id", uid).order("log_date", { ascending: false }),
        sb.from("mistakes").select("*").eq("student_id", uid).order("created_at", { ascending: false }),
        sb.from("exams").select("*").eq("student_id", uid).order("exam_date", { ascending: true }),
        sb.from("agendas").select("*").eq("user_id", uid).order("entry_date", { ascending: false }),
        sb.from("topic_progress").select("*").eq("student_id", uid),
        sb.from("homeworks").select("*").eq("student_id", uid).order("created_at", { ascending: false }),
        sb.from("lessons_billing").select("*").eq("student_id", uid).order("lesson_date", { ascending: false })
      ]);
      S.logs = lRes.data || [];
      S.mistakes = mRes.data || [];
      S.exams = eRes.data || [];
      S.agendas = aRes.data || [];
      S.progress = tpRes.data || [];
      S.homeworks = hRes.data || [];
      S.lessonRequests = lrRes.data || [];
    }
  }

  function subscribeRealtime() {
    if (realtimeSub) sb.removeChannel(realtimeSub);
    realtimeSub = sb
      .channel("dp-live-notifs")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, async (payload) => {
        const n = payload.new;
        if (!n || n.sender_id === S.profile.id) return;
        const forMe = n.recipient_id === S.profile.id || (n.recipient_role === "teachers" && isTeacher());
        if (!forMe) return;
        S.notifications.unshift(n);
        updateNotifBadge();
        STUDIO.audio.playChime();
        toast(`🔔 ${n.sender_name}: ${n.title}`, "info");
        NOTIFY.showLocalNotification(`${n.sender_name}: ${n.title}`, n.body);
        await loadAllData();
        renderMain();
      })
      .subscribe();
  }

  function updateNotifBadge() {
    const unread = S.notifications.filter((n) => !n.is_read && n.sender_id !== S.profile?.id).length;
    const badge = $("notif-badge");
    if (unread > 0) {
      badge.textContent = unread > 9 ? "9+" : unread;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  async function bumpStudentActivity(xpAdd = 20) {
    if (isTeacher()) return;
    const today = todayStr();
    let streak = Number(S.profile.streak_days) || 0;
    const last = S.profile.last_active_date;
    if (last !== today) {
      const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      streak = last === yest ? streak + 1 : 1;
    }
    const xp = (Number(S.profile.xp_points) || 0) + xpAdd;
    await sb.from("profiles").update({ streak_days: streak, last_active_date: today, xp_points: xp }).eq("id", S.profile.id);
    S.profile.streak_days = streak;
    S.profile.last_active_date = today;
    S.profile.xp_points = xp;
  }

  // ============================================================
  // NAVİGASYON
  // ============================================================
  function renderNav() {
    const tabs = isTeacher()
      ? [
          { id: "students", label: "👩‍🎓 Öğrenciler & Radar" },
          { id: "teacher_agenda", label: "📅 Ajandam & Ekip Panosu" },
          { id: "curriculum_mgr", label: "📚 Müfredat Yönetimi" },
          { id: "settings", label: "⚙️ Ayarlar & Öğretmenler" }
        ]
      : [
          { id: "overview", label: "🏠 Özet" },
          { id: "questions", label: "📝 Soru Takip" },
          { id: "mistakes", label: "🔍 Hata Defteri (AI)" },
          { id: "exams", label: "📊 Denemeler" },
          { id: "curriculum", label: "🗺️ Müfredat" },
          { id: "games", label: "🎮 Oyun Alanı" },
          { id: "homeworks", label: "📌 Ödevlerim" },
          { id: "agenda", label: "📒 Ajandam" }
        ];

    $("nav-tabs").innerHTML = tabs
      .map((t) => `<button data-tab="${t.id}" class="tab-pill ${S.tab === t.id ? "active" : ""}">${t.label}</button>`)
      .join("");
    $("nav-tabs").querySelectorAll("[data-tab]").forEach((b) => {
      b.onclick = () => {
        STUDIO.games.stopCurrent();
        S.tab = b.dataset.tab;
        if (S.tab === "students") S.selectedStudentId = null;
        renderNav();
        renderMain();
      };
    });
  }

  function renderMain() {
    if (activeChart) { activeChart.destroy(); activeChart = null; }
    const root = $("main-content");
    if (isTeacher()) {
      if (S.tab === "students") return S.selectedStudentId ? renderTeacherStudentDetail(root) : renderTeacherStudents(root);
      if (S.tab === "teacher_agenda") return renderTeacherAgenda(root);
      if (S.tab === "curriculum_mgr") return renderCurriculumManager(root);
      if (S.tab === "settings") return renderTeacherSettings(root);
    } else {
      if (S.tab === "overview") return renderStudentOverview(root);
      if (S.tab === "questions") return renderStudentQuestions(root);
      if (S.tab === "mistakes") return renderStudentMistakes(root);
      if (S.tab === "exams") return renderStudentExams(root);
      if (S.tab === "curriculum") return renderStudentCurriculum(root);
      if (S.tab === "games") return renderStudentGames(root);
      if (S.tab === "homeworks") return renderStudentHomeworks(root);
      if (S.tab === "agenda") return renderStudentAgenda(root);
    }
  }

  // ============================================================
  // ÖĞRENCİ EKRANLARI
  // ============================================================
  function renderStudentOverview(root) {
    const p = S.profile;
    const totalD = S.logs.reduce((a, x) => a + (x.correct_count || 0), 0);
    const totalY = S.logs.reduce((a, x) => a + (x.wrong_count || 0), 0);
    const totalB = S.logs.reduce((a, x) => a + (x.blank_count || 0), 0);
    const totalQ = totalD + totalY + totalB;
    const acc = totalQ ? Math.round((totalD / totalQ) * 100) : 0;
    const dueMistakes = S.mistakes.filter((m) => m.status === "stuck" && m.next_review_date <= todayStr());
    const pendingHw = S.homeworks.filter((h) => h.status === "pending");
    const badges = STUDIO.computeBadges(p, S.logs, S.mistakes, S.exams);

    let countdownHtml = "";
    if (p.grade === 8 && S.studio.lgs_date) {
      countdownHtml = `<div class="glass rounded-2xl p-4 bg-gradient-to-r from-indigo-600/30 to-pink-600/20 flex items-center justify-between">
        <div><div class="text-xs text-indigo-200 font-bold">🎯 LGS GERİ SAYIM</div><div class="text-sm text-slate-200">Hedefine emin adımlarla ilerliyorsun!</div></div>
        <div class="text-right"><div class="text-2xl font-black text-amber-300">${daysUntil(S.studio.lgs_date)} Gün</div><div class="text-[11px] text-slate-300">${S.studio.lgs_date}</div></div>
      </div>`;
    } else if (p.grade === 12 && S.studio.yks_date) {
      countdownHtml = `<div class="glass rounded-2xl p-4 bg-gradient-to-r from-indigo-600/30 to-pink-600/20 flex items-center justify-between">
        <div><div class="text-xs text-indigo-200 font-bold">🚀 YKS (TYT + AYT) GERİ SAYIM</div><div class="text-sm text-slate-200">Alan: <b>${p.track || "SAY"}</b> · Her gün bir adım öne!</div></div>
        <div class="text-right"><div class="text-2xl font-black text-amber-300">${daysUntil(S.studio.yks_date)} Gün</div><div class="text-[11px] text-slate-300">${S.studio.yks_date}</div></div>
      </div>`;
    }

    const resources = Array.isArray(p.resources) ? p.resources : [];

    root.innerHTML = `<div class="space-y-5">
      ${countdownHtml}

      <!-- İSTATİSTİK KARTLARI -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="glass rounded-2xl p-4"><div class="text-xs text-slate-400">Toplam Çözülen Soru</div><div class="text-2xl font-black mt-1 text-indigo-300">${totalQ}</div><div class="text-[11px] text-emerald-300 mt-1">Başarı: %${acc}</div></div>
        <div class="glass rounded-2xl p-4"><div class="text-xs text-slate-400">Günlük Seri (Streak)</div><div class="text-2xl font-black mt-1 text-amber-300">🔥 ${p.streak_days || 0} Gün</div><div class="text-[11px] text-slate-300 mt-1">XP: ${p.xp_points || 0}</div></div>
        <div class="glass rounded-2xl p-4"><div class="text-xs text-slate-400">Odaklanma Süresi</div><div class="text-2xl font-black mt-1 text-pink-300">⏱ ${p.total_focus_minutes || 0} dk</div><div class="text-[11px] text-slate-300 mt-1">Pomodoro + Sınav</div></div>
        <div class="glass rounded-2xl p-4"><div class="text-xs text-slate-400">Bekleyen Görevler</div><div class="text-2xl font-black mt-1 text-emerald-300">${pendingHw.length} Ödev</div><div class="text-[11px] text-amber-200 mt-1">${dueMistakes.length} Tekrar Sorusu</div></div>
      </div>

      <!-- DERS LİNKİ, KAYNAKLAR VE TELAFİ TALEBİ -->
      <div class="grid md:grid-cols-2 gap-4">
        <div class="glass rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-base">💻 Canlı Ders & Kaynak Kutum</h3>
            <button id="btn-req-lesson" class="dp-btn dp-btn-ghost !py-1.5 !px-3 text-xs">📅 Ders / Telafi İste</button>
          </div>
          ${p.meeting_link ? `<a href="${esc(p.meeting_link)}" target="_blank" class="dp-btn dp-btn-emerald w-full">🚀 Canlı Derse Katıl (Zoom/Meet)</a>` : `<p class="text-xs text-slate-400">Öğretmenin henüz canlı ders linki eklemedi.</p>`}
          ${resources.length ? `<div class="space-y-1.5 pt-2 border-t border-white/10">${resources.map((r) => `<a href="${esc(r.url)}" target="_blank" class="block p-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-indigo-200 truncate">📎 ${esc(r.title)}</a>`).join("")}</div>` : ""}
          ${S.lessonRequests.length ? `<div class="pt-2 border-t border-white/10 space-y-1"><div class="text-[11px] text-slate-400 font-bold">Son Ders Taleplerin:</div>${S.lessonRequests.slice(0, 3).map((lr) => `<div class="text-xs flex justify-between bg-white/5 px-2.5 py-1.5 rounded-lg"><span>${lr.lesson_date} ${esc(lr.lesson_time || "")}</span><span class="${lr.status === "approved" ? "text-emerald-300" : "text-amber-300"} font-bold">${lr.status === "approved" ? "Onaylandı ✅" : "Bekliyor ⏳"}</span></div>`).join("")}</div>` : ""}
        </div>

        <!-- AI HAFTALIK ROTA -->
        <div class="glass rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-base">🤖 AI Haftalık Çalışma Rotam</h3>
            <button id="btn-gen-route" class="dp-btn dp-btn-primary !py-1.5 !px-3 text-xs">✨ Rota Oluştur</button>
          </div>
          <div id="ai-route-box" class="text-xs text-slate-300 space-y-2">
            ${S.aiRoute ? renderRouteHtml(S.aiRoute) : `<p class="text-slate-400">Son yanlış sorularına ve soru kayıtlarına göre yapay zekanın sana özel haftalık çalışma planı çıkarması için <b>Rota Oluştur</b>'a tıkla.</p>`}
          </div>
        </div>
      </div>

      <!-- TEKRAR HATIRLATICI -->
      ${dueMistakes.length ? `<div class="glass rounded-2xl p-5 border-amber-400/30">
        <h3 class="font-bold text-amber-300 mb-2">🔔 Tekrar Zamanı Gelen Hata Defteri Soruların (${dueMistakes.length})</h3>
        <div class="grid sm:grid-cols-2 gap-2">${dueMistakes.slice(0, 4).map((m) => `<div class="p-3 rounded-xl bg-white/5 flex items-center justify-between gap-2"><div><div class="text-xs font-bold">${esc(m.subject)} · ${esc(m.topic)}</div><div class="text-[11px] text-slate-400">${esc(m.ai_analysis?.missing_concept || "Tekrar çözmeye hazır mısın?")}</div></div><button data-goto-mistakes class="dp-btn dp-btn-ghost !py-1 !px-2.5 text-xs">İncele</button></div>`).join("")}</div>
      </div>` : ""}

      <!-- KİŞİSEL ROZET VİTRİNİ -->
      <div class="glass rounded-2xl p-5">
        <h3 class="font-bold text-base mb-3">🏆 Kişisel Rozet Vitrinim</h3>
        <div class="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
          ${badges.map((b) => `<div class="p-2.5 rounded-2xl text-center border ${b.earned ? "bg-indigo-500/20 border-indigo-400/50" : "bg-white/5 border-white/5 opacity-45"}" title="${esc(b.desc)}">
            <div class="text-2xl">${b.icon}</div>
            <div class="text-[11px] font-bold mt-1 leading-tight">${esc(b.title)}</div>
          </div>`).join("")}
        </div>
      </div>
    </div>`;

    root.querySelectorAll("[data-goto-mistakes]").forEach((b) => (b.onclick = () => { S.tab = "mistakes"; renderNav(); renderMain(); }));

    $("btn-gen-route").onclick = async () => {
      const box = $("ai-route-box");
      box.innerHTML = `<div class="animate-pulse text-indigo-300">⚡ Yapay zeka verilerini analiz edip planını hazırlıyor...</div>`;
      try {
        S.aiRoute = await AI.generateWeeklyRoute(S.studio.gemini_api_key, S.profile, S.logs, S.mistakes, S.exams);
        box.innerHTML = renderRouteHtml(S.aiRoute);
      } catch (err) {
        box.innerHTML = `<div class="text-red-300">${esc(err.message)}</div>`;
      }
    };

    $("btn-req-lesson").onclick = () => {
      openModal("📅 Ek Ders / Telafi Talebi", `
        <form id="req-lesson-form" class="space-y-3">
          <div><label class="text-xs text-slate-300 block mb-1">İstediğin Tarih</label><input id="rl-date" type="date" value="${todayStr()}" required class="dp-input"/></div>
          <div><label class="text-xs text-slate-300 block mb-1">Uygun Saat</label><input id="rl-time" type="text" placeholder="Örn: 18:30" required class="dp-input"/></div>
          <div><label class="text-xs text-slate-300 block mb-1">Notun (Hangi konu / neden)</label><textarea id="rl-note" rows="3" placeholder="Örn: Üçgenler sınavım var, ekstra tekrar yapabilir miyiz?" class="dp-input"></textarea></div>
          <button type="submit" class="dp-btn dp-btn-primary w-full">Talebi Öğretmenime Gönder</button>
        </form>`);
      $("req-lesson-form").onsubmit = async (e) => {
        e.preventDefault();
        const d = $("rl-date").value, t = $("rl-time").value.trim(), n = $("rl-note").value.trim();
        const { error } = await sb.from("lessons_billing").insert({
          student_id: S.profile.id, lesson_date: d, lesson_time: t, status: "requested", fee_amount: 0, payment_status: "na", student_request_note: n
        });
        if (error) return toast(error.message, "error");
        await NOTIFY.notifyTeachers(sb, S.profile, "Ders / Telafi Talebi", `${d} saat ${t} için talep gönderdi. ${n}`, "lesson");
        closeModal();
        toast("Ders talebin öğretmenine iletildi!", "success");
        await loadAllData();
        renderMain();
      };
    };
  }

  function renderRouteHtml(r) {
    return `
      <p class="text-slate-200 leading-relaxed">${esc(r.summary)}</p>
      ${Array.isArray(r.urgent_topics) && r.urgent_topics.length ? `<div class="flex flex-wrap gap-1.5">${r.urgent_topics.map((t) => `<span class="px-2 py-0.5 rounded-lg bg-pink-500/25 text-pink-200 font-bold">🔥 ${esc(t)}</span>`).join("")}</div>` : ""}
      <div class="space-y-1 max-h-44 overflow-y-auto pr-1">
        ${(r.daily_plan || []).map((d) => `<div class="p-2 rounded-xl bg-white/5"><b class="text-indigo-300">${esc(d.day)}:</b> ${esc(d.task)}</div>`).join("")}
      </div>
      ${r.teacher_note ? `<div class="p-2 rounded-xl bg-emerald-500/15 text-emerald-200"><b>Öğretmen Notu:</b> ${esc(r.teacher_note)}</div>` : ""}`;
  }

  // --- SORU TAKİP ---
  function renderStudentQuestions(root) {
    const cur = CUR.getStudentCurriculum(S.profile.grade, S.profile.track, S.customCurriculum, S.profile.cross_grades);
    const secKeys = Object.keys(cur);

    root.innerHTML = `<div class="grid lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit">
        <h3 class="font-bold text-base mb-4">📝 Günlük Soru Kaydı Ekle</h3>
        <form id="qlog-form" class="space-y-3">
          <div class="grid grid-cols-2 gap-2.5">
            <div><label class="text-xs text-slate-300 block mb-1">Tarih</label><input id="ql-date" type="date" value="${todayStr()}" class="dp-input" required/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Bölüm / Sınav</label><select id="ql-sec" class="dp-input">${secKeys.map((k) => `<option value="${esc(k)}">${esc(cur[k].title)}</option>`).join("")}</select></div>
          </div>
          <div><label class="text-xs text-slate-300 block mb-1">Ders</label><select id="ql-subj" class="dp-input"></select></div>
          <div><label class="text-xs text-slate-300 block mb-1">Konu</label><select id="ql-topic" class="dp-input"></select></div>
          <div class="grid grid-cols-3 gap-2">
            <div><label class="text-xs text-emerald-300 block mb-1">Doğru</label><input id="ql-d" type="number" min="0" value="0" class="dp-input" required/></div>
            <div><label class="text-xs text-red-300 block mb-1">Yanlış</label><input id="ql-y" type="number" min="0" value="0" class="dp-input" required/></div>
            <div><label class="text-xs text-amber-300 block mb-1">Boş</label><input id="ql-b" type="number" min="0" value="0" class="dp-input" required/></div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="text-xs text-slate-300 block mb-1">Süre (dk)</label><input id="ql-dur" type="number" min="0" value="30" class="dp-input"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Kısa Not</label><input id="ql-note" type="text" placeholder="Test 3-4..." class="dp-input"/></div>
          </div>
          <button type="submit" class="dp-btn dp-btn-primary w-full">Kaydet (+20 XP)</button>
        </form>
      </div>

      <div class="lg:col-span-7 glass rounded-2xl p-5">
        <h3 class="font-bold text-base mb-4">📚 Son Soru Kayıtlarım (${S.logs.length})</h3>
        <div class="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          ${S.logs.length ? S.logs.map((l) => {
            const tot = (l.correct_count || 0) + (l.wrong_count || 0) + (l.blank_count || 0);
            return `<div class="p-3.5 rounded-2xl glass-soft flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-2 py-0.5 rounded-lg bg-indigo-500/25 text-indigo-200 text-[11px] font-bold">${esc(l.exam_type)}</span>
                  <span class="font-bold text-sm">${esc(l.subject)}</span>
                  <span class="text-xs text-slate-300">· ${esc(l.topic)}</span>
                </div>
                <div class="text-xs text-slate-400 mt-1">${l.log_date} · Toplam <b>${tot}</b> soru (<span class="text-emerald-300">${l.correct_count}D</span> <span class="text-red-300">${l.wrong_count}Y</span> <span class="text-amber-300">${l.blank_count}B</span>) ${l.notes ? `· ${esc(l.notes)}` : ""}</div>
              </div>
              <button data-del-log="${l.id}" class="text-xs text-red-300 hover:text-red-200 px-2 py-1">Sil</button>
            </div>`;
          }).join("") : `<p class="text-sm text-slate-400">Henüz soru kaydı girmedin. Soldaki formdan ilk kaydını ekleyebilirsin!</p>`}
        </div>
      </div>
    </div>`;

    const fillSubjects = () => {
      const sec = cur[$("ql-sec").value];
      const subjs = sec ? Object.keys(sec.subjects) : [];
      $("ql-subj").innerHTML = subjs.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
      fillTopics();
    };
    const fillTopics = () => {
      const sec = cur[$("ql-sec").value];
      const topics = sec?.subjects[$("ql-subj").value] || [];
      $("ql-topic").innerHTML = topics.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
    };
    $("ql-sec").onchange = fillSubjects;
    $("ql-subj").onchange = fillTopics;
    fillSubjects();

    $("qlog-form").onsubmit = async (e) => {
      e.preventDefault();
      const d = Number($("ql-d").value) || 0, y = Number($("ql-y").value) || 0, b = Number($("ql-b").value) || 0;
      if (d + y + b <= 0) return toast("En az 1 soru girmelisin.", "error");
      const secKey = $("ql-sec").value;
      const examType = cur[secKey]?.examType || "GENEL";
      const subject = $("ql-subj").value;
      const topic = $("ql-topic").value;

      const { error } = await sb.from("question_logs").insert({
        student_id: S.profile.id, log_date: $("ql-date").value, exam_type: examType, subject, topic,
        correct_count: d, wrong_count: y, blank_count: b, duration_min: Number($("ql-dur").value) || 0, notes: $("ql-note").value.trim()
      });
      if (error) return toast(error.message, "error");
      await bumpStudentActivity(20);
      await NOTIFY.notifyTeachers(sb, S.profile, "Yeni Soru Kaydı", `${subject} (${topic}): ${d}D ${y}Y ${b}B çözdü.`, "question");
      toast("Soru kaydı eklendi ve öğretmenine bildirildi!", "success");
      await loadAllData();
      renderMain();
    };

    root.querySelectorAll("[data-del-log]").forEach((btn) => {
      btn.onclick = async () => {
        await sb.from("question_logs").delete().eq("id", btn.dataset.delLog);
        await loadAllData();
        renderMain();
      };
    });
  }

  // --- DİJİTAL HATA DEFTERİ (AI ANALİZLİ) ---
  function renderStudentMistakes(root) {
    root.innerHTML = `<div class="grid lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit space-y-3">
        <h3 class="font-bold text-base">🔍 Yanlış / Boş Soru Yükle (Hızlı AI)</h3>
        <p class="text-xs text-slate-300">Fotoğraf otomatik sıkıştırılır (~140 KB) ve 1–2 saniyede eksik konu analizi çıkarılır.</p>
        <div>
          <label class="text-xs text-slate-300 block mb-1">Soru Fotoğrafı (Kamera veya Galeri)</label>
          <input id="ms-file" type="file" accept="image/*" class="dp-input text-xs"/>
        </div>
        <div id="ms-preview" class="hidden"><img id="ms-preview-img" class="w-full max-h-52 object-contain rounded-xl bg-black/40 border border-white/10"/><div id="ms-size" class="text-[11px] text-emerald-300 mt-1"></div></div>
        <div>
          <label class="text-xs text-slate-300 block mb-1">Nerede takıldın? (İsteğe bağlı)</label>
          <textarea id="ms-note" rows="2" placeholder="Örn: Formülü hatırlayamadım / şıklar arasında kaldım..." class="dp-input"></textarea>
        </div>
        <button id="btn-analyze-mistake" class="dp-btn dp-btn-primary w-full">⚡ AI ile Analiz Et ve Kaydet</button>
        <div id="ms-status" class="text-xs text-indigo-200 hidden"></div>
      </div>

      <div class="lg:col-span-7 glass rounded-2xl p-5 space-y-3">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h3 class="font-bold text-base">📓 Hata Defterim (${S.mistakes.length})</h3>
          <span class="text-xs text-slate-300">Takılıyorum: <b class="text-amber-300">${S.mistakes.filter((m) => m.status === "stuck").length}</b> · Öğrendim: <b class="text-emerald-300">${S.mistakes.filter((m) => m.status === "learned").length}</b></span>
        </div>
        <div class="space-y-3 max-h-[650px] overflow-y-auto pr-1">
          ${S.mistakes.length ? S.mistakes.map((m) => renderMistakeCard(m, false)).join("") : `<p class="text-sm text-slate-400">Henüz hata defterinde soru yok. Yanlış yaptığın bir sorunun fotoğrafını atarak başla!</p>`}
        </div>
      </div>
    </div>`;

    $("ms-file").onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      S.pendingMistakeImg = await AI.compressImage(f, 1024, 0.72);
      $("ms-preview-img").src = S.pendingMistakeImg.dataUrl;
      $("ms-size").textContent = `⚡ Hız için sıkıştırıldı: ${S.pendingMistakeImg.sizeKB} KB`;
      $("ms-preview").classList.remove("hidden");
    };

    $("btn-analyze-mistake").onclick = async () => {
      const note = $("ms-note").value.trim();
      if (!S.pendingMistakeImg && !note) return toast("Fotoğraf yükle veya soruyu not olarak yaz.", "error");
      const st = $("ms-status");
      st.classList.remove("hidden");
      st.textContent = "⚡ Fotoğraf yükleniyor ve yapay zeka analiz ediyor...";
      $("btn-analyze-mistake").disabled = true;

      try {
        const [imgUrl, analysis] = await Promise.all([
          S.pendingMistakeImg ? AI.uploadCompressedImage(sb, S.profile.id, "mistakes", S.pendingMistakeImg) : Promise.resolve(null),
          AI.analyzeMistake(S.studio.gemini_api_key, S.pendingMistakeImg, S.profile.grade, S.profile.track, note)
        ]);

        const nextDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
        const { error } = await sb.from("mistakes").insert({
          student_id: S.profile.id,
          exam_type: analysis.exam_type || "GENEL",
          subject: analysis.subject || "Genel",
          topic: analysis.topic || "Konu Analizi",
          image_url: imgUrl,
          student_note: note,
          ai_analysis: analysis,
          status: "stuck",
          next_review_date: nextDate
        });
        if (error) throw error;
        await bumpStudentActivity(25);
        await NOTIFY.notifyTeachers(sb, S.profile, "Yeni Yanlış Soru (AI Analizli)", `${analysis.subject} - ${analysis.topic}: Eksik kazanım -> ${analysis.missing_concept}`, "mistake");
        S.pendingMistakeImg = null;
        toast("Soru analiz edildi ve Hata Defterine kaydedildi!", "success");
        await loadAllData();
        renderMain();
      } catch (err) {
        st.textContent = "Hata: " + err.message;
        toast(err.message, "error");
      } finally {
        $("btn-analyze-mistake").disabled = false;
      }
    };

    bindMistakeActions(root);
  }

  function renderMistakeCard(m, readonly = false) {
    const a = m.ai_analysis || {};
    const learned = m.status === "learned";
    return `<div class="p-4 rounded-2xl glass-soft space-y-2.5 border ${learned ? "border-emerald-400/30" : "border-amber-400/25"}">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="px-2 py-0.5 rounded-lg text-[11px] font-bold ${learned ? "bg-emerald-500/25 text-emerald-200" : "bg-amber-500/25 text-amber-200"}">${learned ? "✅ Öğrendim" : "🔁 Takılıyorum"}</span>
          <span class="font-bold text-sm ml-1.5">${esc(m.subject)} · ${esc(m.topic)}</span>
        </div>
        <span class="text-[11px] text-slate-400">Tekrar: ${m.next_review_date || "-"}</span>
      </div>
      ${m.image_url ? `<a href="${esc(m.image_url)}" target="_blank"><img src="${esc(m.image_url)}" class="w-full max-h-56 object-contain rounded-xl bg-black/40 border border-white/10"/></a>` : ""}
      ${m.student_note ? `<div class="text-xs text-slate-300"><b>Not:</b> ${esc(m.student_note)}</div>` : ""}
      <div class="p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/25 text-xs space-y-1.5 leading-relaxed">
        ${a.missing_concept ? `<div><b class="text-pink-300">🎯 Eksik Kazanım:</b> ${esc(a.missing_concept)}</div>` : ""}
        ${a.mistake_reason ? `<div><b class="text-amber-300">💡 Neden Takılmış Olabilirsin:</b> ${esc(a.mistake_reason)}</div>` : ""}
        ${a.short_solution ? `<div><b class="text-emerald-300">✏️ Çözüm İpucu:</b> ${esc(a.short_solution)}</div>` : ""}
        ${a.study_plan ? `<div><b class="text-indigo-200">🗺️ Çalışma Önerisi:</b> ${esc(a.study_plan)}</div>` : ""}
      </div>
      ${!readonly ? `<div class="flex flex-wrap gap-2 pt-1">
        <button data-toggle-mistake="${m.id}" data-next="${learned ? "stuck" : "learned"}" class="dp-btn ${learned ? "dp-btn-ghost" : "dp-btn-emerald"} !py-1.5 !px-3 text-xs">${learned ? "Tekrar Listesine Al" : "✅ Öğrendim"}</button>
        <button data-snooze-mistake="${m.id}" class="dp-btn dp-btn-ghost !py-1.5 !px-3 text-xs">🔁 7 Gün Sonra Hatırlat</button>
        <button data-del-mistake="${m.id}" class="dp-btn dp-btn-danger !py-1.5 !px-3 text-xs ml-auto">Sil</button>
      </div>` : ""}
    </div>`;
  }

  function bindMistakeActions(root) {
    root.querySelectorAll("[data-toggle-mistake]").forEach((b) => {
      b.onclick = async () => {
        await sb.from("mistakes").update({ status: b.dataset.next }).eq("id", b.dataset.toggleMistake);
        toast("Durum güncellendi!", "success");
        await loadAllData();
        renderMain();
      };
    });
    root.querySelectorAll("[data-snooze-mistake]").forEach((b) => {
      b.onclick = async () => {
        const d7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        await sb.from("mistakes").update({ next_review_date: d7 }).eq("id", b.dataset.snoozeMistake);
        toast("7 gün sonrasına tekrar hatırlatıcı kuruldu.", "info");
        await loadAllData();
        renderMain();
      };
    });
    root.querySelectorAll("[data-del-mistake]").forEach((b) => {
      b.onclick = async () => {
        await sb.from("mistakes").delete().eq("id", b.dataset.delMistake);
        await loadAllData();
        renderMain();
      };
    });
  }

  // --- DENEME SINAVLARI & OTOMATİK KARNE OKUMA ---
  function renderStudentExams(root) {
    const p = S.profile;
    const examChoices = p.grade === 8 ? ["LGS"] : p.grade === 12 ? ["TYT", "AYT"] : ["GENEL", "LGS", "TYT"];
    if (!examChoices.includes(S.pendingExamType)) S.pendingExamType = examChoices[0];
    const tpl = CUR.getExamTemplate(S.pendingExamType === "GENEL" ? "LGS" : S.pendingExamType, p.track || "SAY");

    root.innerHTML = `<div class="space-y-5">
      <div class="grid lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 glass rounded-2xl p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-base">📊 Deneme Sonucu Ekle</h3>
            <span class="text-[11px] px-2 py-0.5 rounded-lg bg-indigo-500/25 text-indigo-200">${tpl.penalty} Yanlış = 1 Doğru</span>
          </div>

          <div class="p-3 rounded-2xl bg-gradient-to-r from-indigo-500/20 to-pink-500/20 border border-indigo-400/30 space-y-2">
            <div class="text-xs font-bold">📸 Karne Fotoğrafından Otomatik Oku (AI)</div>
            <input id="ex-scan-file" type="file" accept="image/*" class="dp-input text-xs"/>
            <div id="ex-scan-status" class="text-[11px] text-amber-200 hidden"></div>
          </div>

          <form id="exam-form" class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <div><label class="text-xs text-slate-300 block mb-1">Sınav Türü</label>
                <select id="ex-type" class="dp-input">${examChoices.map((c) => `<option value="${c}" ${c === S.pendingExamType ? "selected" : ""}>${c}</option>`).join("")}</select>
              </div>
              <div><label class="text-xs text-slate-300 block mb-1">Tarih</label><input id="ex-date" type="date" value="${todayStr()}" class="dp-input" required/></div>
            </div>
            <div><label class="text-xs text-slate-300 block mb-1">Deneme Adı / Yayın</label><input id="ex-name" type="text" placeholder="Örn: Özdebir TG-3" required class="dp-input"/></div>

            <div class="space-y-2">
              <div class="grid grid-cols-12 gap-1 text-[11px] text-slate-400 px-1"><div class="col-span-5">Ders</div><div class="col-span-2 text-center">D</div><div class="col-span-2 text-center">Y</div><div class="col-span-3 text-right">Net</div></div>
              ${tpl.subjects.map((sub, i) => `
                <div class="grid grid-cols-12 gap-1.5 items-center bg-white/5 p-2 rounded-xl">
                  <div class="col-span-5 text-xs font-semibold truncate" title="${esc(sub.name)}">${esc(sub.name)} <span class="text-[10px] text-slate-400">(${sub.max})</span></div>
                  <input data-ex-d="${i}" type="number" min="0" max="${sub.max}" value="0" class="col-span-2 dp-input !p-1.5 text-center text-xs"/>
                  <input data-ex-y="${i}" type="number" min="0" max="${sub.max}" value="0" class="col-span-2 dp-input !p-1.5 text-center text-xs"/>
                  <div id="ex-net-${i}" class="col-span-3 text-right text-xs font-extrabold text-emerald-300">0.00</div>
                </div>`).join("")}
            </div>

            <div class="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-between">
              <span class="text-xs font-bold">TOPLAM NET</span>
              <span id="ex-total-net" class="text-xl font-black text-emerald-300">0.00</span>
            </div>
            <button type="submit" class="dp-btn dp-btn-primary w-full">Denemeyi Kaydet</button>
          </form>
        </div>

        <div class="lg:col-span-7 space-y-4">
          <div class="glass rounded-2xl p-5">
            <h3 class="font-bold text-base mb-3">📈 Net Artış / Azalış Grafiğim</h3>
            <div class="h-64"><canvas id="student-exam-chart"></canvas></div>
          </div>
          <div class="glass rounded-2xl p-5">
            <h3 class="font-bold text-base mb-3">📋 Geçmiş Denemelerim (${S.exams.length})</h3>
            <div class="space-y-2 max-h-72 overflow-y-auto">
              ${S.exams.length ? [...S.exams].reverse().map((ex) => `
                <div class="p-3 rounded-xl glass-soft flex items-center justify-between gap-2">
                  <div>
                    <div class="text-sm font-bold"><span class="px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-200 text-[11px] mr-1.5">${esc(ex.exam_type)}</span>${esc(ex.exam_name)}</div>
                    <div class="text-[11px] text-slate-400 mt-1">${ex.exam_date} · ${Object.entries(ex.details || {}).map(([k, v]) => `${k}: ${v.net}`).join(" | ")}</div>
                  </div>
                  <div class="text-right shrink-0">
                    <div class="text-lg font-black text-emerald-300">${ex.total_net} Net</div>
                    <button data-del-exam="${ex.id}" class="text-[11px] text-red-300">Sil</button>
                  </div>
                </div>`).join("") : `<p class="text-xs text-slate-400">Henüz deneme eklemedin.</p>`}
            </div>
          </div>
        </div>
      </div>
    </div>`;

    const recalc = () => {
      let tot = 0;
      tpl.subjects.forEach((_, i) => {
        const d = Number(root.querySelector(`[data-ex-d="${i}"]`)?.value) || 0;
        const y = Number(root.querySelector(`[data-ex-y="${i}"]`)?.value) || 0;
        const net = CUR.calculateNet(d, y, tpl.penalty);
        tot += net;
        const el = $(`ex-net-${i}`);
        if (el) el.textContent = net.toFixed(2);
      });
      $("ex-total-net").textContent = tot.toFixed(2);
    };

    root.querySelectorAll("[data-ex-d],[data-ex-y]").forEach((inp) => (inp.oninput = recalc));
    $("ex-type").onchange = () => { S.pendingExamType = $("ex-type").value; renderMain(); };

    // Fotoğraftan AI Karne Okuma
    $("ex-scan-file").onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const st = $("ex-scan-status");
      st.classList.remove("hidden");
      st.textContent = "⚡ Karne fotoğrafı sıkıştırılıp yapay zeka ile okunuyor...";
      try {
        const comp = await AI.compressImage(f, 1280, 0.78);
        const parsed = await AI.parseExamScorecard(S.studio.gemini_api_key, comp, S.pendingExamType, p.track || "SAY");
        if (parsed.exam_name) $("ex-name").value = parsed.exam_name;
        const map = parsed.subjects || {};
        tpl.subjects.forEach((sub, i) => {
          const matchKey = Object.keys(map).find((k) => k.toLowerCase().includes(sub.name.toLowerCase().slice(0, 4)));
          if (matchKey && map[matchKey]) {
            root.querySelector(`[data-ex-d="${i}"]`).value = Number(map[matchKey].d) || 0;
            root.querySelector(`[data-ex-y="${i}"]`).value = Number(map[matchKey].y) || 0;
          }
        });
        recalc();
        st.textContent = "✅ Karne okundu! Değerleri kontrol edip 'Denemeyi Kaydet'e basabilirsin.";
      } catch (err) {
        st.textContent = "Okuma hatası: " + err.message;
        toast(err.message, "error");
      }
    };

    $("exam-form").onsubmit = async (e) => {
      e.preventDefault();
      const details = {};
      let totalNet = 0;
      tpl.subjects.forEach((sub, i) => {
        const d = Number(root.querySelector(`[data-ex-d="${i}"]`).value) || 0;
        const y = Number(root.querySelector(`[data-ex-y="${i}"]`).value) || 0;
        const net = CUR.calculateNet(d, y, tpl.penalty);
        details[sub.name] = { d, y, net };
        totalNet += net;
      });
      totalNet = Math.round(totalNet * 100) / 100;

      const { error } = await sb.from("exams").insert({
        student_id: p.id, exam_type: $("ex-type").value, exam_name: $("ex-name").value.trim(),
        exam_date: $("ex-date").value, details, total_net: totalNet
      });
      if (error) return toast(error.message, "error");
      await bumpStudentActivity(35);
      await NOTIFY.notifyTeachers(sb, p, "Yeni Deneme Sonucu", `${$("ex-type").value} - ${$("ex-name").value.trim()}: ${totalNet} Net`, "exam");
      toast("Deneme kaydedildi!", "success");
      await loadAllData();
      renderMain();
    };

    root.querySelectorAll("[data-del-exam]").forEach((b) => {
      b.onclick = async () => {
        await sb.from("exams").delete().eq("id", b.dataset.delExam);
        await loadAllData();
        renderMain();
      };
    });

    drawExamChart("student-exam-chart", S.exams);
  }

  function drawExamChart(canvasId, exams) {
    const el = $(canvasId);
    if (!el || !window.Chart) return;
    if (activeChart) { activeChart.destroy(); activeChart = null; }
    const types = [...new Set(exams.map((x) => x.exam_type))];
    const colors = { LGS: "#818cf8", TYT: "#34d399", AYT: "#f472b6", GENEL: "#fbbf24" };
    const labels = exams.map((e) => `${e.exam_name.slice(0, 14)} (${e.exam_date.slice(5)})`);
    const datasets = (types.length ? types : ["TYT"]).map((t) => ({
      label: `${t} Net`,
      data: exams.map((e) => (e.exam_type === t ? Number(e.total_net) : null)),
      borderColor: colors[t] || "#818cf8",
      backgroundColor: (colors[t] || "#818cf8") + "33",
      spanGaps: true,
      tension: 0.35,
      fill: true,
      pointRadius: 5
    }));
    activeChart = new Chart(el, {
      type: "line",
      data: { labels: labels.length ? labels : ["Henüz veri yok"], datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: "#e2e8f0" } } },
        scales: {
          x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" } },
          y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" }, beginAtZero: true }
        }
      }
    });
  }

  // --- MÜFREDAT KONU İLERLEME HARİTASI ---
  function renderStudentCurriculum(root, targetProfile = null, targetProgress = null, canPlay = true) {
    const prof = targetProfile || S.profile;
    const progList = targetProgress || S.progress;
    const cur = CUR.getStudentCurriculum(prof.grade, prof.track, S.customCurriculum, prof.cross_grades);
    const progMap = {};
    progList.forEach((r) => { progMap[`${r.exam_type}__${r.subject}__${r.topic}`] = r.status; });

    const statusMeta = {
      not_started: { label: "İşlenmedi", cls: "bg-slate-700/60 text-slate-300", next: "in_progress" },
      in_progress: { label: "İşleniyor", cls: "bg-indigo-500/35 text-indigo-200", next: "needs_review" },
      needs_review: { label: "Tekrar Gerekli", cls: "bg-amber-500/35 text-amber-200", next: "completed" },
      completed: { label: "Tamamlandı ✅", cls: "bg-emerald-500/35 text-emerald-200", next: "not_started" }
    };

    root.innerHTML = `<div class="space-y-5">
      <div class="glass rounded-2xl p-4 flex items-center justify-between flex-wrap gap-2">
        <div><h3 class="font-bold text-base">🗺️ Konu İlerleme Haritası (${CUR.getGradeLabel(prof.grade, prof.track)})</h3><p class="text-xs text-slate-300">Konunun yanındaki durum butonuna tıklayarak ilerleyişi güncelleyebilirsin.</p></div>
      </div>
      ${Object.entries(cur).map(([secKey, sec]) => `
        <div class="glass rounded-2xl p-5 space-y-4">
          <h4 class="font-extrabold text-indigo-300 text-base border-b border-white/10 pb-2">${esc(sec.title)}</h4>
          <div class="grid md:grid-cols-2 gap-4">
            ${Object.entries(sec.subjects).map(([subj, topics]) => {
              const doneCount = topics.filter((t) => progMap[`${sec.examType}__${subj}__${t}`] === "completed").length;
              const pct = topics.length ? Math.round((doneCount / topics.length) * 100) : 0;
              return `<div class="p-4 rounded-2xl glass-soft space-y-2.5">
                <div class="flex items-center justify-between"><span class="font-bold text-sm">${esc(subj)}</span><span class="text-xs text-emerald-300 font-bold">${doneCount}/${topics.length} (%${pct})</span></div>
                <div class="h-1.5 bg-white/10 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-indigo-400 to-emerald-400" style="width:${pct}%"></div></div>
                <div class="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  ${topics.map((t) => {
                    const st = progMap[`${sec.examType}__${subj}__${t}`] || "not_started";
                    const meta = statusMeta[st];
                    return `<div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/50 text-xs">
                      <span class="truncate">${esc(t)}</span>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button data-tp-grade="${sec.grade}" data-tp-exam="${esc(sec.examType)}" data-tp-subj="${esc(subj)}" data-tp-topic="${esc(t)}" data-tp-next="${meta.next}" class="px-2 py-1 rounded-lg font-bold text-[11px] ${meta.cls}">${meta.label}</button>
                        ${canPlay ? `<button data-play-sec="${esc(secKey)}" data-play-subj="${esc(subj)}" data-play-topic="${esc(t)}" class="px-2 py-1 rounded-lg bg-pink-500/25 text-pink-200 font-bold text-[11px]" title="Bu konuda oyun oyna">🎮</button>` : ""}
                      </div>
                    </div>`;
                  }).join("")}
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>`).join("")}
    </div>`;

    root.querySelectorAll("[data-tp-topic]").forEach((btn) => {
      btn.onclick = async () => {
        await sb.from("topic_progress").upsert({
          student_id: prof.id,
          grade: Number(btn.dataset.tpGrade),
          exam_type: btn.dataset.tpExam,
          subject: btn.dataset.tpSubj,
          topic: btn.dataset.tpTopic,
          status: btn.dataset.tpNext,
          updated_at: new Date().toISOString()
        }, { onConflict: "student_id,exam_type,subject,topic" });
        if (isTeacher()) {
          await NOTIFY.notifyStudent(sb, prof, S.profile, "Konu Durumu Güncellendi", `${btn.dataset.tpSubj} - ${btn.dataset.tpTopic} durumu güncellendi.`, "progress");
          renderTeacherStudentDetail($("main-content"));
        } else {
          await loadAllData();
          renderMain();
        }
      };
    });

    root.querySelectorAll("[data-play-topic]").forEach((btn) => {
      btn.onclick = () => {
        S.gameSelection = { secKey: btn.dataset.playSec, subject: btn.dataset.playSubj, topic: btn.dataset.playTopic, gameType: "quiz" };
        S.tab = "games";
        renderNav();
        renderMain();
      };
    });
  }

  // --- HER KONUYA ÖZEL OYUN ALANI ---
  function renderStudentGames(root) {
    const cur = CUR.getStudentCurriculum(S.profile.grade, S.profile.track, S.customCurriculum, S.profile.cross_grades);
    const secKeys = Object.keys(cur);
    if (!S.gameSelection.secKey || !cur[S.gameSelection.secKey]) S.gameSelection.secKey = secKeys[0];

    root.innerHTML = `<div class="grid lg:grid-cols-12 gap-5">
      <div class="lg:col-span-4 glass rounded-2xl p-5 h-fit space-y-3">
        <h3 class="font-bold text-base">🎮 Konuya Özel Oyun Seç</h3>
        <div><label class="text-xs text-slate-300 block mb-1">Bölüm</label><select id="gm-sec" class="dp-input">${secKeys.map((k) => `<option value="${esc(k)}" ${k === S.gameSelection.secKey ? "selected" : ""}>${esc(cur[k].title)}</option>`).join("")}</select></div>
        <div><label class="text-xs text-slate-300 block mb-1">Ders</label><select id="gm-subj" class="dp-input"></select></div>
        <div><label class="text-xs text-slate-300 block mb-1">Konu</label><select id="gm-topic" class="dp-input"></select></div>
        <div><label class="text-xs text-slate-300 block mb-1">Oyun Modu</label>
          <select id="gm-type" class="dp-input">
            <option value="quiz">⚡ Zamana Karşı Quiz</option>
            <option value="tf">🌧️ Doğru - Yanlış Yağmuru</option>
            <option value="match">🧩 Kavram - Formül Eşleştirme</option>
            <option value="memory">🃏 Hafıza Kartları</option>
          </select>
        </div>
        <div class="flex gap-2 pt-1">
          <button id="btn-start-game" class="dp-btn dp-btn-primary flex-1">🚀 Oyna</button>
          <button id="btn-refresh-game" class="dp-btn dp-btn-ghost !px-3" title="Yeni AI Soruları Üret">🔄</button>
        </div>
        <p class="text-[11px] text-slate-400">Oyunlar akıllı önbellek sayesinde saniyeler içinde açılır. İstediğinde 🔄 tuşuyla yepyeni sorular üretebilirsin!</p>
      </div>

      <div class="lg:col-span-8 glass rounded-2xl p-5 min-h-[380px] flex flex-col justify-center" id="game-stage">
        <div class="text-center space-y-2">
          <div class="text-5xl">🕹️</div>
          <h4 class="font-bold text-lg">Sıkıldığında Eğlenerek Pekiştir!</h4>
          <p class="text-xs text-slate-300 max-w-md mx-auto">Soldan istediğin dersi, konuyu ve oyun modunu seçip <b>Oyna</b>'ya bas. Her oyunda XP kazanıp özel arka plan temalarının kilidini açabilirsin.</p>
        </div>
      </div>
    </div>`;

    const fillS = () => {
      const sec = cur[$("gm-sec").value];
      const subs = Object.keys(sec.subjects);
      $("gm-subj").innerHTML = subs.map((s) => `<option value="${esc(s)}" ${s === S.gameSelection.subject ? "selected" : ""}>${esc(s)}</option>`).join("");
      fillT();
    };
    const fillT = () => {
      const sec = cur[$("gm-sec").value];
      const topics = sec.subjects[$("gm-subj").value] || [];
      $("gm-topic").innerHTML = topics.map((t) => `<option value="${esc(t)}" ${t === S.gameSelection.topic ? "selected" : ""}>${esc(t)}</option>`).join("");
    };
    $("gm-sec").onchange = fillS;
    $("gm-subj").onchange = fillT;
    $("gm-type").value = S.gameSelection.gameType || "quiz";
    fillS();

    const launch = async (forceNew = false) => {
      const sec = cur[$("gm-sec").value];
      const subject = $("gm-subj").value;
      const topic = $("gm-topic").value;
      const gameType = $("gm-type").value;
      const stage = $("game-stage");
      stage.innerHTML = `<div class="text-center py-12"><div class="text-4xl animate-bounce mb-2">⚡</div><div class="font-bold">Oyun hazırlanıyor...</div><div class="text-xs text-slate-400 mt-1">${esc(subject)} · ${esc(topic)}</div></div>`;
      try {
        const res = await AI.getGameContent(sb, S.studio.gemini_api_key, sec.grade, subject, topic, gameType, forceNew);
        if (res.fromCache) toast("⚡ Önbellekten anında yüklendi!", "info");
        STUDIO.games.render(stage, gameType, res.items, { subject, topic }, async ({ xp }) => {
          await bumpStudentActivity(xp);
          toast(`🏆 +${xp} XP kazandın!`, "success");
        });
      } catch (err) {
        stage.innerHTML = `<div class="text-center text-red-300 p-6">${esc(err.message)}</div>`;
      }
    };

    $("btn-start-game").onclick = () => launch(false);
    $("btn-refresh-game").onclick = () => launch(true);
  }

  // --- ÖDEVLERİM ---
  function renderStudentHomeworks(root) {
    root.innerHTML = `<div class="glass rounded-2xl p-5 space-y-4">
      <h3 class="font-bold text-base">📌 Öğretmenimin Verdiği Ödevler (${S.homeworks.length})</h3>
      <div class="space-y-3">
        ${S.homeworks.length ? S.homeworks.map((h) => {
          const stMap = { pending: ["⏳ Bekliyor", "bg-amber-500/25 text-amber-200"], submitted: ["📤 Teslim Edildi", "bg-indigo-500/25 text-indigo-200"], checked: ["✅ Kontrol Edildi", "bg-emerald-500/25 text-emerald-200"] };
          const [stText, stCls] = stMap[h.status] || stMap.pending;
          return `<div class="p-4 rounded-2xl glass-soft space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="px-2 py-0.5 rounded-lg text-[11px] font-bold ${stCls}">${stText}</span>
                <span class="font-bold text-sm ml-1.5">${esc(h.title)}</span>
                <div class="text-xs text-slate-300 mt-1">${esc(h.subject)} ${h.topic ? `· ${esc(h.topic)}` : ""} ${h.target_questions ? `· 🎯 Hedef: ${h.target_questions} soru` : ""} ${h.due_date ? `· 📅 Son Tarih: ${h.due_date}` : ""}</div>
              </div>
              ${h.status === "pending" ? `<button data-submit-hw="${h.id}" class="dp-btn dp-btn-emerald !py-1.5 !px-3 text-xs">Teslim Et</button>` : ""}
            </div>
            ${h.description ? `<p class="text-xs text-slate-300">${esc(h.description)}</p>` : ""}
            ${h.submission_image_url ? `<a href="${esc(h.submission_image_url)}" target="_blank" class="inline-block text-xs text-indigo-300 underline">📎 Yüklediğim Fotoğrafı Gör</a>` : ""}
            ${h.teacher_feedback ? `<div class="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-200 text-xs"><b>Öğretmen Yorumu:</b> ${esc(h.teacher_feedback)}</div>` : ""}
          </div>`;
        }).join("") : `<p class="text-sm text-slate-400">Şu an atanmış ödevin yok.</p>`}
      </div>
    </div>`;

    root.querySelectorAll("[data-submit-hw]").forEach((btn) => {
      btn.onclick = () => {
        const hw = S.homeworks.find((x) => x.id === btn.dataset.submitHw);
        openModal(`📤 Ödev Teslimi: ${hw.title}`, `
          <form id="hw-sub-form" class="space-y-3">
            <div><label class="text-xs text-slate-300 block mb-1">Çözdüğün Sayfa Fotoğrafı (İsteğe bağlı)</label><input id="hws-file" type="file" accept="image/*" class="dp-input text-xs"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Öğretmenine Not</label><textarea id="hws-note" rows="3" placeholder="Örn: Hepsini bitirdim, 4. soruyu derste soracağım." class="dp-input"></textarea></div>
            <button type="submit" class="dp-btn dp-btn-emerald w-full">Teslim Et (+30 XP)</button>
          </form>`);
        $("hw-sub-form").onsubmit = async (e) => {
          e.preventDefault();
          let imgUrl = null;
          const f = $("hws-file").files?.[0];
          if (f) {
            const comp = await AI.compressImage(f, 1280, 0.75);
            imgUrl = await AI.uploadCompressedImage(sb, S.profile.id, "homeworks", comp);
          }
          const comment = $("hws-note").value.trim();
          await sb.from("homeworks").update({ status: "submitted", submission_image_url: imgUrl, student_comment: comment }).eq("id", hw.id);
          await bumpStudentActivity(30);
          await NOTIFY.notifyTeachers(sb, S.profile, "Ödev Teslim Edildi", `${hw.title} ödevini teslim etti. ${comment}`, "homework");
          closeModal();
          toast("Ödevin teslim edildi ve öğretmenine bildirildi!", "success");
          await loadAllData();
          renderMain();
        };
      };
    });
  }

  // --- ÖĞRENCİ AJANDASI (PAYLAŞIM ANAHTARLI) ---
  function renderStudentAgenda(root) {
    root.innerHTML = `<div class="grid lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit">
        <h3 class="font-bold text-base mb-3">📒 Yeni Ajanda Notu</h3>
        <form id="st-ag-form" class="space-y-3">
          <div><label class="text-xs text-slate-300 block mb-1">Başlık</label><input id="ag-title" type="text" required placeholder="Örn: Matematik yazılı hazırlık" class="dp-input"/></div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="text-xs text-slate-300 block mb-1">Tarih</label><input id="ag-date" type="date" value="${todayStr()}" class="dp-input"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Etiket</label><select id="ag-tag" class="dp-input"><option>Hedef</option><option>Sınav</option><option>Günlük Not</option><option>Özel Ders</option></select></div>
          </div>
          <div><label class="text-xs text-slate-300 block mb-1">İçerik</label><textarea id="ag-content" rows="4" placeholder="Aklındakileri veya yapılacakları yaz..." class="dp-input"></textarea></div>
          <label class="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/25 cursor-pointer text-xs">
            <input id="ag-share" type="checkbox" class="w-4 h-4 accent-indigo-500"/>
            <span><b>Öğretmenimin erişimine aç</b> (İşaretlemezsen sadece sen görürsün 🔒)</span>
          </label>
          <button type="submit" class="dp-btn dp-btn-primary w-full">Ajandama Kaydet</button>
        </form>
      </div>

      <div class="lg:col-span-7 glass rounded-2xl p-5">
        <h3 class="font-bold text-base mb-3">✨ Notlarım (${S.agendas.length})</h3>
        <div class="space-y-2.5 max-h-[600px] overflow-y-auto">
          ${S.agendas.length ? S.agendas.map((a) => `
            <div class="p-4 rounded-2xl glass-soft space-y-2 ${a.is_done ? "opacity-60" : ""}">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2">
                  <input type="checkbox" data-ag-done="${a.id}" ${a.is_done ? "checked" : ""} class="w-4 h-4 accent-emerald-500"/>
                  <span class="font-bold text-sm ${a.is_done ? "line-through" : ""}">${esc(a.title)}</span>
                  <span class="px-2 py-0.5 rounded-lg bg-white/10 text-[10px]">${esc(a.tag)}</span>
                </div>
                <span class="text-[11px] text-slate-400">${a.entry_date}</span>
              </div>
              ${a.content ? `<p class="text-xs text-slate-300 whitespace-pre-line pl-6">${esc(a.content)}</p>` : ""}
              <div class="flex items-center justify-between pl-6 pt-1">
                <button data-ag-share="${a.id}" data-cur="${a.is_shared_with_teacher ? "1" : "0"}" class="text-[11px] px-2.5 py-1 rounded-lg font-bold ${a.is_shared_with_teacher ? "bg-emerald-500/25 text-emerald-200" : "bg-slate-700/60 text-slate-300"}">
                  ${a.is_shared_with_teacher ? "👁️ Öğretmenime Açık" : "🔒 Sadece Bana Özel"}
                </button>
                <button data-ag-del="${a.id}" class="text-xs text-red-300">Sil</button>
              </div>
            </div>`).join("") : `<p class="text-sm text-slate-400">Ajandan henüz boş.</p>`}
        </div>
      </div>
    </div>`;

    $("st-ag-form").onsubmit = async (e) => {
      e.preventDefault();
      const share = $("ag-share").checked;
      const title = $("ag-title").value.trim();
      await sb.from("agendas").insert({
        user_id: S.profile.id, agenda_type: "student", title, content: $("ag-content").value.trim(),
        entry_date: $("ag-date").value, tag: $("ag-tag").value, is_shared_with_teacher: share
      });
      if (share) await NOTIFY.notifyTeachers(sb, S.profile, "Yeni Paylaşılan Ajanda Notu", title, "agenda");
      toast("Ajanda notun kaydedildi!", "success");
      await loadAllData();
      renderMain();
    };

    root.querySelectorAll("[data-ag-done]").forEach((cb) => {
      cb.onchange = async () => { await sb.from("agendas").update({ is_done: cb.checked }).eq("id", cb.dataset.agDone); await loadAllData(); renderMain(); };
    });
    root.querySelectorAll("[data-ag-share]").forEach((btn) => {
      btn.onclick = async () => {
        const next = btn.dataset.cur !== "1";
        await sb.from("agendas").update({ is_shared_with_teacher: next }).eq("id", btn.dataset.agShare);
        if (next) await NOTIFY.notifyTeachers(sb, S.profile, "Ajanda Notu Paylaşıldı", "Öğrenci bir ajanda notunu erişimine açtı.", "agenda");
        toast(next ? "Not öğretmeninin erişimine açıldı." : "Not gizlendi.", "info");
        await loadAllData();
        renderMain();
      };
    });
    root.querySelectorAll("[data-ag-del]").forEach((btn) => {
      btn.onclick = async () => { await sb.from("agendas").delete().eq("id", btn.dataset.agDel); await loadAllData(); renderMain(); };
    });
  }

  // ============================================================
  // ÖĞRETMEN EKRANLARI
  // ============================================================
  function renderTeacherStudents(root) {
    const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
    const inactive = S.students.filter((st) => !st.last_active_date || st.last_active_date < threeDaysAgo);
    const submittedHw = S.allHomeworks.filter((h) => h.status === "submitted");
    const pendingReqs = S.allLessons.filter((l) => l.status === "requested");

    root.innerHTML = `<div class="space-y-5">
      <!-- ÖĞRETMEN RADARI -->
      <div class="glass rounded-2xl p-4 bg-gradient-to-r from-indigo-600/20 to-pink-600/15">
        <div class="text-xs font-extrabold text-indigo-200 mb-2">📡 ÖĞRETMEN RADARI (TEK BAKIŞTA UYARILAR)</div>
        <div class="grid sm:grid-cols-3 gap-2.5 text-xs">
          <div class="p-3 rounded-xl bg-slate-900/50"><span class="text-amber-300 font-bold">⚠️ 3+ Gündür Soru Girmeyen:</span> ${inactive.length ? inactive.map((x) => esc(x.full_name)).join(", ") : "Harika, herkes aktif!"}</div>
          <div class="p-3 rounded-xl bg-slate-900/50"><span class="text-emerald-300 font-bold">📤 Kontrol Bekleyen Ödev:</span> ${submittedHw.length} adet</div>
          <div class="p-3 rounded-xl bg-slate-900/50"><span class="text-pink-300 font-bold">📅 Ders / Telafi Talebi:</span> ${pendingReqs.length} adet</div>
        </div>
      </div>

      <!-- ÖĞRENCİ KARTLARI -->
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-lg">👩‍🎓 Öğrencilerim (${S.students.length})</h3>
        <input id="st-search" type="text" placeholder="Öğrenci ara..." class="dp-input !w-52 !py-1.5 text-xs"/>
      </div>

      <div id="student-grid" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${S.students.length ? S.students.map((st) => {
          const logs = S.allLogs.filter((l) => l.student_id === st.id);
          const totQ = logs.reduce((a, l) => a + (l.correct_count || 0) + (l.wrong_count || 0) + (l.blank_count || 0), 0);
          const stuck = S.allMistakes.filter((m) => m.student_id === st.id && m.status === "stuck").length;
          const lastExam = S.allExams.filter((e) => e.student_id === st.id).slice(-1)[0];
          return `<div data-open-st="${st.id}" data-name="${esc(st.full_name.toLowerCase())}" class="glass rounded-2xl p-5 cursor-pointer hover:border-indigo-400/60 transition space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="font-extrabold text-base">${esc(st.full_name)}</div>
                <span class="inline-block mt-1 px-2 py-0.5 rounded-lg bg-indigo-500/30 text-indigo-200 text-[11px] font-bold">${CUR.getGradeLabel(st.grade, st.track)}</span>
              </div>
              <span class="text-xs font-bold text-amber-300">🔥 ${st.streak_days || 0}g</span>
            </div>
            <div class="grid grid-cols-3 gap-2 text-center bg-white/5 p-2.5 rounded-xl text-xs">
              <div><div class="font-extrabold text-indigo-300">${totQ}</div><div class="text-[10px] text-slate-400">Soru</div></div>
              <div><div class="font-extrabold text-amber-300">${stuck}</div><div class="text-[10px] text-slate-400">Aktif Hata</div></div>
              <div><div class="font-extrabold text-emerald-300">${lastExam ? lastExam.total_net : "-"}</div><div class="text-[10px] text-slate-400">Son Net</div></div>
            </div>
            <div class="text-[11px] text-slate-400 flex justify-between">
              <span>Son aktif: ${st.last_active_date || "Henüz yok"}</span>
              <span class="text-indigo-300 font-bold">Detaya Gir →</span>
            </div>
          </div>`;
        }).join("") : `<div class="col-span-full glass rounded-2xl p-8 text-center text-slate-300">Henüz kayıtlı öğrenci yok. Uygulama linkini öğrencilerinle paylaştığında kayıt oldukları an burada görünecekler!</div>`}
      </div>
    </div>`;

    $("st-search").oninput = (e) => {
      const q = e.target.value.toLowerCase();
      root.querySelectorAll("[data-open-st]").forEach((c) => c.classList.toggle("hidden", !c.dataset.name.includes(q)));
    };
    root.querySelectorAll("[data-open-st]").forEach((c) => {
      c.onclick = () => { S.selectedStudentId = c.dataset.openSt; S.studentSubTab = "summary"; renderMain(); };
    });
  }

  // --- ÖĞRETMEN: ÖĞRENCİ DETAY PANELİ ---
  async function renderTeacherStudentDetail(root) {
    const st = S.students.find((x) => x.id === S.selectedStudentId);
    if (!st) { S.selectedStudentId = null; return renderMain(); }

    const [noteRes, tpRes] = await Promise.all([
      sb.from("teacher_student_notes").select("*").eq("student_id", st.id).maybeSingle(),
      sb.from("topic_progress").select("*").eq("student_id", st.id)
    ]);
    const tNote = noteRes.data || {};
    const stProgress = tpRes.data || [];
    const logs = S.allLogs.filter((l) => l.student_id === st.id);
    const mistakes = S.allMistakes.filter((m) => m.student_id === st.id);
    const exams = S.allExams.filter((e) => e.student_id === st.id);
    const hws = S.allHomeworks.filter((h) => h.student_id === st.id);
    const lessons = S.allLessons.filter((l) => l.student_id === st.id);
    const sharedAg = S.allSharedAgendas.filter((a) => a.user_id === st.id);

    const subTabs = [
      { id: "summary", label: "📋 Özet & Veli Raporu" },
      { id: "logs", label: `📝 Sorular & Hatalar (${mistakes.length})` },
      { id: "exams", label: `📊 Denemeler (${exams.length})` },
      { id: "progress", label: "🗺️ Müfredat Tikleri" },
      { id: "hw", label: `📌 Ödevler (${hws.length})` },
      { id: "billing", label: `💰 Ders & Ödeme (${lessons.length})` },
      { id: "agenda", label: `📒 Paylaşılan Ajanda (${sharedAg.length})` }
    ];

    root.innerHTML = `<div class="space-y-4">
      <div class="glass rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
        <div class="flex items-center gap-3">
          <button id="btn-back-st" class="dp-btn dp-btn-ghost !py-1.5 !px-3 text-xs">← Geri</button>
          <div>
            <div class="font-extrabold text-lg">${esc(st.full_name)}</div>
            <div class="text-xs text-indigo-200">${CUR.getGradeLabel(st.grade, st.track)} · 🔥 ${st.streak_days || 0} gün seri · ${st.total_focus_minutes || 0} dk odak</div>
          </div>
        </div>
        <button id="btn-wp-report" class="dp-btn dp-btn-emerald text-xs">📲 Tek Tıkla WhatsApp Veli Raporu</button>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        ${subTabs.map((t) => `<button data-sub="${t.id}" class="tab-pill ${S.studentSubTab === t.id ? "active" : ""}">${t.label}</button>`).join("")}
      </div>

      <div id="st-detail-body"></div>
    </div>`;

    $("btn-back-st").onclick = () => { S.selectedStudentId = null; renderMain(); };
    root.querySelectorAll("[data-sub]").forEach((b) => (b.onclick = () => { S.studentSubTab = b.dataset.sub; renderTeacherStudentDetail(root); }));

    // WhatsApp Veli Raporu
    $("btn-wp-report").onclick = () => {
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const wLogs = logs.filter((l) => l.log_date >= weekAgo);
      const d = wLogs.reduce((a, x) => a + (x.correct_count || 0), 0);
      const y = wLogs.reduce((a, x) => a + (x.wrong_count || 0), 0);
      const b = wLogs.reduce((a, x) => a + (x.blank_count || 0), 0);
      const tot = d + y + b;
      const acc = tot ? Math.round((d / tot) * 100) : 0;
      const topStuck = mistakes.filter((m) => m.status === "stuck").slice(0, 2).map((m) => `${m.subject} (${m.topic})`).join(", ") || "Belirgin eksiklik yok";
      const lastEx = exams.slice(-1)[0];
      const report = `Merhaba, ${st.full_name} için haftalık DersPusula özet raporu:\n\n` +
        `📚 Son 7 Günde Çözülen Soru: ${tot} (${d} Doğru, ${y} Yanlış, ${b} Boş — %${acc} başarı)\n` +
        `🔥 Çalışma Serisi: ${st.streak_days || 0} gün\n` +
        (lastEx ? `📊 Son Deneme (${lastEx.exam_type} - ${lastEx.exam_name}): ${lastEx.total_net} Net\n` : "") +
        `🎯 Önümüzdeki hafta odaklanacağımız konular: ${topStuck}\n` +
        (tNote.next_topic ? `🗓️ Sıradaki ders planımız: ${tNote.next_topic}\n` : "") +
        `\nİyi çalışmalar dilerim!`;

      navigator.clipboard?.writeText(report).catch(() => {});
      openModal("📲 WhatsApp Veli Raporu (Kopyalandı!)", `
        <textarea id="wp-text" rows="10" class="dp-input text-xs leading-relaxed">${esc(report)}</textarea>
        <div class="flex gap-2">
          <button id="btn-copy-wp" class="dp-btn dp-btn-primary flex-1">📋 Metni Kopyala</button>
          <a href="https://wa.me/?text=${encodeURIComponent(report)}" target="_blank" class="dp-btn dp-btn-emerald flex-1">WhatsApp'ta Aç</a>
        </div>`);
      $("btn-copy-wp").onclick = () => { navigator.clipboard.writeText($("wp-text").value); toast("Kopyalandı!", "success"); };
    };

    const body = $("st-detail-body");

    if (S.studentSubTab === "summary") {
      const resources = Array.isArray(st.resources) ? st.resources : [];
      const crossGrades = Array.isArray(st.cross_grades) ? st.cross_grades.map(Number) : [];
      body.innerHTML = `<div class="grid lg:grid-cols-2 gap-4">
        <!-- ÖĞRETMEN ÖZEL DERS DEFTERİ (ÖĞRENCİYE KAPALI) -->
        <div class="glass rounded-2xl p-5 space-y-3">
          <h4 class="font-bold text-base">🔒 Öğretmen Özel Ders Defteri <span class="text-[11px] text-amber-300">(Öğrenci Göremez)</span></h4>
          <form id="tn-form" class="space-y-3">
            <div><label class="text-xs text-slate-300 block mb-1">Son Derste Nerede Kaldık?</label><input id="tn-last" value="${esc(tNote.last_topic || "")}" class="dp-input"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Sıradaki Derste Ne İşlenecek?</label><input id="tn-next" value="${esc(tNote.next_topic || "")}" class="dp-input"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">Genel Öğretmen Notları</label><textarea id="tn-gen" rows="3" class="dp-input">${esc(tNote.general_notes || "")}</textarea></div>
            <button type="submit" class="dp-btn dp-btn-primary w-full">Ders Defterini Kaydet</button>
          </form>
        </div>

        <!-- PROFİL, ÇAPRAZ SINIF TELAFİ & CANLI DERS LİNKİ -->
        <div class="glass rounded-2xl p-5 space-y-3">
          <h4 class="font-bold text-base">⚙️ Sınıf, Telafi, Ders Linki & Kaynaklar</h4>
          <form id="st-cfg-form" class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <div><label class="text-xs text-slate-300 block mb-1">Sınıf Seviyesi</label>
                <select id="sc-grade" class="dp-input">${Array.from({ length: 12 }, (_, i) => i + 1).map((g) => `<option value="${g}" ${g === st.grade ? "selected" : ""}>${g === 8 ? "8. Sınıf (LGS)" : g === 12 ? "12. Sınıf (TYT+AYT)" : g + ". Sınıf"}</option>`).join("")}</select>
              </div>
              <div><label class="text-xs text-slate-300 block mb-1">12. Sınıf Alan</label>
                <select id="sc-track" class="dp-input"><option value="SAY" ${st.track === "SAY" ? "selected" : ""}>Sayısal</option><option value="EA" ${st.track === "EA" ? "selected" : ""}>Eşit Ağırlık</option><option value="SOZ" ${st.track === "SOZ" ? "selected" : ""}>Sözel</option></select>
              </div>
            </div>
            <div>
              <label class="text-xs text-slate-300 block mb-1">Çapraz Sınıf / Telafi Konuları Aç (İsteğe bağlı)</label>
              <div class="flex flex-wrap gap-1.5">${Array.from({ length: 12 }, (_, i) => i + 1).map((g) => `<label class="px-2 py-1 rounded-lg bg-white/5 text-xs cursor-pointer"><input type="checkbox" name="cg" value="${g}" ${crossGrades.includes(g) ? "checked" : ""}/> ${g}.Sın</label>`).join("")}</div>
            </div>
            <div><label class="text-xs text-slate-300 block mb-1">Sabit Canlı Ders Linki (Zoom / Meet)</label><input id="sc-link" type="url" value="${esc(st.meeting_link || "")}" placeholder="https://zoom.us/j/..." class="dp-input"/></div>
            <div class="grid grid-cols-2 gap-2">
              <input id="sc-res-title" placeholder="Yeni kaynak adı (PDF vb.)" class="dp-input text-xs"/>
              <input id="sc-res-url" placeholder="https://drive.google.com/..." class="dp-input text-xs"/>
            </div>
            ${resources.length ? `<div class="space-y-1">${resources.map((r, idx) => `<div class="text-xs flex justify-between bg-white/5 px-2.5 py-1 rounded-lg"><span class="truncate">📎 ${esc(r.title)}</span><button type="button" data-del-res="${idx}" class="text-red-300 ml-2">Sil</button></div>`).join("")}</div>` : ""}
            <button type="submit" class="dp-btn dp-btn-emerald w-full">Ayarları Kaydet</button>
          </form>
        </div>
      </div>`;

      $("tn-form").onsubmit = async (e) => {
        e.preventDefault();
        await sb.from("teacher_student_notes").upsert({
          student_id: st.id, last_topic: $("tn-last").value.trim(), next_topic: $("tn-next").value.trim(),
          general_notes: $("tn-gen").value.trim(), updated_by: S.profile.id, updated_at: new Date().toISOString()
        });
        toast("Özel ders defteri kaydedildi!", "success");
      };

      body.querySelectorAll("[data-del-res]").forEach((b) => {
        b.onclick = async () => {
          const nextRes = resources.filter((_, i) => i !== Number(b.dataset.delRes));
          await sb.from("profiles").update({ resources: nextRes }).eq("id", st.id);
          await loadAllData();
          renderTeacherStudentDetail(root);
        };
      });

      $("st-cfg-form").onsubmit = async (e) => {
        e.preventDefault();
        const grade = Number($("sc-grade").value);
        const track = grade === 12 ? $("sc-track").value : null;
        const cg = [...body.querySelectorAll('input[name="cg"]:checked')].map((x) => Number(x.value));
        const nextRes = [...resources];
        if ($("sc-res-title").value.trim() && $("sc-res-url").value.trim()) {
          nextRes.push({ title: $("sc-res-title").value.trim(), url: $("sc-res-url").value.trim() });
        }
        await sb.from("profiles").update({ grade, track, cross_grades: cg, meeting_link: $("sc-link").value.trim(), resources: nextRes }).eq("id", st.id);
        toast("Öğrenci ayarları güncellendi!", "success");
        await loadAllData();
        renderTeacherStudentDetail(root);
      };
    } else if (S.studentSubTab === "logs") {
      body.innerHTML = `<div class="grid lg:grid-cols-2 gap-4">
        <div class="glass rounded-2xl p-5 space-y-2.5">
          <h4 class="font-bold">📝 Günlük Soru Kayıtları (${logs.length})</h4>
          <div class="space-y-2 max-h-[550px] overflow-y-auto">
            ${logs.length ? logs.map((l) => `<div class="p-3 rounded-xl glass-soft text-xs"><div class="font-bold">${esc(l.subject)} · ${esc(l.topic)}</div><div class="text-slate-400 mt-0.5">${l.log_date} · <span class="text-emerald-300">${l.correct_count}D</span> <span class="text-red-300">${l.wrong_count}Y</span> <span class="text-amber-300">${l.blank_count}B</span> ${l.notes ? `· ${esc(l.notes)}` : ""}</div></div>`).join("") : `<p class="text-xs text-slate-400">Kayıt yok.</p>`}
          </div>
        </div>
        <div class="glass rounded-2xl p-5 space-y-2.5">
          <h4 class="font-bold">🔍 AI Analizli Hata Defteri (${mistakes.length})</h4>
          <div class="space-y-3 max-h-[550px] overflow-y-auto">
            ${mistakes.length ? mistakes.map((m) => renderMistakeCard(m, true)).join("") : `<p class="text-xs text-slate-400">Yanlış soru yüklenmemiş.</p>`}
          </div>
        </div>
      </div>`;
    } else if (S.studentSubTab === "exams") {
      body.innerHTML = `<div class="glass rounded-2xl p-5 space-y-4">
        <h4 class="font-bold">📈 Deneme Net Gelişimi</h4>
        <div class="h-64"><canvas id="teacher-exam-chart"></canvas></div>
        <div class="space-y-2">${[...exams].reverse().map((ex) => `<div class="p-3 rounded-xl glass-soft flex justify-between text-xs"><div><b>[${esc(ex.exam_type)}] ${esc(ex.exam_name)}</b> (${ex.exam_date})<div class="text-slate-400 mt-0.5">${Object.entries(ex.details || {}).map(([k, v]) => `${k}: ${v.net}`).join(" | ")}</div></div><div class="text-base font-black text-emerald-300">${ex.total_net} Net</div></div>`).join("") || `<p class="text-xs text-slate-400">Deneme kaydı yok.</p>`}</div>
      </div>`;
      drawExamChart("teacher-exam-chart", exams);
    } else if (S.studentSubTab === "progress") {
      renderStudentCurriculum(body, st, stProgress, false);
    } else if (S.studentSubTab === "hw") {
      body.innerHTML = `<div class="grid lg:grid-cols-12 gap-4">
        <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit">
          <h4 class="font-bold mb-3">➕ Yeni Ödev / Hedef Ata</h4>
          <form id="new-hw-form" class="space-y-3">
            <input id="hw-title" required placeholder="Ödev başlığı (Örn: Üçgenler Test 4-5)" class="dp-input"/>
            <div class="grid grid-cols-2 gap-2">
              <input id="hw-subj" placeholder="Ders (Matematik)" class="dp-input"/>
              <input id="hw-topic" placeholder="Konu" class="dp-input"/>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input id="hw-q" type="number" min="0" placeholder="Hedef soru sayısı" class="dp-input"/>
              <input id="hw-due" type="date" value="${new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10)}" class="dp-input"/>
            </div>
            <textarea id="hw-desc" rows="2" placeholder="Açıklama..." class="dp-input"></textarea>
            <button type="submit" class="dp-btn dp-btn-primary w-full">Ödevi Ata & Bildirim Gönder</button>
          </form>
        </div>
        <div class="lg:col-span-7 glass rounded-2xl p-5 space-y-3">
          <h4 class="font-bold">📌 Atanan Ödevler (${hws.length})</h4>
          ${hws.map((h) => `<div class="p-3.5 rounded-2xl glass-soft space-y-2 text-xs">
            <div class="flex justify-between"><b>${esc(h.title)}</b><span class="font-bold text-indigo-300">${h.status === "pending" ? "Bekliyor" : h.status === "submitted" ? "Teslim Edildi 📤" : "Onaylandı ✅"}</span></div>
            <div class="text-slate-400">${esc(h.subject)} ${h.due_date ? `· Son: ${h.due_date}` : ""} ${h.target_questions ? `· 🎯 ${h.target_questions} soru` : ""}</div>
            ${h.student_comment ? `<div class="text-slate-200"><b>Öğrenci Notu:</b> ${esc(h.student_comment)}</div>` : ""}
            ${h.submission_image_url ? `<a href="${esc(h.submission_image_url)}" target="_blank" class="text-indigo-300 underline block">📸 Teslim Fotoğrafını İncele</a>` : ""}
            <div class="flex gap-2 pt-1">
              <input id="fb-${h.id}" value="${esc(h.teacher_feedback || "")}" placeholder="Öğrenciye geri bildirim yaz..." class="dp-input !py-1.5 text-xs flex-1"/>
              <button data-check-hw="${h.id}" class="dp-btn dp-btn-emerald !py-1.5 !px-3 text-xs">Onayla ✅</button>
            </div>
          </div>`).join("") || `<p class="text-xs text-slate-400">Henüz ödev atanmadı.</p>`}
        </div>
      </div>`;

      $("new-hw-form").onsubmit = async (e) => {
        e.preventDefault();
        const title = $("hw-title").value.trim();
        await sb.from("homeworks").insert({
          student_id: st.id, teacher_id: S.profile.id, title, subject: $("hw-subj").value.trim(),
          topic: $("hw-topic").value.trim(), target_questions: Number($("hw-q").value) || 0,
          due_date: $("hw-due").value || null, description: $("hw-desc").value.trim()
        });
        await NOTIFY.notifyStudent(sb, st, S.profile, "Yeni Ödev Atandı", `${title} (Son tarih: ${$("hw-due").value})`, "homework");
        toast("Ödev atandı ve öğrenciye bildirim gönderildi!", "success");
        await loadAllData();
        renderTeacherStudentDetail(root);
      };

      body.querySelectorAll("[data-check-hw]").forEach((b) => {
        b.onclick = async () => {
          const fb = $(`fb-${b.dataset.checkHw}`).value.trim();
          await sb.from("homeworks").update({ status: "checked", teacher_feedback: fb }).eq("id", b.dataset.checkHw);
          await NOTIFY.notifyStudent(sb, st, S.profile, "Ödevin Kontrol Edildi ✅", fb || "Harika çalışma!", "homework");
          toast("Ödev onaylandı!", "success");
          await loadAllData();
          renderTeacherStudentDetail(root);
        };
      });
    } else if (S.studentSubTab === "billing") {
      const doneCnt = lessons.filter((l) => l.status === "done" || l.status === "makeup").length;
      const pendingAmt = lessons.filter((l) => l.payment_status === "pending").reduce((a, x) => a + Number(x.fee_amount || 0), 0);
      body.innerHTML = `<div class="grid lg:grid-cols-12 gap-4">
        <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit space-y-3">
          <h4 class="font-bold">💰 Ders & Ödeme Kaydı Ekle <span class="text-[11px] text-amber-300">(Ücret gizlidir)</span></h4>
          <div class="grid grid-cols-2 gap-2 text-center bg-white/5 p-3 rounded-xl text-xs">
            <div><div class="text-lg font-black text-emerald-300">${doneCnt}</div><div>Toplam Ders</div></div>
            <div><div class="text-lg font-black text-amber-300">${pendingAmt} ₺</div><div>Bekleyen Ödeme</div></div>
          </div>
          <form id="lb-form" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2">
              <input id="lb-date" type="date" value="${todayStr()}" class="dp-input" required/>
              <select id="lb-status" class="dp-input"><option value="done">✅ Ders Yapıldı (+1)</option><option value="makeup">🔁 Telafi Dersi</option><option value="postponed">⏸️ Ertelendi</option></select>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input id="lb-fee" type="number" min="0" value="0" placeholder="Ders Ücreti (₺)" class="dp-input"/>
              <select id="lb-pay" class="dp-input"><option value="pending">⏳ Ödeme Bekliyor</option><option value="paid">💵 Ödendi</option><option value="na">Ücretsiz / Yok</option></select>
            </div>
            <input id="lb-note" placeholder="Kısa ders notu..." class="dp-input"/>
            <button type="submit" class="dp-btn dp-btn-primary w-full">Kaydet</button>
          </form>
        </div>
        <div class="lg:col-span-7 glass rounded-2xl p-5 space-y-2.5">
          <h4 class="font-bold">📅 Ders Geçmişi & Öğrenci Talepleri</h4>
          ${lessons.map((l) => `<div class="p-3 rounded-xl glass-soft flex items-center justify-between gap-2 text-xs">
            <div>
              <b>${l.lesson_date} ${esc(l.lesson_time || "")}</b> · <span class="text-indigo-200">${l.status === "done" ? "Ders Yapıldı" : l.status === "makeup" ? "Telafi" : l.status === "postponed" ? "Ertelendi" : l.status === "requested" ? "📩 Öğrenci Talebi" : "Onaylandı ✅"}</span>
              <div class="text-slate-400 mt-0.5">${esc(l.private_note || l.student_request_note || "")} ${Number(l.fee_amount) > 0 ? `· ${l.fee_amount} ₺` : ""}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${l.status === "requested" ? `<button data-approve-req="${l.id}" class="dp-btn dp-btn-emerald !py-1 !px-2.5 text-[11px]">Onayla</button>` : ""}
              ${l.payment_status !== "na" ? `<button data-toggle-pay="${l.id}" data-next="${l.payment_status === "paid" ? "pending" : "paid"}" class="px-2 py-1 rounded-lg text-[11px] font-bold ${l.payment_status === "paid" ? "bg-emerald-500/25 text-emerald-200" : "bg-amber-500/25 text-amber-200"}">${l.payment_status === "paid" ? "Ödendi ✅" : "Bekliyor ⏳"}</button>` : ""}
              <button data-del-lb="${l.id}" class="text-red-300 px-1">✕</button>
            </div>
          </div>`).join("") || `<p class="text-xs text-slate-400">Henüz ders kaydı yok.</p>`}
        </div>
      </div>`;

      $("lb-form").onsubmit = async (e) => {
        e.preventDefault();
        await sb.from("lessons_billing").insert({
          student_id: st.id, teacher_id: S.profile.id, lesson_date: $("lb-date").value, status: $("lb-status").value,
          fee_amount: Number($("lb-fee").value) || 0, payment_status: $("lb-pay").value, private_note: $("lb-note").value.trim()
        });
        toast("Ders kaydı eklendi!", "success");
        await loadAllData();
        renderTeacherStudentDetail(root);
      };
      body.querySelectorAll("[data-approve-req]").forEach((b) => {
        b.onclick = async () => {
          await sb.from("lessons_billing").update({ status: "approved", teacher_id: S.profile.id }).eq("id", b.dataset.approveReq);
          await NOTIFY.notifyStudent(sb, st, S.profile, "Ders Talebin Onaylandı ✅", "İstediğin ek ders/telafi saati onaylandı.", "lesson");
          toast("Talep onaylandı ve öğrenciye bildirildi!", "success");
          await loadAllData();
          renderTeacherStudentDetail(root);
        };
      });
      body.querySelectorAll("[data-toggle-pay]").forEach((b) => {
        b.onclick = async () => { await sb.from("lessons_billing").update({ payment_status: b.dataset.next }).eq("id", b.dataset.togglePay); await loadAllData(); renderTeacherStudentDetail(root); };
      });
      body.querySelectorAll("[data-del-lb]").forEach((b) => {
        b.onclick = async () => { await sb.from("lessons_billing").delete().eq("id", b.dataset.delLb); await loadAllData(); renderTeacherStudentDetail(root); };
      });
    } else if (S.studentSubTab === "agenda") {
      body.innerHTML = `<div class="glass rounded-2xl p-5 space-y-3">
        <h4 class="font-bold">📒 Öğrencinin Seninle Paylaştığı Ajanda Notları</h4>
        ${sharedAg.map((a) => `<div class="p-3.5 rounded-xl glass-soft text-xs"><div class="flex justify-between"><b>${esc(a.title)}</b><span class="text-slate-400">${a.entry_date}</span></div><p class="text-slate-300 mt-1 whitespace-pre-line">${esc(a.content)}</p></div>`).join("") || `<p class="text-xs text-slate-400">Öğrenci henüz erişimine açık bir ajanda notu paylaşmadı.</p>`}
      </div>`;
    }
  }

  // --- ÖĞRETMEN AJANDASI (KİŞİSEL + ORTAK EKİP PANOSU) ---
  function renderTeacherAgenda(root) {
    const isPriv = S.teacherAgendaSub === "private";
    const list = S.teacherAgendas.filter((a) => (isPriv ? a.agenda_type === "teacher_private" && a.user_id === S.profile.id : a.agenda_type === "teacher_team"));

    root.innerHTML = `<div class="space-y-4">
      <div class="flex gap-2">
        <button id="ta-priv" class="tab-pill ${isPriv ? "active" : ""}">🔒 Kişisel Ajandam (Sadece Ben)</button>
        <button id="ta-team" class="tab-pill ${!isPriv ? "active" : ""}">🤝 Ortak Öğretmen Panosu</button>
      </div>
      <div class="grid lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit">
          <h3 class="font-bold text-base mb-3">${isPriv ? "🔒 Kişisel Not / Ders Programı Ekle" : "🤝 Ekip Panosuna Duyuru / Devir Notu Ekle"}</h3>
          <form id="ta-form" class="space-y-3">
            <input id="ta-title" required placeholder="Başlık" class="dp-input"/>
            <div class="grid grid-cols-2 gap-2">
              <input id="ta-date" type="date" value="${todayStr()}" class="dp-input"/>
              <select id="ta-tag" class="dp-input"><option>Ders Programı</option><option>Hazırlık</option><option>Devir Notu</option><option>Hatırlatma</option></select>
            </div>
            <textarea id="ta-content" rows="4" placeholder="Detaylar..." class="dp-input"></textarea>
            <button type="submit" class="dp-btn dp-btn-primary w-full">${isPriv ? "Kişisel Ajandama Kaydet" : "Ekip Panosunda Paylaş"}</button>
          </form>
        </div>
        <div class="lg:col-span-7 glass rounded-2xl p-5 space-y-2.5">
          <h3 class="font-bold text-base">${isPriv ? "Kişisel Notlarım" : "Ortak Öğretmen Panosu"} (${list.length})</h3>
          ${list.map((a) => `<div class="p-4 rounded-2xl glass-soft space-y-1.5 ${a.is_done ? "opacity-60" : ""}">
            <div class="flex justify-between items-center">
              <div class="flex items-center gap-2"><input type="checkbox" data-ta-done="${a.id}" ${a.is_done ? "checked" : ""}/><b class="text-sm ${a.is_done ? "line-through" : ""}">${esc(a.title)}</b><span class="px-2 py-0.5 rounded bg-white/10 text-[10px]">${esc(a.tag)}</span></div>
              <div class="flex items-center gap-2"><span class="text-[11px] text-slate-400">${a.entry_date}</span><button data-ta-del="${a.id}" class="text-xs text-red-300">Sil</button></div>
            </div>
            ${a.content ? `<p class="text-xs text-slate-300 pl-6 whitespace-pre-line">${esc(a.content)}</p>` : ""}
          </div>`).join("") || `<p class="text-xs text-slate-400">Henüz kayıt yok.</p>`}
        </div>
      </div>
    </div>`;

    $("ta-priv").onclick = () => { S.teacherAgendaSub = "private"; renderMain(); };
    $("ta-team").onclick = () => { S.teacherAgendaSub = "team"; renderMain(); };

    $("ta-form").onsubmit = async (e) => {
      e.preventDefault();
      const title = $("ta-title").value.trim(), content = $("ta-content").value.trim();
      await sb.from("agendas").insert({
        user_id: S.profile.id, agenda_type: isPriv ? "teacher_private" : "teacher_team",
        title, content, entry_date: $("ta-date").value, tag: $("ta-tag").value
      });
      if (!isPriv) await NOTIFY.notifyTeam(sb, S.profile, S.teachers, title, content || "Ortak panoya yeni not eklendi.");
      toast("Kaydedildi!", "success");
      await loadAllData();
      renderMain();
    };
    root.querySelectorAll("[data-ta-done]").forEach((cb) => (cb.onchange = async () => { await sb.from("agendas").update({ is_done: cb.checked }).eq("id", cb.dataset.taDone); await loadAllData(); renderMain(); }));
    root.querySelectorAll("[data-ta-del]").forEach((b) => (b.onclick = async () => { await sb.from("agendas").delete().eq("id", b.dataset.taDel); await loadAllData(); renderMain(); }));
  }

  // --- MÜFREDAT YÖNETİMİ (MANUEL KONU EKLEME) ---
  function renderCurriculumManager(root) {
    root.innerHTML = `<div class="grid lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 glass rounded-2xl p-5 h-fit">
        <h3 class="font-bold text-base mb-3">➕ Müfredata Özel Ders / Konu Ekle</h3>
        <form id="cc-form" class="space-y-3">
          <div class="grid grid-cols-2 gap-2">
            <div><label class="text-xs text-slate-300 block mb-1">Sınıf</label><select id="cc-grade" class="dp-input">${Array.from({ length: 12 }, (_, i) => i + 1).map((g) => `<option value="${g}">${g === 8 ? "8 (LGS)" : g === 12 ? "12 (TYT/AYT)" : g + ". Sınıf"}</option>`).join("")}</select></div>
            <div><label class="text-xs text-slate-300 block mb-1">Sınav Türü</label><select id="cc-exam" class="dp-input"><option value="GENEL">GENEL</option><option value="LGS">LGS</option><option value="TYT">TYT</option><option value="AYT">AYT</option></select></div>
          </div>
          <div><label class="text-xs text-slate-300 block mb-1">12. Sınıf AYT Alan (Opsiyonel)</label><select id="cc-track" class="dp-input"><option value="">Tüm Alanlar</option><option value="SAY">SAY</option><option value="EA">EA</option><option value="SOZ">SÖZ</option></select></div>
          <input id="cc-subj" required placeholder="Ders Adı (Örn: İsveç Matematik / Geometri)" class="dp-input"/>
          <input id="cc-topic" required placeholder="Konu Adı (Örn: İkili Sayı Sistemleri)" class="dp-input"/>
          <button type="submit" class="dp-btn dp-btn-primary w-full">Müfredata Ekle</button>
        </form>
      </div>
      <div class="lg:col-span-7 glass rounded-2xl p-5 space-y-2.5">
        <h3 class="font-bold text-base">📚 Öğretmenlerin Eklediği Özel Konular (${S.customCurriculum.length})</h3>
        <p class="text-xs text-slate-400">1–12. sınıf tüm MEB müfredatı sistemde zaten hazır yüklüdür. Buradan eklediğin konular ilgili sınıf öğrencilerine anında açılır.</p>
        ${S.customCurriculum.map((c) => `<div class="p-3 rounded-xl glass-soft flex justify-between items-center text-xs"><div><b>${c.grade}. Sınıf (${c.exam_type}${c.track ? "/" + c.track : ""})</b> · ${esc(c.subject)} — ${esc(c.topic)}</div><button data-del-cc="${c.id}" class="text-red-300">Sil</button></div>`).join("") || `<p class="text-xs text-slate-400">Henüz manuel eklenmiş konu yok.</p>`}
      </div>
    </div>`;

    $("cc-form").onsubmit = async (e) => {
      e.preventDefault();
      await sb.from("custom_curriculum").insert({
        grade: Number($("cc-grade").value), exam_type: $("cc-exam").value, track: $("cc-track").value || null,
        subject: $("cc-subj").value.trim(), topic: $("cc-topic").value.trim(), created_by: S.profile.id
      });
      toast("Yeni konu müfredata eklendi!", "success");
      await loadAllData();
      renderMain();
    };
    root.querySelectorAll("[data-del-cc]").forEach((b) => (b.onclick = async () => { await sb.from("custom_curriculum").delete().eq("id", b.dataset.delCc); await loadAllData(); renderMain(); }));
  }

  // --- ÖĞRETMENLER & STÜDYO AYARLARI ---
  function renderTeacherSettings(root) {
    root.innerHTML = `<div class="grid lg:grid-cols-2 gap-5">
      <div class="glass rounded-2xl p-5 space-y-3">
        <h3 class="font-bold text-base">⚙️ Stüdyo, AI & Sınav Ayarları</h3>
        <form id="st-set-form" class="space-y-3">
          <div><label class="text-xs text-slate-300 block mb-1">Uygulama Adı</label><input id="set-name" value="${esc(S.studio.studio_name || "DersPusula Studio")}" class="dp-input"/></div>
          <div><label class="text-xs text-slate-300 block mb-1">🤖 Gemini API Anahtarı (Tüm öğrenciler için 1 kez girilir)</label><input id="set-gemini" type="password" value="${esc(S.studio.gemini_api_key || "")}" placeholder="AIzaSy..." class="dp-input"/></div>
          <div><label class="text-xs text-slate-300 block mb-1">🔑 Yeni Öğretmen Davet Kodu</label><input id="set-code" value="${esc(S.studio.teacher_invite_code || "OGRETMEN2026")}" class="dp-input"/></div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="text-xs text-slate-300 block mb-1">LGS Tarihi</label><input id="set-lgs" type="date" value="${S.studio.lgs_date || "2027-06-06"}" class="dp-input"/></div>
            <div><label class="text-xs text-slate-300 block mb-1">YKS Tarihi</label><input id="set-yks" type="date" value="${S.studio.yks_date || "2027-06-19"}" class="dp-input"/></div>
          </div>
          <label class="flex items-center gap-2 text-xs p-2.5 rounded-xl bg-white/5 cursor-pointer">
            <input id="set-unlock" type="checkbox" ${S.studio.unlock_all_themes ? "checked" : ""}/>
            <span>Ödüllü arka plan temalarını (Galaksi, Matrix, Altın) herkese açık yap</span>
          </label>
          <button type="submit" class="dp-btn dp-btn-primary w-full">Ayarları Kaydet</button>
        </form>
      </div>

      <div class="glass rounded-2xl p-5 space-y-3">
        <h3 class="font-bold text-base">👩‍🏫 Öğretmen Ekibi & Yetkileri (${S.teachers.length})</h3>
        <p class="text-xs text-slate-300">Yeni öğretmen eklemek için uygulama linkini ve yukarıdaki <b>Davet Kodunu</b> paylaşman yeterli. Kayıt olurken "Öğretmen" seçip kodu girince ekibe katılırlar.</p>
        <div class="space-y-2.5">
          ${S.teachers.map((t) => `
            <div class="p-3.5 rounded-2xl glass-soft space-y-2 text-xs">
              <div class="flex items-center justify-between">
                <div><b>${esc(t.full_name)}</b> <span class="text-slate-400">(${esc(t.email)})</span></div>
                <span class="px-2 py-0.5 rounded-lg bg-indigo-500/30 text-indigo-200 font-bold">${t.role === "founder" ? "Kurucu" : "Öğretmen"}</span>
              </div>
              ${isFounder() && t.role !== "founder" ? `
                <div class="flex items-center gap-2">
                  <select data-t-scope="${t.id}" class="dp-input !py-1 text-xs">
                    <option value="all" ${t.access_scope === "all" ? "selected" : ""}>Tüm Öğrencilere Erişsin</option>
                    <option value="assigned" ${t.access_scope === "assigned" ? "selected" : ""}>Sadece Atanan Öğrencileri Görsün</option>
                  </select>
                </div>
                ${t.access_scope === "assigned" ? `<div class="flex flex-wrap gap-1.5 pt-1">${S.students.map((st) => {
                  const has = S.assignments.some((a) => a.teacher_id === t.id && a.student_id === st.id);
                  return `<label class="px-2 py-1 rounded-lg bg-white/5 cursor-pointer"><input type="checkbox" data-assign-t="${t.id}" data-assign-s="${st.id}" ${has ? "checked" : ""}/> ${esc(st.full_name)}</label>`;
                }).join("")}</div>` : ""}` : ""}
            </div>`).join("")}
        </div>
      </div>
    </div>`;

    $("st-set-form").onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.from("studio_settings").update({
        studio_name: $("set-name").value.trim(),
        gemini_api_key: $("set-gemini").value.trim(),
        teacher_invite_code: $("set-code").value.trim(),
        lgs_date: $("set-lgs").value,
        yks_date: $("set-yks").value,
        unlock_all_themes: $("set-unlock").checked,
        updated_at: new Date().toISOString()
      }).eq("id", 1);
      if (error) return toast(error.message, "error");
      const { data: cfg } = await sb.rpc("get_studio_config");
      S.studio = cfg || {};
      $("topbar-title").textContent = S.studio.studio_name || "DersPusula Studio";
      toast("Stüdyo ayarları kaydedildi!", "success");
    };

    root.querySelectorAll("[data-t-scope]").forEach((sel) => {
      sel.onchange = async () => {
        await sb.from("profiles").update({ access_scope: sel.value }).eq("id", sel.dataset.tScope);
        toast("Öğretmen yetkisi güncellendi!", "success");
        await loadAllData();
        renderMain();
      };
    });

    root.querySelectorAll("[data-assign-t]").forEach((cb) => {
      cb.onchange = async () => {
        if (cb.checked) {
          await sb.from("teacher_students").insert({ teacher_id: cb.dataset.assignT, student_id: cb.dataset.assignS });
        } else {
          await sb.from("teacher_students").delete().eq("teacher_id", cb.dataset.assignT).eq("student_id", cb.dataset.assignS);
        }
        await loadAllData();
      };
    });
  }

  // ============================================================
  // GLOBAL MODALLAR (ARKA PLAN STÜDYOSU, ODAK/MÜZİK, TELEFON BİLDİRİMİ)
  // ============================================================
  function openBgStudioModal() {
    const curTheme = STUDIO.bg.getTheme();
    const html = `
      <div class="grid grid-cols-2 gap-2.5">
        ${STUDIO.bg.THEMES.map((t) => {
          const unlocked = STUDIO.bg.isUnlocked(t.id, S.profile, S.studio.unlock_all_themes);
          return `<button data-pick-bg="${t.id}" ${!unlocked ? "disabled" : ""} class="p-3 rounded-2xl text-left border transition ${curTheme === t.id ? "bg-indigo-500/30 border-indigo-400" : "bg-white/5 border-white/10"} ${!unlocked ? "opacity-45 cursor-not-allowed" : "hover:bg-white/10"}">
            <div class="text-xl">${t.icon}</div>
            <div class="font-bold text-xs mt-1">${t.name}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${unlocked ? "Açık ✨" : "🔒 " + t.unlockText}</div>
          </button>`;
        }).join("")}
      </div>
      <div class="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
        <div><label class="block mb-1 text-slate-300">Animasyon Hızı</label><input id="bg-spd" type="range" min="0.2" max="2.5" step="0.1" value="1" class="w-full accent-indigo-500"/></div>
        <div><label class="block mb-1 text-slate-300">Efekt Yoğunluğu</label><input id="bg-den" type="range" min="0.4" max="1.8" step="0.1" value="1" class="w-full accent-pink-500"/></div>
      </div>`;
    openModal("🎨 Canlı Arka Plan Stüdyosu", html, "bg");

    $("modal-body").querySelectorAll("[data-pick-bg]").forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.pickBg;
        STUDIO.bg.setTheme(id);
        S.profile.selected_bg = id;
        await sb.from("profiles").update({ selected_bg: id }).eq("id", S.profile.id);
        openBgStudioModal();
      };
    });
    $("bg-spd").oninput = (e) => STUDIO.bg.setOptions({ speed: Number(e.target.value) });
    $("bg-den").oninput = (e) => STUDIO.bg.setOptions({ density: Number(e.target.value) });
  }

  function openFocusModal() {
    const vols = STUDIO.audio.getVolumes();
    const html = `
      <div class="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-pink-500/15 border border-indigo-400/25 text-center space-y-3">
        <div class="flex flex-wrap justify-center gap-1.5">
          ${STUDIO.timer.PRESETS.map((p) => `<button data-tp="${p.id}" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold">${p.label}</button>`).join("")}
        </div>
        <div id="focus-timer-display" class="text-4xl font-black tracking-wider text-amber-300">25:00</div>
        <div class="h-1.5 bg-white/10 rounded-full overflow-hidden"><div id="focus-timer-bar" class="h-full bg-gradient-to-r from-indigo-400 to-pink-400" style="width:0%"></div></div>
        <div class="flex justify-center gap-2">
          <button id="ft-start" class="dp-btn dp-btn-emerald !py-1.5 !px-4 text-xs">▶ Başlat</button>
          <button id="ft-pause" class="dp-btn dp-btn-ghost !py-1.5 !px-4 text-xs">⏸ Duraklat</button>
          <button id="ft-reset" class="dp-btn dp-btn-danger !py-1.5 !px-4 text-xs">↺ Sıfırla</button>
        </div>
      </div>

      <div class="space-y-2.5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <h4 class="font-bold text-sm">🎧 Odaklanma Ses Mikseri</h4>
          <div class="flex gap-1.5">
            <button data-preset="deep" class="px-2 py-1 rounded-lg bg-indigo-500/25 text-[11px] font-bold">🧠 Derin Odak</button>
            <button data-preset="rainy" class="px-2 py-1 rounded-lg bg-sky-500/25 text-[11px] font-bold">🌧️ Yağmurlu</button>
            <button data-preset="exam" class="px-2 py-1 rounded-lg bg-amber-500/25 text-[11px] font-bold">⚡ Sınav</button>
            <button id="audio-stop" class="px-2 py-1 rounded-lg bg-red-500/25 text-[11px] font-bold">🔇 Sus</button>
          </div>
        </div>
        ${STUDIO.audio.TRACKS.map((tr) => `
          <div class="p-2.5 rounded-xl bg-white/5 flex items-center justify-between gap-3">
            <div class="min-w-0"><div class="text-xs font-bold">${tr.icon} ${tr.name}</div><div class="text-[10px] text-slate-400">${tr.desc}</div></div>
            <input data-vol="${tr.id}" type="range" min="0" max="1" step="0.05" value="${vols[tr.id] || 0}" class="w-28 accent-indigo-400"/>
          </div>`).join("")}
      </div>`;
    openModal("🎧 Odaklanma Stüdyosu & Kronometre", html, "focus");

    $("modal-body").querySelectorAll("[data-tp]").forEach((b) => (b.onclick = () => STUDIO.timer.selectPreset(b.dataset.tp)));
    $("ft-start").onclick = () => STUDIO.timer.start();
    $("ft-pause").onclick = () => STUDIO.timer.pause();
    $("ft-reset").onclick = () => STUDIO.timer.reset();
    $("modal-body").querySelectorAll("[data-vol]").forEach((r) => (r.oninput = () => STUDIO.audio.setVolume(r.dataset.vol, r.value)));
    $("modal-body").querySelectorAll("[data-preset]").forEach((b) => (b.onclick = () => { STUDIO.audio.applyPreset(b.dataset.preset); openFocusModal(); }));
    $("audio-stop").onclick = () => { STUDIO.audio.stopAll(); openFocusModal(); };
  }

  function openNotificationsModal() {
    const ch = S.profile.ntfy_channel || "";
    const list = S.notifications.filter((n) => n.sender_id !== S.profile.id);
    const html = `
      <!-- TELEFONA ANLIK BİLDİRİM KURULUMU -->
      <div class="p-4 rounded-2xl bg-gradient-to-r from-indigo-500/25 to-pink-500/20 border border-indigo-400/35 space-y-2.5">
        <div class="font-bold text-sm">📱 Ekran Kapalıyken Bile Telefona Bildirim Al</div>
        <ol class="text-xs text-slate-200 list-decimal pl-4 space-y-1">
          <li>Telefonuna App Store veya Google Play'den ücretsiz <b>ntfy</b> uygulamasını indir.</li>
          <li>Uygulamayı aç, sağ alttan <b>+ (Subscribe)</b> butonuna bas ve sana özel aşağıdaki kanal adını yapıştır:</li>
        </ol>
        <div class="flex items-center gap-2">
          <input id="my-ntfy" readonly value="${esc(ch)}" class="dp-input !py-2 font-mono text-xs text-amber-300"/>
          <button id="btn-copy-ntfy" class="dp-btn dp-btn-primary !py-2 text-xs shrink-0">Kopyala</button>
        </div>
        <div class="flex gap-2">
          <button id="btn-test-push" class="dp-btn dp-btn-emerald !py-1.5 text-xs flex-1">🔔 Telefonuma Test Bildirimi Gönder</button>
          <button id="btn-browser-notif" class="dp-btn dp-btn-ghost !py-1.5 text-xs">Tarayıcı İzni</button>
        </div>
      </div>

      <div class="flex items-center justify-between pt-2">
        <h4 class="font-bold text-sm">Son Bildirimler (${list.length})</h4>
        <button id="btn-read-all" class="text-xs text-indigo-300 hover:underline">Tümünü Okundu İşaretle</button>
      </div>
      <div class="space-y-2 max-h-64 overflow-y-auto">
        ${list.map((n) => `<div class="p-3 rounded-xl ${n.is_read ? "bg-white/5 opacity-70" : "bg-indigo-500/20 border border-indigo-400/30"} text-xs">
          <div class="flex justify-between"><b>${esc(n.sender_name)} · ${esc(n.title)}</b><span class="text-[10px] text-slate-400">${(n.created_at || "").slice(5, 16).replace("T", " ")}</span></div>
          <div class="text-slate-300 mt-0.5">${esc(n.body)}</div>
        </div>`).join("") || `<p class="text-xs text-slate-400">Henüz bildirim yok.</p>`}
      </div>`;
    openModal("🔔 Bildirimler & Telefon Push", html, "notif");

    $("btn-copy-ntfy").onclick = () => { navigator.clipboard?.writeText(ch); toast("Kanal adı kopyalandı!", "success"); };
    $("btn-test-push").onclick = async () => {
      await NOTIFY.sendPhonePush(ch, "Test Başarılı!", "DersPusula Studio telefon bildirimlerin aktif 🎉");
      toast("Test bildirimi gönderildi! ntfy uygulamasını kontrol et.", "success");
    };
    $("btn-browser-notif").onclick = async () => {
      if ("Notification" in window) {
        const res = await Notification.requestPermission();
        toast(res === "granted" ? "Tarayıcı bildirimleri açıldı!" : "İzin verilmedi.", res === "granted" ? "success" : "error");
      }
    };
    $("btn-read-all").onclick = async () => {
      const ids = list.filter((x) => !x.is_read).map((x) => x.id);
      if (ids.length) {
        await sb.from("notifications").update({ is_read: true }).in("id", ids);
        S.notifications.forEach((n) => (n.is_read = true));
        updateNotifBadge();
        openNotificationsModal();
      }
    };
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
