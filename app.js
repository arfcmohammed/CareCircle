(() => {
  const STORAGE_KEY = "carecircle_demo_v1";

  const state = {
    mode: "parent",
    previewTime: "live",
    soundEnabled: true,
    largeText: false,
    useServerApi: null, // null = not probed yet, true = Python server, false = localStorage demo
    dashboard: null,
    history: null,
  };

  const els = {
    btnModeParent: document.getElementById("btn-mode-parent"),
    btnModeChild: document.getElementById("btn-mode-child"),
    viewParent: document.getElementById("view-parent"),
    viewChild: document.getElementById("view-child"),
    timePreviewSelect: document.getElementById("time-preview-select"),
    btnLargeText: document.getElementById("btn-large-text"),
    btnSoundToggle: document.getElementById("btn-sound-toggle"),

    parentClockLine: document.getElementById("parent-clock-line"),
    parentGreeting: document.getElementById("parent-greeting"),
    parentProgressText: document.getElementById("parent-progress-text"),
    parentProgressFill: document.getElementById("parent-progress-fill"),
    btnParentOkay: document.getElementById("btn-parent-okay"),
    btnParentRefill: document.getElementById("btn-parent-refill"),
    btnParentSpeakSummary: document.getElementById("btn-parent-speak-summary"),
    parentFamilyBanner: document.getElementById("parent-family-banner"),
    dueCountPill: document.getElementById("due-count-pill"),
    totalCountPill: document.getElementById("total-count-pill"),
    parentDueList: document.getElementById("parent-due-list"),
    parentScheduleGroups: document.getElementById("parent-schedule-groups"),

    childKpiTaken: document.getElementById("child-kpi-taken"),
    childKpiSub: document.getElementById("child-kpi-sub"),
    childKpiMissed: document.getElementById("child-kpi-missed"),
    childKpiMissedSub: document.getElementById("child-kpi-missed-sub"),
    childKpiAdherence: document.getElementById("child-kpi-adherence"),
    childKpiActivity: document.getElementById("child-kpi-activity"),
    alertsBadge: document.getElementById("alerts-badge"),
    childAlertsList: document.getElementById("child-alerts-list"),
    childMessageForm: document.getElementById("child-message-form"),
    childMessageInput: document.getElementById("child-message-input"),
    btnQuickReminder: document.getElementById("btn-quick-reminder"),
    childMessagesList: document.getElementById("child-messages-list"),
    adherenceChart: document.getElementById("adherence-chart"),
    childTodayDoses: document.getElementById("child-today-doses"),
    childMedsList: document.getElementById("child-meds-list"),
    btnOpenAddMed: document.getElementById("btn-open-add-med"),
    btnDemoReset: document.getElementById("btn-demo-reset"),
    profileForm: document.getElementById("profile-form"),
    inputParentName: document.getElementById("input-parent-name"),
    inputChildName: document.getElementById("input-child-name"),
    inputGraceMinutes: document.getElementById("input-grace-minutes"),

    medModal: document.getElementById("med-modal"),
    medModalTitle: document.getElementById("med-modal-title"),
    btnCloseMedModal: document.getElementById("btn-close-med-modal"),
    btnCancelMed: document.getElementById("btn-cancel-med"),
    medForm: document.getElementById("med-form"),
    medId: document.getElementById("med-id"),
    medName: document.getElementById("med-name"),
    medDosage: document.getElementById("med-dosage"),
    medFormType: document.getElementById("med-form-type"),
    medMealTiming: document.getElementById("med-meal-timing"),
    medColor: document.getElementById("med-color"),
    medTimes: document.getElementById("med-times"),
    medPills: document.getElementById("med-pills"),
    medThreshold: document.getElementById("med-threshold"),
    medActive: document.getElementById("med-active"),
    medInstructions: document.getElementById("med-instructions"),

    toast: document.getElementById("toast"),
  };

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 3200);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function localDateISO(d = new Date()) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function addDaysISO(dateStr, deltaDays) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return localDateISO(dt);
  }

  function dayLabel(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString([], { weekday: "short" });
  }

  function parseHHMM(value) {
    const parts = String(value).trim().split(":");
    if (parts.length !== 2) throw new Error(`Invalid time format: ${value}`);
    const hour = Number(parts[0]);
    const minute = Number(parts[1]);
    if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      throw new Error(`Time out of range: ${value}`);
    }
    return hour * 60 + minute;
  }

  function timePeriodLabel(hhmm) {
    const mins = parseHHMM(hhmm);
    if (mins < 12 * 60) return "Morning";
    if (mins < 17 * 60) return "Afternoon";
    if (mins < 21 * 60) return "Evening";
    return "Night";
  }

  function format12h(hhmm) {
    const [hStr, mStr] = hhmm.split(":");
    let hour = Number(hStr);
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return `${hour}:${mStr} ${ampm}`;
  }

  function formatTimestamp(iso) {
    if (!iso) return "No check-ins yet";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  // ---- Static / Browser-only Demo Storage Engine (for GitHub Pages or file://) ----
  function createSeedStore() {
    const todayStr = localDateISO();
    const nowIso = new Date().toISOString().slice(0, 19);
    const medications = [
      {
        id: 1,
        name: "Amlodipine",
        dosage: "5 mg (1 tablet)",
        form: "tablet",
        color: "#0f766e",
        meal_timing: "After breakfast",
        times: ["08:00"],
        instructions: "For blood pressure. Take with a full glass of water.",
        pills_remaining: 22,
        low_stock_threshold: 7,
        active: true,
      },
      {
        id: 2,
        name: "Metformin",
        dosage: "500 mg (1 tablet)",
        form: "tablet",
        color: "#2563eb",
        meal_timing: "After meal",
        times: ["08:30", "20:00"],
        instructions: "Helps control blood sugar. Do not skip meals.",
        pills_remaining: 18,
        low_stock_threshold: 7,
        active: true,
      },
      {
        id: 3,
        name: "Vitamin D3",
        dosage: "1000 IU (1 softgel)",
        form: "capsule",
        color: "#d97706",
        meal_timing: "After lunch",
        times: ["13:30"],
        instructions: "Take after your afternoon meal.",
        pills_remaining: 6,
        low_stock_threshold: 7,
        active: true,
      },
      {
        id: 4,
        name: "Atorvastatin",
        dosage: "10 mg (1 tablet)",
        form: "tablet",
        color: "#7c3aed",
        meal_timing: "Before bed",
        times: ["21:30"],
        instructions: "Take before sleeping for cholesterol.",
        pills_remaining: 25,
        low_stock_threshold: 7,
        active: true,
      },
    ];

    const dose_logs = [];
    for (let offset = 1; offset <= 6; offset += 1) {
      const dayStr = addDaysISO(todayStr, -offset);
      dose_logs.push({ medication_id: 1, dose_date: dayStr, scheduled_time: "08:00", status: "taken", taken_at: `${dayStr}T08:12:00`, logged_by: "parent", note: "" });
      dose_logs.push({ medication_id: 2, dose_date: dayStr, scheduled_time: "08:30", status: "taken", taken_at: `${dayStr}T08:40:00`, logged_by: "parent", note: "" });
      if (offset !== 2) {
        dose_logs.push({ medication_id: 2, dose_date: dayStr, scheduled_time: "20:00", status: "taken", taken_at: `${dayStr}T20:15:00`, logged_by: "parent", note: "" });
      }
      if (offset !== 4) {
        dose_logs.push({ medication_id: 3, dose_date: dayStr, scheduled_time: "13:30", status: "taken", taken_at: `${dayStr}T13:45:00`, logged_by: "parent", note: "" });
      }
      dose_logs.push({ medication_id: 4, dose_date: dayStr, scheduled_time: "21:30", status: "taken", taken_at: `${dayStr}T21:35:00`, logged_by: "parent", note: "" });
    }
    dose_logs.push({ medication_id: 1, dose_date: todayStr, scheduled_time: "08:00", status: "taken", taken_at: `${todayStr}T08:10:00`, logged_by: "parent", note: "" });

    return {
      nextMedId: 5,
      nextMsgId: 2,
      profile: {
        id: 1,
        parent_name: "Mom (Lakshmi)",
        child_name: "Aarav",
        grace_minutes: 30,
        updated_at: nowIso,
      },
      medications,
      dose_logs,
      messages: [
        {
          id: 1,
          sender_role: "child",
          sender_name: "Aarav",
          kind: "encouragement",
          body: "Good morning Mom! Remember to drink water with your morning tablets. Call me after lunch!",
          acknowledged: false,
          created_at: nowIso,
        },
      ],
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore corrupted storage
    }
    const seeded = createSeedStore();
    saveStore(seeded);
    return seeded;
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }

  function computeLocalDoseStatus(schedHHMM, targetDateStr, refDateStr, refHHMM, graceMinutes, logRow) {
    if (logRow) return logRow.status;
    if (targetDateStr < refDateStr) return "missed";
    if (targetDateStr > refDateStr) return "upcoming";

    const schedMins = parseHHMM(schedHHMM);
    const nowMins = parseHHMM(refHHMM);
    if (nowMins > schedMins + graceMinutes) return "missed";
    if (nowMins >= schedMins - 30) return "due";
    return "upcoming";
  }

  function buildLocalDashboard(store, targetDateStr, refHHMM) {
    const refDateStr = localDateISO();
    const graceMinutes = Number(store.profile.grace_minutes) || 30;
    const logMap = new Map();
    store.dose_logs
      .filter((l) => l.dose_date === targetDateStr)
      .forEach((l) => logMap.set(`${l.medication_id}|${l.scheduled_time}`, l));

    const medications = [...store.medications].sort(
      (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)
    );
    const doses = [];
    const low_stock_alerts = [];

    for (const med of medications) {
      if (!med.active) continue;
      if (med.pills_remaining <= med.low_stock_threshold) {
        low_stock_alerts.push({
          medication_id: med.id,
          name: med.name,
          pills_remaining: med.pills_remaining,
        });
      }
      for (const schedTime of med.times) {
        const logRow = logMap.get(`${med.id}|${schedTime}`) || null;
        const status = computeLocalDoseStatus(
          schedTime,
          targetDateStr,
          refDateStr,
          refHHMM,
          graceMinutes,
          logRow
        );
        doses.push({
          dose_key: `${med.id}|${targetDateStr}|${schedTime}`,
          medication_id: med.id,
          medication_name: med.name,
          dosage: med.dosage,
          form: med.form,
          color: med.color,
          meal_timing: med.meal_timing,
          instructions: med.instructions,
          pills_remaining: med.pills_remaining,
          dose_date: targetDateStr,
          scheduled_time: schedTime,
          period: timePeriodLabel(schedTime),
          status,
          taken_at: logRow ? logRow.taken_at : null,
          logged_by: logRow ? logRow.logged_by : null,
          note: logRow ? logRow.note : "",
        });
      }
    }

    doses.sort(
      (a, b) =>
        parseHHMM(a.scheduled_time) - parseHHMM(b.scheduled_time) ||
        a.medication_name.localeCompare(b.medication_name)
    );

    const summary = {
      total: doses.length,
      taken: doses.filter((d) => d.status === "taken").length,
      due: doses.filter((d) => d.status === "due").length,
      upcoming: doses.filter((d) => d.status === "upcoming").length,
      missed: doses.filter((d) => d.status === "missed").length,
      skipped: doses.filter((d) => d.status === "skipped").length,
    };

    const overdue_alerts = doses
      .filter((d) => d.status === "missed")
      .map((d) => ({
        medication_id: d.medication_id,
        medication_name: d.medication_name,
        dosage: d.dosage,
        scheduled_time: d.scheduled_time,
        period: d.period,
      }));

    const parentActivities = [
      ...store.dose_logs.filter((l) => l.logged_by === "parent" && l.taken_at).map((l) => l.taken_at),
      ...store.messages.filter((m) => m.sender_role === "parent").map((m) => m.created_at),
    ].sort();

    return {
      date: targetDateStr,
      reference_time: refHHMM,
      profile: store.profile,
      summary,
      doses,
      medications,
      overdue_alerts,
      low_stock_alerts,
      messages: [...store.messages].sort((a, b) => b.id - a.id).slice(0, 20),
      last_parent_activity: parentActivities.length ? parentActivities[parentActivities.length - 1] : null,
    };
  }

  function buildLocalHistory(store, endDateStr, days, refHHMM) {
    const refDateStr = localDateISO();
    const graceMinutes = Number(store.profile.grace_minutes) || 30;
    const activeMeds = store.medications.filter((m) => m.active);
    const daily = [];
    let overallScheduled = 0;
    let overallTaken = 0;

    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const dayStr = addDaysISO(endDateStr, -offset);
      const logMap = new Map();
      store.dose_logs
        .filter((l) => l.dose_date === dayStr)
        .forEach((l) => logMap.set(`${l.medication_id}|${l.scheduled_time}`, l));

      let scheduled = 0;
      let taken = 0;
      let missed = 0;
      let skipped = 0;

      for (const med of activeMeds) {
        for (const schedTime of med.times) {
          const logRow = logMap.get(`${med.id}|${schedTime}`) || null;
          const status = computeLocalDoseStatus(
            schedTime,
            dayStr,
            refDateStr,
            refHHMM,
            graceMinutes,
            logRow
          );
          scheduled += 1;
          if (status === "taken") taken += 1;
          else if (status === "missed") missed += 1;
          else if (status === "skipped") skipped += 1;
        }
      }

      const completedWindow = taken + missed + skipped;
      const adherence_pct = completedWindow > 0 ? Math.round((taken / completedWindow) * 100) : 100;
      overallScheduled += completedWindow;
      overallTaken += taken;

      daily.push({
        date: dayStr,
        label: dayLabel(dayStr),
        scheduled,
        taken,
        missed,
        skipped,
        adherence_pct,
      });
    }

    return {
      days,
      overall_adherence_pct: overallScheduled > 0 ? Math.round((overallTaken / overallScheduled) * 100) : 100,
      daily,
    };
  }

  function normalizeMedicationPayload(payload) {
    const name = String(payload.name || "").trim();
    const dosage = String(payload.dosage || "").trim();
    if (!name || !dosage) throw new Error("Medication name and dosage are required.");

    const rawTimes = Array.isArray(payload.times)
      ? payload.times
      : String(payload.times || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
    if (!rawTimes.length) throw new Error("At least one scheduled time (HH:MM) is required.");

    const normalizedTimes = Array.from(
      new Set(
        rawTimes.map((t) => {
          const mins = parseHHMM(t);
          return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
        })
      )
    ).sort((a, b) => parseHHMM(a) - parseHHMM(b));

    return {
      name,
      dosage,
      form: String(payload.form || "tablet").trim() || "tablet",
      color: String(payload.color || "#0f766e").trim() || "#0f766e",
      meal_timing: String(payload.meal_timing || "After meal").trim() || "After meal",
      times: normalizedTimes,
      instructions: String(payload.instructions || "").trim(),
      pills_remaining: Math.max(0, Number(payload.pills_remaining ?? 30)),
      low_stock_threshold: Math.max(1, Number(payload.low_stock_threshold ?? 7)),
      active: Boolean(payload.active ?? true),
    };
  }

  function localApi(url, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const [path, queryStr = ""] = url.split("?");
    const params = new URLSearchParams(queryStr);
    const body = options.body ? JSON.parse(options.body) : {};
    const store = loadStore();

    if (method === "GET" && path === "api/dashboard") {
      const targetDate = params.get("date") || localDateISO();
      const nowTime = params.get("now") || `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
      return buildLocalDashboard(store, targetDate, nowTime);
    }

    if (method === "GET" && path === "api/history") {
      const targetDate = params.get("date") || localDateISO();
      const days = Math.max(1, Math.min(30, Number(params.get("days") || 7)));
      const nowTime = params.get("now") || `${String(new Date().getHours()).padStart(2, "0")}:${String(new Date().getMinutes()).padStart(2, "0")}`;
      return buildLocalHistory(store, targetDate, days, nowTime);
    }

    if (method === "POST" && path === "api/doses/log") {
      const medId = Number(body.medication_id);
      const med = store.medications.find((m) => m.id === medId);
      if (!med) throw new Error(`Medication ${medId} not found`);

      const idx = store.dose_logs.findIndex(
        (l) =>
          l.medication_id === medId &&
          l.dose_date === body.dose_date &&
          l.scheduled_time === body.scheduled_time
      );
      const existing = idx >= 0 ? store.dose_logs[idx] : null;
      const action = String(body.status || "").toLowerCase();

      if (action === "undo") {
        if (existing) {
          if (existing.status === "taken") med.pills_remaining += 1;
          store.dose_logs.splice(idx, 1);
          saveStore(store);
        }
        return { ok: true, status: "pending" };
      }

      const nowIso = new Date().toISOString().slice(0, 19);
      if (!existing) {
        store.dose_logs.push({
          medication_id: medId,
          dose_date: body.dose_date,
          scheduled_time: body.scheduled_time,
          status: action,
          taken_at: nowIso,
          logged_by: body.logged_by || "parent",
          note: String(body.note || "").trim(),
        });
        if (action === "taken") med.pills_remaining = Math.max(0, med.pills_remaining - 1);
      } else {
        if (existing.status !== action) {
          if (existing.status === "taken" && action !== "taken") med.pills_remaining += 1;
          else if (existing.status !== "taken" && action === "taken") med.pills_remaining = Math.max(0, med.pills_remaining - 1);
        }
        existing.status = action;
        existing.taken_at = nowIso;
        existing.logged_by = body.logged_by || "parent";
        existing.note = String(body.note || "").trim();
      }
      saveStore(store);
      return { ok: true, status: action, taken_at: nowIso };
    }

    if (method === "POST" && path === "api/medications") {
      const med = normalizeMedicationPayload(body);
      const id = store.nextMedId++;
      store.medications.push({ id, ...med });
      saveStore(store);
      return { ok: true, id };
    }

    if (method === "PUT" && path.startsWith("api/medications/")) {
      const medId = Number(path.split("/")[2]);
      const idx = store.medications.findIndex((m) => m.id === medId);
      if (idx < 0) throw new Error(`Medication ${medId} not found`);
      const med = normalizeMedicationPayload(body);
      store.medications[idx] = { id: medId, ...med };
      saveStore(store);
      return { ok: true };
    }

    if (method === "DELETE" && path.startsWith("api/medications/")) {
      const medId = Number(path.split("/")[2]);
      store.medications = store.medications.filter((m) => m.id !== medId);
      store.dose_logs = store.dose_logs.filter((l) => l.medication_id !== medId);
      saveStore(store);
      return { ok: true };
    }

    if (method === "POST" && path === "api/messages") {
      const sender_role = body.sender_role || "child";
      const text = String(body.body || "").trim();
      if (!text) throw new Error("Message body cannot be empty.");
      const sender_name =
        String(body.sender_name || "").trim() ||
        (sender_role === "child" ? store.profile.child_name : store.profile.parent_name);
      const id = store.nextMsgId++;
      store.messages.push({
        id,
        sender_role,
        sender_name,
        kind: body.kind || "note",
        body: text,
        acknowledged: false,
        created_at: new Date().toISOString().slice(0, 19),
      });
      saveStore(store);
      return { ok: true, id };
    }

    if (method === "POST" && path.startsWith("api/messages/") && path.endsWith("/ack")) {
      const msgId = Number(path.split("/")[2]);
      const msg = store.messages.find((m) => m.id === msgId);
      if (msg) msg.acknowledged = true;
      saveStore(store);
      return { ok: true };
    }

    if (method === "PUT" && path === "api/profile") {
      store.profile = {
        id: 1,
        parent_name: String(body.parent_name || "").trim() || "Mom",
        child_name: String(body.child_name || "").trim() || "Child",
        grace_minutes: Math.max(5, Math.min(180, Number(body.grace_minutes || 30))),
        updated_at: new Date().toISOString().slice(0, 19),
      };
      saveStore(store);
      return { ok: true };
    }

    if (method === "POST" && path === "api/demo/reset") {
      const fresh = createSeedStore();
      saveStore(fresh);
      return { ok: true };
    }

    throw new Error(`Unsupported operation: ${method} ${path}`);
  }

  async function detectBackend() {
    if (state.useServerApi !== null) return state.useServerApi;
    if (window.location.protocol === "file:") {
      state.useServerApi = false;
      return false;
    }
    try {
      const res = await fetch("api/health", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        state.useServerApi = data && data.status === "ok";
        return state.useServerApi;
      }
    } catch {
      // Fall through to browser localStorage mode
    }
    state.useServerApi = false;
    return false;
  }

  async function api(url, options = {}) {
    const cleanUrl = url.replace(/^\//, "");
    const hasServer = await detectBackend();
    if (!hasServer) {
      return localApi(cleanUrl, options);
    }

    const res = await fetch(cleanUrl, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function playGentleChime() {
    if (!state.soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch {
      // Ignore audio restrictions if browser hasn't unlocked audio
    }
  }

  function speakText(text) {
    if (!("speechSynthesis" in window)) {
      showToast("Voice readout is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.92;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  }

  function buildQueryParams() {
    const params = new URLSearchParams();
    const today = new Date();
    params.set("date", localDateISO(today));
    if (state.previewTime !== "live") {
      params.set("now", state.previewTime);
    } else {
      const hh = String(today.getHours()).padStart(2, "0");
      const min = String(today.getMinutes()).padStart(2, "0");
      params.set("now", `${hh}:${min}`);
    }
    return params.toString();
  }

  async function refreshAll() {
    const qs = buildQueryParams();
    const [dashboard, history] = await Promise.all([
      api(`api/dashboard?${qs}`),
      api(`api/history?days=7&${qs}`),
    ]);
    state.dashboard = dashboard;
    state.history = history;
    render();
  }

  function setMode(mode) {
    state.mode = mode;
    els.btnModeParent.classList.toggle("active", mode === "parent");
    els.btnModeChild.classList.toggle("active", mode === "child");
    els.viewParent.classList.toggle("hidden", mode !== "parent");
    els.viewChild.classList.toggle("hidden", mode !== "child");
  }

  function statusLabel(status) {
    switch (status) {
      case "taken":
        return "✓ Taken";
      case "due":
        return "⏰ Due Now";
      case "missed":
        return "⚠️ Overdue";
      case "skipped":
        return "Skipped";
      default:
        return "Upcoming";
    }
  }

  function periodIcon(period) {
    switch (period) {
      case "Morning":
        return "🌅";
      case "Afternoon":
        return "☀️";
      case "Evening":
        return "🌇";
      default:
        return "🌙";
    }
  }

  function createDoseCardHtml(dose) {
    const isDone = dose.status === "taken" || dose.status === "skipped";
    const takenInfo = dose.taken_at
      ? `Logged at ${formatTimestamp(dose.taken_at)}`
      : "";

    return `
      <article class="dose-card card status-${escapeHtml(dose.status)}">
        <div class="dose-card-top">
          <div>
            <div class="dose-time-row">
              <span class="med-dot" style="background:${escapeHtml(dose.color)}"></span>
              <span>${format12h(dose.scheduled_time)}</span>
              <span class="muted-text">· ${escapeHtml(dose.meal_timing)}</span>
            </div>
            <h4 class="dose-med-name">${escapeHtml(dose.medication_name)}</h4>
            <p class="dose-dosage">${escapeHtml(dose.dosage)} (${escapeHtml(dose.form)})</p>
          </div>
          <span class="status-badge ${escapeHtml(dose.status)}">${statusLabel(dose.status)}</span>
        </div>
        ${
          dose.instructions
            ? `<p class="dose-instructions">${escapeHtml(dose.instructions)}</p>`
            : ""
        }
        ${takenInfo ? `<p class="muted-text">${escapeHtml(takenInfo)}</p>` : ""}
        <div class="dose-actions">
          ${
            !isDone
              ? `<button class="btn-take-huge" data-action="take" data-med="${dose.medication_id}" data-date="${dose.dose_date}" data-time="${dose.scheduled_time}">
                   ✓ I Took This
                 </button>
                 <button class="btn-secondary-sm" data-action="skip" data-med="${dose.medication_id}" data-date="${dose.dose_date}" data-time="${dose.scheduled_time}">
                   Skip
                 </button>`
              : `<button class="btn-secondary-sm" data-action="undo" data-med="${dose.medication_id}" data-date="${dose.dose_date}" data-time="${dose.scheduled_time}">
                   ↺ Undo
                 </button>`
          }
          <button class="btn-secondary-sm" data-action="speak" data-med-name="${escapeHtml(dose.medication_name)}" data-dosage="${escapeHtml(dose.dosage)}" data-meal="${escapeHtml(dose.meal_timing)}" data-time="${format12h(dose.scheduled_time)}">
            🔊 Listen
          </button>
        </div>
      </article>
    `;
  }

  function renderParentView() {
    const d = state.dashboard;
    if (!d) return;

    const { profile, summary, doses, messages } = d;
    document.querySelectorAll(".child-name-inline").forEach((el) => {
      el.textContent = profile.child_name;
    });
    document.querySelectorAll(".parent-name-inline").forEach((el) => {
      el.textContent = profile.parent_name;
    });

    const refHour = Number(d.reference_time.split(":")[0]);
    const greetingPrefix =
      refHour < 12 ? "Good morning" : refHour < 17 ? "Good afternoon" : "Good evening";

    els.parentClockLine.textContent = `${new Date().toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
    })} · ${format12h(d.reference_time)}${state.previewTime !== "live" ? " (Preview)" : ""}`;
    els.parentGreeting.textContent = `${greetingPrefix}, ${profile.parent_name}`;

    const pct = summary.total ? Math.round((summary.taken / summary.total) * 100) : 100;
    els.parentProgressFill.style.width = `${pct}%`;
    els.parentProgressText.textContent =
      summary.taken === summary.total && summary.total > 0
        ? `Wonderful! You took all ${summary.total} medicines scheduled today.`
        : `${summary.taken} of ${summary.total} medicines taken today.`;

    const latestUnreadChildMsg = messages.find(
      (m) => m.sender_role === "child" && !m.acknowledged
    );
    if (latestUnreadChildMsg) {
      els.parentFamilyBanner.classList.remove("hidden");
      els.parentFamilyBanner.innerHTML = `
        <div class="family-banner-text">
          <h4>💛 Note from ${escapeHtml(latestUnreadChildMsg.sender_name)}</h4>
          <p>${escapeHtml(latestUnreadChildMsg.body)}</p>
        </div>
        <div class="family-banner-actions">
          <button class="btn-secondary-sm" id="btn-read-child-note" type="button">🔊 Read Aloud</button>
          <button class="primary-btn" id="btn-ack-child-note" type="button">👍 Got It</button>
        </div>
      `;
      document.getElementById("btn-read-child-note").onclick = () =>
        speakText(`Message from ${latestUnreadChildMsg.sender_name}. ${latestUnreadChildMsg.body}`);
      document.getElementById("btn-ack-child-note").onclick = async () => {
        await api(`api/messages/${latestUnreadChildMsg.id}/ack`, { method: "POST", body: "{}" });
        showToast("Message acknowledged!");
        await refreshAll();
      };
    } else {
      els.parentFamilyBanner.classList.add("hidden");
    }

    const attentionDoses = doses.filter(
      (dose) => dose.status === "due" || dose.status === "missed"
    );
    els.dueCountPill.textContent = String(attentionDoses.length);
    els.parentDueList.innerHTML = attentionDoses.length
      ? attentionDoses.map(createDoseCardHtml).join("")
      : `<div class="empty-state">All caught up right now! No medicines are currently due.</div>`;

    els.totalCountPill.textContent = `${doses.length} doses`;
    const periods = ["Morning", "Afternoon", "Evening", "Night"];
    const groupedHtml = periods
      .map((period) => {
        const items = doses.filter((x) => x.period === period);
        if (!items.length) return "";
        return `
          <div>
            <h4 class="period-group-title">${periodIcon(period)} ${period}</h4>
            <div class="dose-grid">
              ${items.map(createDoseCardHtml).join("")}
            </div>
          </div>
        `;
      })
      .join("");
    els.parentScheduleGroups.innerHTML =
      groupedHtml || `<div class="empty-state">No active medications scheduled yet.</div>`;
  }

  function renderChildDashboard() {
    const d = state.dashboard;
    const h = state.history;
    if (!d || !h) return;

    const { profile, summary, doses, medications, overdue_alerts, low_stock_alerts, messages } = d;

    els.childKpiTaken.textContent = `${summary.taken} / ${summary.total}`;
    els.childKpiSub.textContent = `${summary.due} due now · ${summary.upcoming} upcoming`;

    els.childKpiMissed.textContent = String(summary.missed);
    els.childKpiMissed.style.color = summary.missed > 0 ? "var(--danger)" : "var(--success)";
    els.childKpiMissedSub.textContent =
      summary.missed > 0 ? "Action recommended" : "No missed doses today";

    els.childKpiAdherence.textContent = `${h.overall_adherence_pct}%`;
    els.childKpiActivity.textContent = formatTimestamp(d.last_parent_activity);

    const totalAlerts = overdue_alerts.length + low_stock_alerts.length;
    els.alertsBadge.textContent = totalAlerts ? `${totalAlerts} Alert(s)` : "All Clear";
    els.alertsBadge.className = `badge ${totalAlerts ? "alert" : "neutral"}`;

    const alertHtmlParts = [];
    overdue_alerts.forEach((a) => {
      alertHtmlParts.push(`
        <div class="alert-item">
          <div>
            <strong>⚠️ Overdue: ${escapeHtml(a.medication_name)}</strong> (${escapeHtml(a.dosage)})<br />
            <span class="muted-text">Scheduled for ${format12h(a.scheduled_time)} (${escapeHtml(a.period)})</span>
          </div>
          <div class="alert-item-actions">
            <button class="secondary-btn" data-alert-remind="${escapeHtml(a.medication_name)}" data-alert-time="${format12h(a.scheduled_time)}">
              🔔 Remind
            </button>
            <button class="primary-btn" data-alert-take="${a.medication_id}" data-alert-rawtime="${a.scheduled_time}" data-alert-date="${d.date}">
              Mark Taken
            </button>
          </div>
        </div>
      `);
    });
    low_stock_alerts.forEach((s) => {
      alertHtmlParts.push(`
        <div class="alert-item low-stock">
          <div>
            <strong>📦 Low Stock: ${escapeHtml(s.name)}</strong><br />
            <span class="muted-text">Only ${s.pills_remaining} dose(s) remaining</span>
          </div>
          <button class="secondary-btn" data-edit-med="${s.medication_id}">Update Stock</button>
        </div>
      `);
    });
    els.childAlertsList.innerHTML = alertHtmlParts.length
      ? alertHtmlParts.join("")
      : `<div class="empty-state">Everything looks great! No missed doses or low-stock warnings.</div>`;

    els.childMessagesList.innerHTML = messages.length
      ? messages
          .map(
            (m) => `
          <div class="msg-item ${m.sender_role === "parent" ? "from-parent" : ""}">
            <div class="msg-meta">
              <strong>${escapeHtml(m.sender_name)} (${escapeHtml(m.sender_role)})</strong>
              <span>${formatTimestamp(m.created_at)} ${m.acknowledged ? "· Seen ✓" : ""}</span>
            </div>
            <div>${escapeHtml(m.body)}</div>
          </div>
        `
          )
          .join("")
      : `<div class="empty-state">No family messages yet.</div>`;

    els.adherenceChart.innerHTML = h.daily
      .map(
        (day) => `
        <div class="chart-col" title="${day.date}: ${day.taken} taken, ${day.missed} missed">
          <span class="chart-pct">${day.adherence_pct}%</span>
          <div class="chart-bar-track">
            <div class="chart-bar-fill ${day.adherence_pct < 75 ? "warn" : ""}" style="height:${day.adherence_pct}%"></div>
          </div>
          <span class="chart-day">${escapeHtml(day.label)}</span>
        </div>
      `
      )
      .join("");

    els.childTodayDoses.innerHTML = doses.length
      ? doses
          .map(
            (dose) => `
          <div class="child-dose-row">
            <div>
              <strong>${format12h(dose.scheduled_time)} — ${escapeHtml(dose.medication_name)}</strong>
              <div class="muted-text">${escapeHtml(dose.dosage)} · ${escapeHtml(dose.meal_timing)}</div>
            </div>
            <span class="status-badge ${escapeHtml(dose.status)}">${statusLabel(dose.status)}</span>
          </div>
        `
          )
          .join("")
      : `<div class="empty-state">No doses scheduled today.</div>`;

    els.childMedsList.innerHTML = medications
      .map(
        (med) => `
        <article class="med-manage-card ${med.active ? "" : "paused"}">
          <div class="med-manage-head">
            <div class="dose-time-row">
              <span class="med-dot" style="background:${escapeHtml(med.color)}"></span>
              <strong>${escapeHtml(med.name)}</strong>
            </div>
            <span class="muted-text">${med.active ? "Active" : "Paused"}</span>
          </div>
          <div>${escapeHtml(med.dosage)} · ${escapeHtml(med.meal_timing)}</div>
          <div class="muted-text">Times: ${med.times.map(format12h).join(", ")}</div>
          <div class="muted-text">Stock left: <strong>${med.pills_remaining}</strong></div>
          <div class="dose-actions">
            <button class="btn-secondary-sm" data-edit-med="${med.id}">Edit</button>
            <button class="btn-secondary-sm" data-delete-med="${med.id}">Delete</button>
          </div>
        </article>
      `
      )
      .join("");

    els.inputParentName.value = profile.parent_name;
    els.inputChildName.value = profile.child_name;
    els.inputGraceMinutes.value = profile.grace_minutes;
  }

  function render() {
    renderParentView();
    renderChildDashboard();
  }

  function openMedModal(med = null) {
    els.medModalTitle.textContent = med ? `Edit ${med.name}` : "Add Medication";
    els.medId.value = med ? String(med.id) : "";
    els.medName.value = med ? med.name : "";
    els.medDosage.value = med ? med.dosage : "";
    els.medFormType.value = med ? med.form : "tablet";
    els.medMealTiming.value = med ? med.meal_timing : "After meal";
    els.medColor.value = med ? med.color : "#0f766e";
    els.medTimes.value = med ? med.times.join(", ") : "08:00";
    els.medPills.value = med ? med.pills_remaining : 30;
    els.medThreshold.value = med ? med.low_stock_threshold : 7;
    els.medActive.checked = med ? Boolean(med.active) : true;
    els.medInstructions.value = med ? med.instructions : "";
    els.medModal.classList.remove("hidden");
  }

  function closeMedModal() {
    els.medModal.classList.add("hidden");
  }

  els.btnModeParent.addEventListener("click", () => setMode("parent"));
  els.btnModeChild.addEventListener("click", () => setMode("child"));

  els.timePreviewSelect.addEventListener("change", async (e) => {
    state.previewTime = e.target.value;
    await refreshAll();
  });

  els.btnLargeText.addEventListener("click", () => {
    state.largeText = !state.largeText;
    document.body.classList.toggle("large-text", state.largeText);
    els.btnLargeText.setAttribute("aria-pressed", String(state.largeText));
  });

  els.btnSoundToggle.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    els.btnSoundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
    els.btnSoundToggle.textContent = state.soundEnabled ? "🔔 Chime On" : "🔕 Chime Off";
  });

  els.viewParent.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === "speak") {
      speakText(
        `${btn.dataset.medName}, ${btn.dataset.dosage}. Scheduled for ${btn.dataset.time}, ${btn.dataset.meal}.`
      );
      return;
    }

    const status = action === "take" ? "taken" : action === "skip" ? "skipped" : "undo";
    await api("api/doses/log", {
      method: "POST",
      body: JSON.stringify({
        medication_id: Number(btn.dataset.med),
        dose_date: btn.dataset.date,
        scheduled_time: btn.dataset.time,
        status,
        logged_by: "parent",
      }),
    });

    if (status === "taken") {
      playGentleChime();
      showToast("Great job! Dose marked as taken.");
    } else if (status === "skipped") {
      showToast("Dose marked as skipped.");
    } else {
      showToast("Dose restored to pending.");
    }
    await refreshAll();
  });

  els.btnParentOkay.addEventListener("click", async () => {
    await api("api/messages", {
      method: "POST",
      body: JSON.stringify({
        sender_role: "parent",
        kind: "checkin",
        body: "I'm doing okay and feeling fine today! ❤️",
      }),
    });
    playGentleChime();
    showToast("Sent an 'I'm okay' check-in to your family!");
    await refreshAll();
  });

  els.btnParentRefill.addEventListener("click", async () => {
    await api("api/messages", {
      method: "POST",
      body: JSON.stringify({
        sender_role: "parent",
        kind: "refill_request",
        body: "Please help order a medicine refill soon. 📦",
      }),
    });
    showToast("Refill request sent to your caregiver!");
    await refreshAll();
  });

  els.btnParentSpeakSummary.addEventListener("click", () => {
    if (!state.dashboard) return;
    const pending = state.dashboard.doses.filter(
      (d) => d.status === "due" || d.status === "missed"
    );
    if (!pending.length) {
      speakText("You are all caught up right now. No medicines are currently due.");
      return;
    }
    const lines = pending
      .map((d) => `${d.medication_name}, ${d.dosage}, ${d.meal_timing}`)
      .join(". Next: ");
    speakText(`You have ${pending.length} medicine due now. ${lines}.`);
  });

  els.childMessageForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = els.childMessageInput.value.trim();
    if (!body) return;
    await api("api/messages", {
      method: "POST",
      body: JSON.stringify({ sender_role: "child", kind: "encouragement", body }),
    });
    els.childMessageInput.value = "";
    showToast("Note sent to Parent View!");
    await refreshAll();
  });

  els.btnQuickReminder.addEventListener("click", async () => {
    await api("api/messages", {
      method: "POST",
      body: JSON.stringify({
        sender_role: "child",
        kind: "reminder",
        body: "Gentle reminder to please take your scheduled medicine with water! 💧",
      }),
    });
    showToast("Gentle reminder sent!");
    await refreshAll();
  });

  els.viewChild.addEventListener("click", async (e) => {
    const remindBtn = e.target.closest("button[data-alert-remind]");
    if (remindBtn) {
      await api("api/messages", {
        method: "POST",
        body: JSON.stringify({
          sender_role: "child",
          kind: "reminder",
          body: `Hi! Friendly reminder to take ${remindBtn.dataset.alertRemind} (scheduled for ${remindBtn.dataset.alertTime}).`,
        }),
      });
      showToast("Reminder sent to Parent View!");
      await refreshAll();
      return;
    }

    const takeBtn = e.target.closest("button[data-alert-take]");
    if (takeBtn) {
      await api("api/doses/log", {
        method: "POST",
        body: JSON.stringify({
          medication_id: Number(takeBtn.dataset.alertTake),
          dose_date: takeBtn.dataset.alertDate,
          scheduled_time: takeBtn.dataset.alertRawtime,
          status: "taken",
          logged_by: "child",
          note: "Confirmed via phone check-in",
        }),
      });
      showToast("Marked as taken on parent's behalf.");
      await refreshAll();
      return;
    }

    const editBtn = e.target.closest("button[data-edit-med]");
    if (editBtn && state.dashboard) {
      const med = state.dashboard.medications.find(
        (m) => m.id === Number(editBtn.dataset.editMed)
      );
      if (med) openMedModal(med);
      return;
    }

    const delBtn = e.target.closest("button[data-delete-med]");
    if (delBtn) {
      const id = Number(delBtn.dataset.deleteMed);
      await api(`api/medications/${id}`, { method: "DELETE" });
      showToast("Medication removed.");
      await refreshAll();
    }
  });

  els.btnOpenAddMed.addEventListener("click", () => openMedModal(null));
  els.btnCloseMedModal.addEventListener("click", closeMedModal);
  els.btnCancelMed.addEventListener("click", closeMedModal);

  els.medForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = els.medId.value;
    const payload = {
      name: els.medName.value.trim(),
      dosage: els.medDosage.value.trim(),
      form: els.medFormType.value,
      meal_timing: els.medMealTiming.value,
      color: els.medColor.value,
      times: els.medTimes.value,
      pills_remaining: Number(els.medPills.value),
      low_stock_threshold: Number(els.medThreshold.value),
      active: els.medActive.checked,
      instructions: els.medInstructions.value.trim(),
    };

    try {
      if (id) {
        await api(`api/medications/${id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showToast("Medication updated.");
      } else {
        await api("api/medications", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast("Medication added.");
      }
      closeMedModal();
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    }
  });

  els.profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await api("api/profile", {
      method: "PUT",
      body: JSON.stringify({
        parent_name: els.inputParentName.value.trim(),
        child_name: els.inputChildName.value.trim(),
        grace_minutes: Number(els.inputGraceMinutes.value),
      }),
    });
    showToast("Family settings saved.");
    await refreshAll();
  });

  els.btnDemoReset.addEventListener("click", async () => {
    await api("api/demo/reset", { method: "POST", body: "{}" });
    showToast("Demo data reset.");
    await refreshAll();
  });

  refreshAll().catch((err) => showToast(err.message));
  setInterval(() => {
    if (state.previewTime === "live") {
      refreshAll().catch(() => {});
    }
  }, 30000);
})();
