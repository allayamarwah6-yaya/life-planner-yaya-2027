/* ============================================================================
   SUMMIT 2027 — LIFE PLANNER (KOMPRE 1 BULAN, SKRIPSI & DAILY NOTIFICATIONS)
   ============================================================================ */

const STORAGE_KEY = 'summit_2027_life_planner_v2';
const LEGACY_STORAGE_KEY = 'summit_2027_life_planner_v1';

const CATEGORY_META = {
  'Analisis Real': { cls: 'cat-anril', dot: '#D97745', group: 'Kompre' },
  'Kalkulus': { cls: 'cat-kalk', dot: '#E09F3E', group: 'Kompre' },
  'Statistika': { cls: 'cat-stat', dot: '#D4A82A', group: 'Kompre' },
  'Aljabar': { cls: 'cat-alj', dot: '#4A77B5', group: 'Kompre' },
  'Algoritma & Daspro': { cls: 'cat-algo', dot: '#4D9A62', group: 'Kompre' },
  'Majelis 1': { cls: 'cat-m1', dot: '#7B5EA7', group: 'Kompre' },
  'Simulasi': { cls: 'cat-sim', dot: '#64748B', group: 'Kompre' },
  'Skripsi': { cls: 'cat-skripsi', dot: '#C23B7A', group: 'Skripsi' },
  'Harian': { cls: 'cat-harian', dot: '#2A8BB8', group: 'Harian' },
  'Skill': { cls: 'cat-skill', dot: '#1D8A99', group: 'Skill' },
};

const HARI_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// ---- DEFAULT STATE ----
function createInitialState() {
  const seed = window.KOMPRE_SEED || { kompreTasks: [], majelis1Kisi: [], anNaba: [], gdriveCatalog: [] };
  return {
    profile: {
      name: 'Explorer',
      motto: 'One step at a time.',
      wordOfYear: 'Growth',
      theme: 'plum',
      soundEnabled: true,
      defaultRemind: 10,
    },
    gamification: {
      xp: 125,
      streak: 0,
      lastDoneDate: null,
    },
    tasks: JSON.parse(JSON.stringify(seed.kompreTasks)),
    majelis1Kisi: JSON.parse(JSON.stringify(seed.majelis1Kisi)),
    anNaba: JSON.parse(JSON.stringify(seed.anNaba)),
    coreTopics: JSON.parse(JSON.stringify(seed.coreTopics || [])),
    practiceQuestions: JSON.parse(JSON.stringify(seed.practiceQuestions || [])),
    thesis: {
      title: 'Tulis judul skripsi Anda di sini...',
      advisor1: 'Dosen Pembimbing 1',
      advisor2: 'Dosen Pembimbing 2',
      targetDate: '2027-06-30',
      chapters: [
        { id: 'bab1', name: 'Bab 1 — Pendahuluan & Proposal', progress: 80, notes: 'Latar belakang, rumusan masalah, tujuan.' },
        { id: 'bab2', name: 'Bab 2 — Landasan Teori & Tinjauan Pustaka', progress: 50, notes: 'Definisi formal, teorema utama, referensi jurnal.' },
        { id: 'bab3', name: 'Bab 3 — Metodologi Penelitian', progress: 30, notes: 'Alur penelitian, sumber data / model matematis.' },
        { id: 'bab4', name: 'Bab 4 — Hasil & Pembahasan', progress: 0, notes: 'Analisis perhitungan, simulasi, interpretasi hasil.' },
        { id: 'bab5', name: 'Bab 5 — Kesimpulan, Saran & Lampiran', progress: 0, notes: 'Kesimpulan, saran, daftar pustaka, abstrak.' },
        { id: 'sidang', name: 'Revisi, Bimbingan Akhir & Sidang Munaqasyah', progress: 0, notes: 'ACC pembimbing, daftar sidang, slide presentasi.' },
      ],
      logs: [
        { id: 'log-1', date: '2027-01-01', note: 'Mulai menyusun jadwal paralel: Kompre 1 bulan + rutin menulis skripsi.' }
      ]
    },
    goals: [
      { id: 'g1', category: 'Kompre', title: 'Lulus Ujian Komprehensif Majelis 1 & Majelis 2', target: '31 Januari 2027', progress: 10 },
      { id: 'g2', category: 'Majelis 1', title: 'Hafal Mutqin QS. An-Naba Ayat 1–40 & Tes Tulis Arab', target: '15 Januari 2027', progress: 0 },
      { id: 'g3', category: 'Skripsi', title: 'Selesaikan Draft Bab 1–4 & Rutin Bimbingan', target: 'Mei 2027', progress: 25 },
      { id: 'g4', category: 'Harian', title: 'Konsisten 2 Sesi Belajar Kompre + 1 Sesi Skripsi/Hari', target: 'Januari 2027', progress: 5 },
    ],
    reflections: [],
    firedReminders: {}, // key: `${taskId}_${date}_${remind}` -> timestamp
    scoreTargets: {
      'Kalkulus': 70,
      'Statistika': 75,
      'Aljabar': 65,
      'Algoritma & Daspro': 60,
      'Analisis Real': 45,
    },
  };
}

let state = loadState();
let currentView = 'today';
let selectedDate = getTodayISO();
let todayFilter = 'all';
let kompreSubtab = 'jadwal';
let kompreFilterMatkul = 'all';
let kompreFilterWeek = 'all';
let practiceFilterMatkul = 'all';
let strategyOpen = false;
let calYear = Number(selectedDate.slice(0, 4));
let calMonth = Number(selectedDate.slice(5, 7)) - 1;
let activeReminderTaskId = null;

// Study Room timer state
let timerSecondsLeft = 25 * 60;
let timerTotalSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;
let timerFocusedTaskId = '';

// ---- PERSISTENCE ----
function mergeById(savedArr, seedArr) {
  if (!Array.isArray(savedArr) || savedArr.length === 0) return seedArr;
  const existingIds = new Set(savedArr.map(x => x.id));
  const extras = (seedArr || []).filter(x => !existingIds.has(x.id));
  return [...savedArr, ...extras];
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const base = createInitialState();
    if (!raw) {
      // Smoothly migrate profile, thesis, goals, etc. from v1 if present, while adopting new v2 4-session schedule
      const oldRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (oldRaw) {
        const old = JSON.parse(oldRaw);
        const migrated = {
          ...base,
          profile: { ...base.profile, ...(old.profile || {}) },
          gamification: { ...base.gamification, ...(old.gamification || {}) },
          thesis: { ...base.thesis, ...(old.thesis || {}) },
          goals: (old.goals && old.goals.length) ? old.goals : base.goals,
          majelis1Kisi: mergeById(old.majelis1Kisi, base.majelis1Kisi),
          anNaba: (old.anNaba && old.anNaba.length) ? old.anNaba : base.anNaba,
          coreTopics: mergeById(old.coreTopics, base.coreTopics),
          practiceQuestions: mergeById(old.practiceQuestions, base.practiceQuestions),
          scoreTargets: { ...base.scoreTargets, ...(old.scoreTargets || {}) },
          reflections: old.reflections || [],
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
      return base;
    }
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      gamification: { ...base.gamification, ...(parsed.gamification || {}) },
      thesis: { ...base.thesis, ...(parsed.thesis || {}) },
      majelis1Kisi: mergeById(parsed.majelis1Kisi, base.majelis1Kisi),
      coreTopics: mergeById(parsed.coreTopics, base.coreTopics),
      practiceQuestions: mergeById(parsed.practiceQuestions, base.practiceQuestions),
      scoreTargets: { ...base.scoreTargets, ...(parsed.scoreTargets || {}) },
      firedReminders: parsed.firedReminders || {},
    };
  } catch (e) {
    console.error('Failed loading state:', e);
    return createInitialState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed saving state:', e);
  }
  updateHeaderStats();
}

// ---- DATE HELPERS ----
function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDate(iso, deltaDays) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + deltaDays);
  return toISO(d);
}

function formatDateID(iso) {
  const d = parseISO(iso);
  return `${HARI_FULL[d.getDay()]}, ${d.getDate()} ${BULAN_FULL[d.getMonth()]} ${d.getFullYear()}`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Good morning';
  if (h < 15) return 'Good afternoon';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getCatMeta(cat) {
  return CATEGORY_META[cat] || { cls: 'cat-harian', dot: '#695985', group: 'Lainnya' };
}

// ---- AUDIO CHIME (WEB AUDIO API) ----
function playChime() {
  if (!state.profile.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.6);
    });
  } catch (e) {
    // Ignore autoplay blocks gracefully
  }
}

// ---- BROWSER & IN-APP NOTIFICATIONS ----
function updateNotifUI() {
  const btn = document.getElementById('notifQuickBtn');
  const lbl = document.getElementById('notifQuickLabel');
  const icon = document.getElementById('notifQuickIcon');
  const dot = document.getElementById('notifStatusDot');
  const sideText = document.getElementById('sidebarNotifText');

  if (!('Notification' in window)) {
    lbl.textContent = 'Notif In-App';
    icon.textContent = '🔔';
    dot.classList.add('warn');
    sideText.textContent = 'Notif in-app aktif · Lokal';
    return;
  }

  if (Notification.permission === 'granted') {
    btn.classList.add('enabled');
    lbl.textContent = 'Notif Aktif';
    icon.textContent = '🔔';
    dot.classList.remove('warn');
    sideText.textContent = 'Notifikasi desktop & suara aktif';
  } else if (Notification.permission === 'denied') {
    btn.classList.remove('enabled');
    lbl.textContent = 'Notif Diblokir';
    icon.textContent = '🔕';
    dot.classList.add('warn');
    sideText.textContent = 'Izin notif diblokir di browser';
  } else {
    btn.classList.remove('enabled');
    lbl.textContent = 'Aktifkan Notif';
    icon.textContent = '🔔';
    dot.classList.add('warn');
    sideText.textContent = 'Klik "Aktifkan Notif" di atas';
  }
}

async function handleNotifQuickClick() {
  if (!('Notification' in window)) {
    showToast('Browser ini mendukung pengingat in-app & suara lonceng.');
    playChime();
    return;
  }
  if (Notification.permission === 'granted') {
    sendTestNotification();
    return;
  }
  if (Notification.permission === 'denied') {
    showToast('Izin notifikasi diblokir. Aktifkan di ikon gembok/pengaturan browser pada bilah URL.');
    return;
  }
  try {
    const perm = await Notification.requestPermission();
    updateNotifUI();
    if (perm === 'granted') {
      showToast('Notifikasi pengingat berhasil diaktifkan!');
      sendTestNotification();
    } else {
      showToast('Pengingat in-app & suara tetap aktif selama tab ini terbuka.');
    }
  } catch (e) {
    showToast('Buka lewat Buka_Life_Planner.bat (localhost) agar notifikasi desktop aktif penuh.');
  }
}

function sendTestNotification() {
  playChime();
  const title = 'Summit 2027 — Notifikasi Siap!';
  const body = 'Pengingat jadwal Kompre, Skripsi, dan kegiatan harianmu aktif bekerja.';
  showToast('🔔 ' + body);
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch (e) {}
  }
}

function checkDueReminders() {
  const now = new Date();
  const todayISO = toISO(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const dueTasks = state.tasks.filter(t => {
    if (t.done || t.date !== todayISO) return false;
    const remind = Number(t.remind);
    if (isNaN(remind) || remind < 0 || !t.start) return false;
    const [hh, mm] = t.start.split(':').map(Number);
    const triggerMin = hh * 60 + mm - remind;
    const fireKey = `${t.id}_${t.date}_${remind}`;
    if (state.firedReminders[fireKey]) return false;
    // Fire within [triggerMin, triggerMin + 2] minutes window
    return nowMinutes >= triggerMin && nowMinutes <= triggerMin + 2;
  });

  if (dueTasks.length > 0) {
    const task = dueTasks[0];
    const fireKey = `${task.id}_${task.date}_${Number(task.remind)}`;
    state.firedReminders[fireKey] = Date.now();
    saveState();
    triggerReminderAlert(task);
  }
}

function triggerReminderAlert(task) {
  activeReminderTaskId = task.id;
  playChime();

  const leadTxt = Number(task.remind) === 0
    ? 'Dimulai sekarang'
    : `Dimulai dalam ${task.remind} menit`;
  const timeRange = task.end ? `${task.start} – ${task.end}` : task.start;

  // Desktop Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(`🔔 ${task.title}`, {
        body: `${leadTxt} (${timeRange}) • ${task.category}`,
        requireInteraction: true,
      });
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) {}
  }

  // In-app Reminder Modal
  document.getElementById('remTitle').textContent = task.title;
  document.getElementById('remTime').textContent = `${leadTxt} · ${timeRange} (${task.category})`;
  document.getElementById('remNotes').textContent = task.notes || 'Tetap fokus dan semangat melangkah satu tahap lebih dekat ke targetmu!';
  const linkWrap = document.getElementById('remLinkWrap');
  const linkEl = document.getElementById('remLink');
  if (task.link) {
    linkEl.href = task.link;
    linkEl.textContent = `↗ Buka ${task.linkLabel || 'Link Referensi / GDrive'}`;
    linkWrap.classList.remove('hidden');
  } else {
    linkWrap.classList.add('hidden');
  }
  document.getElementById('reminderModal').classList.remove('hidden');
}

function dismissReminder() {
  document.getElementById('reminderModal').classList.add('hidden');
  activeReminderTaskId = null;
}

function snoozeReminder() {
  const tid = activeReminderTaskId;
  document.getElementById('reminderModal').classList.add('hidden');
  if (!tid) return;
  showToast('Pengingat ditunda 5 menit.');
  setTimeout(() => {
    const task = state.tasks.find(t => t.id === tid);
    if (task && !task.done) triggerReminderAlert(task);
  }, 5 * 60 * 1000);
}

function startReminderInStudyRoom() {
  const tid = activeReminderTaskId;
  dismissReminder();
  if (tid) timerFocusedTaskId = tid;
  switchView('study');
  startTimer();
}

// ---- GAMIFICATION ----
function addXP(amount) {
  state.gamification.xp = Math.max(0, (state.gamification.xp || 0) + amount);
}

function updateStreakOnComplete() {
  const today = getTodayISO();
  const last = state.gamification.lastDoneDate;
  if (last === today) return;
  if (last === shiftDate(today, -1)) {
    state.gamification.streak = (state.gamification.streak || 0) + 1;
  } else {
    state.gamification.streak = 1;
  }
  state.gamification.lastDoneDate = today;
}

function updateHeaderStats() {
  const xp = state.gamification.xp || 0;
  const level = Math.floor(xp / 200) + 1;
  const streak = state.gamification.streak || 0;
  document.getElementById('statStreak').textContent = `${streak} day streak`;
  document.getElementById('statXP').textContent = `${xp} XP`;
  document.getElementById('statLevel').textContent = `Level ${level}`;
  document.getElementById('sidebarName').textContent = state.profile.name || 'Explorer';
  document.getElementById('sidebarMotto').textContent = state.profile.motto || 'One step at a time.';
  document.getElementById('sidebarAvatar').textContent = (state.profile.name || 'E').charAt(0).toUpperCase();

  const remKompre = state.tasks.filter(t => t.isKompre && !t.done).length;
  document.getElementById('navKompreBadge').textContent = remKompre;
}

// ---- NAVIGATION ----
const VIEW_META = {
  today: { kicker: 'YOUR BASE CAMP', title: 'Today' },
  weekly: { kicker: 'WEEKLY RHYTHM', title: 'Weekly plan' },
  kompre: { kicker: '30 HARI MENUJU LULUS', title: 'Kompre 1 Bulan' },
  thesis: { kicker: 'RESEARCH MILESTONES', title: 'Thesis tracker' },
  calendar: { kicker: 'MONTHLY OVERVIEW', title: 'Calendar' },
  study: { kicker: 'DEEP FOCUS', title: 'Study room' },
  goals: { kicker: 'NORTH STAR 2027', title: 'Goals' },
  settings: { kicker: 'PREFERENCES & DATA', title: 'Settings & backup' },
};

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  const meta = VIEW_META[view] || VIEW_META.today;
  document.getElementById('pageKicker').textContent = meta.kicker;
  document.getElementById('pageTitle').textContent = meta.title;
  toggleSidebar(false);
  renderCurrentView();
}

function toggleSidebar(open) {
  document.getElementById('sidebar').classList.toggle('open', open);
  document.getElementById('sidebarOverlay').classList.toggle('open', open);
}

function renderCurrentView() {
  const container = document.getElementById('viewContainer');
  if (currentView === 'today') renderTodayView(container);
  else if (currentView === 'weekly') renderWeeklyView(container);
  else if (currentView === 'kompre') renderKompreView(container);
  else if (currentView === 'thesis') renderThesisView(container);
  else if (currentView === 'calendar') renderCalendarView(container);
  else if (currentView === 'study') renderStudyView(container);
  else if (currentView === 'goals') renderGoalsView(container);
  else if (currentView === 'settings') renderSettingsView(container);
}

// ---- TASK CRUD ----
function getTasksByDate(iso) {
  return state.tasks
    .filter(t => t.date === iso)
    .sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'));
}

function toggleTaskDone(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  if (task.done) {
    addXP(25);
    updateStreakOnComplete();
    showToast(`✓ Selesai! +25 XP — "${task.title.slice(0, 42)}"`);
  } else {
    addXP(-25);
  }
  saveState();
  renderCurrentView();
}

function openTaskModal(taskId = null, presetDate = null, presetCategory = null) {
  const modal = document.getElementById('taskModal');
  const form = document.getElementById('taskForm');
  form.reset();
  document.getElementById('taskId').value = '';
  document.getElementById('deleteTaskBtn').classList.add('hidden');
  document.getElementById('taskRepeat').disabled = false;

  if (taskId) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    document.getElementById('taskModalTitle').textContent = 'Edit Jadwal Kegiatan';
    document.getElementById('taskId').value = t.id;
    document.getElementById('taskTitle').value = t.title;
    document.getElementById('taskDate').value = t.date;
    document.getElementById('taskCategory').value = t.category;
    document.getElementById('taskStart').value = t.start || '08:00';
    document.getElementById('taskEnd').value = t.end || '';
    document.getElementById('taskRemind').value = String(t.remind ?? 10);
    document.getElementById('taskLink').value = t.link || '';
    document.getElementById('taskNotes').value = t.notes || '';
    document.getElementById('taskRepeat').disabled = true;
    document.getElementById('deleteTaskBtn').classList.remove('hidden');
  } else {
    document.getElementById('taskModalTitle').textContent = 'Tambah Kegiatan Baru';
    document.getElementById('taskDate').value = presetDate || selectedDate;
    document.getElementById('taskRemind').value = String(state.profile.defaultRemind ?? 10);
    if (presetCategory) document.getElementById('taskCategory').value = presetCategory;
  }
  modal.classList.remove('hidden');
}

function closeTaskModal() {
  document.getElementById('taskModal').classList.add('hidden');
}

function saveTaskForm(e) {
  e.preventDefault();
  const id = document.getElementById('taskId').value;
  const title = document.getElementById('taskTitle').value.trim();
  const date = document.getElementById('taskDate').value;
  const category = document.getElementById('taskCategory').value;
  const start = document.getElementById('taskStart').value;
  const end = document.getElementById('taskEnd').value;
  const remind = Number(document.getElementById('taskRemind').value);
  const repeat = document.getElementById('taskRepeat').value;
  const link = document.getElementById('taskLink').value.trim();
  const notes = document.getElementById('taskNotes').value.trim();

  if (!title || !date) return;

  if (id) {
    const t = state.tasks.find(x => x.id === id);
    if (t) {
      t.title = title;
      t.date = date;
      t.category = category;
      t.start = start;
      t.end = end;
      t.remind = remind;
      t.link = link;
      t.notes = notes;
      // Allow reminder to fire again if time/date changed
      Object.keys(state.firedReminders).forEach(k => {
        if (k.startsWith(`${id}_`)) delete state.firedReminders[k];
      });
    }
    showToast('Jadwal berhasil diperbarui.');
  } else {
    const datesToAdd = [date];
    if (repeat === 'daily7') {
      for (let i = 1; i < 7; i++) datesToAdd.push(shiftDate(date, i));
    } else if (repeat === 'weekdays') {
      for (let i = 1; i < 14; i++) {
        const cand = shiftDate(date, i);
        const dow = parseISO(cand).getDay();
        if (dow >= 1 && dow <= 5) datesToAdd.push(cand);
      }
    } else if (repeat === 'weekly4') {
      for (let i = 1; i < 4; i++) datesToAdd.push(shiftDate(date, i * 7));
    }

    datesToAdd.forEach((d, idx) => {
      state.tasks.push({
        id: `task-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        date: d,
        start,
        end,
        category,
        title,
        notes,
        link,
        linkLabel: link ? 'Buka Link Referensi' : '',
        remind,
        done: false,
        isKompre: ['Analisis Real', 'Kalkulus', 'Statistika', 'Aljabar', 'Algoritma & Daspro', 'Majelis 1', 'Simulasi'].includes(category),
      });
    });
    showToast(datesToAdd.length > 1 ? `${datesToAdd.length} jadwal berulang berhasil ditambahkan!` : 'Jadwal baru berhasil ditambahkan!');
  }

  saveState();
  closeTaskModal();
  renderCurrentView();
}

function deleteCurrentTask() {
  const id = document.getElementById('taskId').value;
  if (!id) return;
  if (!confirm('Hapus kegiatan ini dari jadwal?')) return;
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
  closeTaskModal();
  renderCurrentView();
  showToast('Kegiatan dihapus.');
}

// ---- VIEW 1: TODAY ----
function renderTodayView(container) {
  const allDayTasks = getTasksByDate(selectedDate);
  const doneCount = allDayTasks.filter(t => t.done).length;
  const totalCount = allDayTasks.length;
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  const filtered = allDayTasks.filter(t => {
    if (todayFilter === 'all') return true;
    if (todayFilter === 'kompre') return t.isKompre;
    if (todayFilter === 'skripsi') return t.category === 'Skripsi';
    if (todayFilter === 'harian') return !t.isKompre && t.category !== 'Skripsi';
    return true;
  });

  // Next upcoming reminder today
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayList = getTasksByDate(getTodayISO());
  const nextTask = todayList.find(t => {
    if (t.done || !t.start) return false;
    const [h, m] = t.start.split(':').map(Number);
    return h * 60 + m >= nowMin;
  });

  const kompreDone = state.tasks.filter(t => t.isKompre && t.done).length;
  const kompreTotal = state.tasks.filter(t => t.isKompre).length;
  const thesisAvg = Math.round(state.thesis.chapters.reduce((a, c) => a + c.progress, 0) / state.thesis.chapters.length);

  container.innerHTML = `
    <section class="hero-banner">
      <div class="hero-top-controls">
        <div class="date-stepper">
          <button onclick="changeSelectedDate(-1)" title="Hari sebelumnya">‹</button>
          <span>${formatDateID(selectedDate)}</span>
          <button onclick="changeSelectedDate(1)" title="Hari berikutnya">›</button>
        </div>
        <button class="glass-btn" onclick="goToday()">Today</button>
        <label class="glass-btn" style="cursor:pointer;">
          Go to date
          <input type="date" value="${selectedDate}" onchange="setSelectedDate(this.value)" style="position:absolute;opacity:0;width:1px;height:1px;" />
        </label>
        <button class="glass-btn" onclick="setSelectedDate('2027-01-02')" title="Lompat ke Hari 1 Kompre">Mulai Kompre (2 Jan)</button>
      </div>

      <div class="hero-greeting-wrap">
        <h2 class="hero-greeting">${getGreeting()},<br/>${escapeHTML(state.profile.name)}.</h2>
        <div class="hero-word">
          My word for 2027 is
          <button onclick="openReflectModal()" title="Klik untuk mengubah kata tahun ini">${escapeHTML(state.profile.wordOfYear)} ✎</button>
        </div>
      </div>

      <div class="hero-bottom-row">
        <div class="ascent-card">
          <div class="ascent-header">
            <span>Daily ascent</span>
            <span>${doneCount} of ${totalCount} · ${pct}%</span>
          </div>
          <div class="ascent-bar">
            <div class="ascent-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="basecamp-badge">
          ⛺ Base camp · ${pct === 100 && totalCount > 0 ? 'Summit Reached!' : `${pct}% hari ini`}
        </div>
      </div>
    </section>

    <section class="card reflect-banner">
      <div>
        <h3>January 2027 reset</h3>
        <p>Buat ruang sejenak untuk refleksi harian, cek target Kompre 1 Bulan, dan jaga ritme menulis skripsi.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-secondary btn-sm" onclick="exportToICS()">📅 Export .ICS (HP/GCal)</button>
        <button class="btn-secondary btn-sm" onclick="openReflectModal()">Reflect</button>
      </div>
    </section>

    <div class="grid-2">
      <!-- LEFT: DAILY TIMELINE -->
      <section class="card">
        <div class="section-header">
          <div>
            <h2>Jadwal Hari Ini</h2>
            <div style="font-size:0.78rem;color:var(--text-muted);">${formatDateID(selectedDate)}</div>
          </div>
          <div class="filter-pills">
            <button class="filter-pill ${todayFilter === 'all' ? 'active' : ''}" onclick="setTodayFilter('all')">Semua (${totalCount})</button>
            <button class="filter-pill ${todayFilter === 'kompre' ? 'active' : ''}" onclick="setTodayFilter('kompre')">Kompre</button>
            <button class="filter-pill ${todayFilter === 'skripsi' ? 'active' : ''}" onclick="setTodayFilter('skripsi')">Skripsi</button>
            <button class="filter-pill ${todayFilter === 'harian' ? 'active' : ''}" onclick="setTodayFilter('harian')">Harian</button>
          </div>
        </div>

        <div class="task-list">
          ${filtered.length === 0 ? `
            <div class="empty-state">
              <p style="margin-bottom:12px;">Belum ada jadwal di kategori ini untuk tanggal ${formatDateID(selectedDate)}.</p>
              <button class="btn-primary btn-sm" onclick="openTaskModal(null, '${selectedDate}')">+ Tambah Kegiatan Hari Ini</button>
            </div>
          ` : filtered.map(renderTaskCard).join('')}
        </div>
      </section>

      <!-- RIGHT: REMINDER & PROGRESS SUMMARY -->
      <aside class="side-stack">
        <div class="card next-alarm-box">
          <div class="section-header" style="margin-bottom:8px;">
            <h2>🔔 Pengingat Berikutnya</h2>
            <button class="btn-ghost btn-sm" onclick="sendTestNotification()">Tes Notif</button>
          </div>
          ${nextTask ? `
            <div style="font-weight:700;font-size:0.95rem;margin-bottom:4px;">${escapeHTML(nextTask.title)}</div>
            <div style="font-size:0.82rem;color:var(--plum-dark);font-weight:600;">
              Jam ${nextTask.start}${nextTask.end ? ' – ' + nextTask.end : ''} · Pengingat ${Number(nextTask.remind) < 0 ? 'Nonaktif' : (Number(nextTask.remind) === 0 ? 'tepat waktu' : nextTask.remind + ' mnt sebelumnya')}
            </div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn-primary btn-sm" onclick="focusTaskInStudy('${nextTask.id}')">▶ Mulai Fokus</button>
              <button class="btn-ghost btn-sm" onclick="openTaskModal('${nextTask.id}')">Atur Jam/Notif</button>
            </div>
          ` : `
            <p style="font-size:0.83rem;color:var(--text-muted);">Semua jadwal hari ini sudah lewat atau selesai! Kamu bisa tambah jadwal baru atau lompat ke tanggal <strong>2 Januari</strong> untuk mulai Kompre Hari 1.</p>
          `}
        </div>

        <div class="card">
          <h2 style="font-family:var(--font-serif);font-size:1.15rem;">Ringkasan Pendakian</h2>
          <div class="mini-stat-grid">
            <div class="mini-stat">
              <div class="mini-stat-val">${kompreDone}/${kompreTotal}</div>
              <div class="mini-stat-lbl">Sesi Kompre Selesai</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-val">${thesisAvg}%</div>
              <div class="mini-stat-lbl">Progres Skripsi</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-val">${state.anNaba.filter(a => a.lisan).length}/5</div>
              <div class="mini-stat-lbl">Tahap QS. An-Naba</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-val">${state.majelis1Kisi.filter(m => m.status === 'Siap').length}/${state.majelis1Kisi.length}</div>
              <div class="mini-stat-lbl">Kisi-Kisi Majelis 1</div>
            </div>
          </div>
          <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-secondary btn-sm" onclick="openTaskModal(null, '${selectedDate}', 'Skripsi')">+ Jadwal Skripsi</button>
            <button class="btn-ghost btn-sm" onclick="switchView('kompre')">Lihat Semua 60 Sesi →</button>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderTaskCard(t) {
  const cm = getCatMeta(t.category);
  const timeStr = t.start ? (t.end ? `${t.start} – ${t.end}` : t.start) : 'Fleksibel';
  const remText = Number(t.remind) < 0 ? '🔕 Off' : (Number(t.remind) === 0 ? '🔔 Tepat waktu' : `🔔 -${t.remind}m`);

  return `
    <div class="task-item ${t.done ? 'done' : ''}">
      <button class="task-check" onclick="toggleTaskDone('${t.id}')" title="Tandai selesai">${t.done ? '✓' : ''}</button>
      <div class="task-body">
        <div class="task-meta-top">
          <span class="time-chip">🕒 ${escapeHTML(timeStr)}</span>
          <span class="cat-chip ${cm.cls}">${escapeHTML(t.category)}</span>
          <span class="remind-chip">${remText}</span>
        </div>
        <div class="task-title-text">${escapeHTML(t.title)}</div>
        ${t.notes ? `<div class="task-notes-text">${escapeHTML(t.notes)}</div>` : ''}
        <div class="task-links-row">
          ${t.link ? `<a class="drive-chip" href="${escapeHTML(t.link)}" target="_blank" rel="noopener">↗ ${escapeHTML(t.linkLabel || 'Buka Google Drive / Link')}</a>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" onclick="focusTaskInStudy('${t.id}')" title="Kerjakan di Study Room">◷</button>
        <button class="icon-btn" onclick="openTaskModal('${t.id}')" title="Edit jadwal">✎</button>
      </div>
    </div>
  `;
}

function changeSelectedDate(delta) {
  selectedDate = shiftDate(selectedDate, delta);
  renderCurrentView();
}

function setSelectedDate(iso) {
  if (!iso) return;
  selectedDate = iso;
  renderCurrentView();
}

function goToday() {
  selectedDate = getTodayISO();
  renderCurrentView();
}

function setTodayFilter(f) {
  todayFilter = f;
  renderCurrentView();
}

function focusTaskInStudy(taskId) {
  timerFocusedTaskId = taskId;
  switchView('study');
}

// ---- VIEW 2: WEEKLY PLAN ----
function renderWeeklyView(container) {
  const base = parseISO(selectedDate);
  const dow = base.getDay(); // 0=Sun..6=Sat
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const mondayISO = shiftDate(selectedDate, mondayOffset);
  const weekDates = Array.from({ length: 7 }, (_, i) => shiftDate(mondayISO, i));
  const todayISO = getTodayISO();

  container.innerHTML = `
    <div class="card" style="margin-bottom:16px;">
      <div class="section-header" style="margin-bottom:0;">
        <div>
          <h2>Rencana Mingguan</h2>
          <div style="font-size:0.82rem;color:var(--text-muted);">${formatDateID(weekDates[0])} — ${formatDateID(weekDates[6])}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-ghost btn-sm" onclick="changeSelectedDate(-7)">‹ Minggu Lalu</button>
          <button class="btn-ghost btn-sm" onclick="goToday()">Minggu Ini</button>
          <button class="btn-ghost btn-sm" onclick="changeSelectedDate(7)">Minggu Depan ›</button>
          <button class="btn-secondary btn-sm" onclick="setSelectedDate('2027-01-02')">Minggu 1 Kompre</button>
        </div>
      </div>
    </div>

    <div class="week-grid">
      ${weekDates.map(iso => {
        const d = parseISO(iso);
        const list = getTasksByDate(iso);
        return `
          <div class="week-col ${iso === todayISO ? 'is-today' : ''}">
            <div class="week-col-hdr">
              <div>
                <div class="week-day-name">${HARI_FULL[d.getDay()]}</div>
                <div class="week-day-num">${d.getDate()} ${BULAN_FULL[d.getMonth()].slice(0, 3)}</div>
              </div>
              <button class="icon-btn" onclick="openTaskModal(null, '${iso}')" title="Tambah kegiatan">+</button>
            </div>
            ${list.length === 0 ? `<div style="font-size:0.75rem;color:var(--text-light);padding:10px 2px;">Kosong</div>` : list.map(t => {
              const cm = getCatMeta(t.category);
              return `
                <div class="week-mini-card ${t.done ? 'done' : ''}" onclick="openTaskModal('${t.id}')">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:3px;">
                    <span style="font-weight:700;color:var(--text-muted);">${t.start || ''}</span>
                    <span class="cat-chip ${cm.cls}" style="font-size:0.64rem;padding:1px 6px;">${escapeHTML(t.category)}</span>
                  </div>
                  <div style="font-weight:600;line-height:1.3;">${escapeHTML(t.title)}</div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ---- VIEW 3: KOMPRE 1 BULAN HUB ----
function renderKompreView(container) {
  const kompreTasks = state.tasks.filter(t => t.isKompre).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const doneCount = kompreTasks.filter(t => t.done).length;
  const pct = kompreTasks.length ? Math.round((doneCount / kompreTasks.length) * 100) : 0;

  let bodyHTML = '';
  if (kompreSubtab === 'jadwal') {
    const filtered = kompreTasks.filter(t => {
      if (kompreFilterMatkul !== 'all' && t.category !== kompreFilterMatkul) return false;
      if (kompreFilterWeek !== 'all' && String(t.week || '') !== kompreFilterWeek) return false;
      return true;
    });
    bodyHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center;">
        <select onchange="kompreFilterMatkul=this.value;renderCurrentView()" style="border:1px solid var(--border-strong);border-radius:10px;padding:7px 12px;font-size:0.83rem;background:#FFF;">
          <option value="all">Semua Mata Kuliah (${kompreTasks.length})</option>
          ${['Analisis Real', 'Kalkulus', 'Statistika', 'Aljabar', 'Algoritma & Daspro', 'Majelis 1', 'Simulasi'].map(m =>
            `<option value="${m}" ${kompreFilterMatkul === m ? 'selected' : ''}>${m}</option>`
          ).join('')}
        </select>
        <select onchange="kompreFilterWeek=this.value;renderCurrentView()" style="border:1px solid var(--border-strong);border-radius:10px;padding:7px 12px;font-size:0.83rem;background:#FFF;">
          <option value="all">Semua Minggu</option>
          ${[1, 2, 3, 4].map(w => `<option value="${w}" ${kompreFilterWeek === String(w) ? 'selected' : ''}>Minggu ${w}</option>`).join('')}
        </select>
        <span style="font-size:0.8rem;color:var(--text-muted);">Menampilkan ${filtered.length} sesi</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cek</th>
              <th>Tanggal &amp; Jam</th>
              <th>Matkul</th>
              <th>Materi &amp; File Acuan</th>
              <th>Link Google Drive</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(t => {
              const cm = getCatMeta(t.category);
              return `
                <tr style="${t.done ? 'opacity:0.65;background:#FAF8F6;' : ''}">
                  <td><button class="task-check" style="${t.done ? 'background:#4E9A68;border-color:#4E9A68;color:#fff;' : ''}" onclick="toggleTaskDone('${t.id}')">${t.done ? '✓' : ''}</button></td>
                  <td style="white-space:nowrap;">
                    <strong>${formatDateID(t.date)}</strong><br/>
                    <span style="font-size:0.75rem;color:var(--text-muted);">🕒 ${t.start} – ${t.end || ''}</span>
                  </td>
                  <td><span class="cat-chip ${cm.cls}">${escapeHTML(t.category)}</span></td>
                  <td>
                    <div style="font-weight:600;">${escapeHTML(t.title)}</div>
                    <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">${escapeHTML(t.notes || '')}</div>
                  </td>
                  <td>${t.link ? `<a class="drive-chip" href="${escapeHTML(t.link)}" target="_blank" rel="noopener">↗ ${escapeHTML(t.linkLabel || 'Buka Drive')}</a>` : '—'}</td>
                  <td><button class="icon-btn" onclick="openTaskModal('${t.id}')" title="Edit jam / catatan">✎</button></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (kompreSubtab === 'majelis1') {
    bodyHTML = `
      <h3 style="font-family:var(--font-serif);margin-bottom:10px;">Tracker Hafalan &amp; Tulis QS. An-Naba (Ayat 1–40)</h3>
      <div class="data-table-wrap" style="margin-bottom:24px;">
        <table class="data-table">
          <thead><tr><th>Rentang Ayat</th><th>Target</th><th>Hafal Lisan</th><th>Lancar Tulis</th><th>Ringkasan Tema</th></tr></thead>
          <tbody>
            ${state.anNaba.map((a, idx) => `
              <tr>
                <td><strong>${escapeHTML(a.range)}</strong></td>
                <td>${escapeHTML(a.target)}</td>
                <td><input type="checkbox" ${a.lisan ? 'checked' : ''} onchange="toggleAnNaba(${idx}, 'lisan')" style="width:18px;height:18px;cursor:pointer;" /></td>
                <td><input type="checkbox" ${a.tulis ? 'checked' : ''} onchange="toggleAnNaba(${idx}, 'tulis')" style="width:18px;height:18px;cursor:pointer;" /></td>
                <td style="color:var(--text-muted);">${escapeHTML(a.note)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <h3 style="font-family:var(--font-serif);margin-bottom:10px;">Materi Ringkas &amp; Script Jawaban Lisan Majelis 1 (9 Topik Inti)</h3>
      <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;">Klik tiap kartu untuk membaca rangkuman lengkap (Iman-Islam-Ihsan, WMI, Akhlak Kerja, Dakwah, 7 Ilmuwan Muslim, 5 Ayat Saintek, Kauliyah-Kauniyah, Sejarah Peradaban Islam, &amp; Script Percaya Tuhan).</p>
      <div class="task-list" style="margin-bottom:26px;">
        ${((window.KOMPRE_SEED && window.KOMPRE_SEED.majelis1Notes) || []).map(note => `
          <details class="question-box solution-details">
            <summary style="font-size:0.93rem;color:var(--text-main);">
              <strong>${escapeHTML(note.title)}</strong>
              <div style="font-size:0.78rem;font-weight:400;color:var(--text-muted);margin-top:2px;">${escapeHTML(note.summary)}</div>
            </summary>
            <pre class="solution-pre" style="margin-top:10px;">${escapeHTML(note.content)}</pre>
          </details>
        `).join('')}
      </div>

      <h3 style="font-family:var(--font-serif);margin-bottom:10px;">Kisi-Kisi Terpadu Majelis 1 (${state.majelis1Kisi.length} Topik — Dosen + Drive)</h3>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Topik</th><th>Penguji</th><th>Fokus Penguasaan</th><th>Drive</th><th>Status</th></tr></thead>
          <tbody>
            ${state.majelis1Kisi.map((m, idx) => `
              <tr>
                <td><strong>${escapeHTML(m.topik)}</strong><div style="font-size:0.72rem;color:var(--text-light);">${escapeHTML(m.kategori)}</div></td>
                <td style="white-space:nowrap;">${escapeHTML(m.dosen)}</td>
                <td style="color:var(--text-muted);">${escapeHTML(m.fokus)}</td>
                <td><a class="drive-chip" href="${escapeHTML(m.url)}" target="_blank" rel="noopener">↗ ${escapeHTML(m.files)}</a></td>
                <td>
                  <select onchange="updateM1Status(${idx}, this.value)" style="border:1px solid var(--border-strong);border-radius:8px;padding:4px 8px;font-size:0.78rem;">
                    ${['Belum', 'Dipahami', 'Siap'].map(st => `<option value="${st}" ${m.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (kompreSubtab === 'latihan') {
    const pqDone = state.practiceQuestions.filter(q => q.done).length;
    const ctSiap = state.coreTopics.filter(c => c.status === 'Siap').length;
    bodyHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div>
          <h3 style="font-family:var(--font-serif);font-size:1.15rem;">Daftar 15 Materi Wajib Muncul di Kompre (${ctSiap}/${state.coreTopics.length} Siap)</h3>
          <p style="font-size:0.8rem;color:var(--text-muted);">Materi inti Kalkulus, Analisis, Aljabar, Statistika, dan Algoritma &amp; DDP beserta link folder GDrive.</p>
        </div>
        <a class="drive-chip" href="https://drive.google.com/drive/folders/1lX5MvTPX-liHbHVRP1kkRfFwgxh1S3kA" target="_blank" rel="noopener">↗ Buka Folder Utama kompre dinda</a>
      </div>
      <div class="data-table-wrap" style="margin-bottom:26px;">
        <table class="data-table">
          <thead><tr><th>Matkul</th><th>Materi Inti</th><th>Folder Materi</th><th>Status</th></tr></thead>
          <tbody>
            ${state.coreTopics.map((ct, idx) => `
              <tr>
                <td><span class="cat-chip ${getCatMeta(ct.matkul).cls}">${escapeHTML(ct.matkul)}</span></td>
                <td><strong>${escapeHTML(ct.topic)}</strong></td>
                <td><a class="drive-chip" href="${escapeHTML(ct.link)}" target="_blank" rel="noopener">↗ Buka Drive</a></td>
                <td>
                  <select onchange="updateCoreTopicStatus(${idx}, this.value)" style="border:1px solid var(--border-strong);border-radius:8px;padding:4px 8px;font-size:0.78rem;">
                    ${['Belum', 'Dipahami', 'Siap'].map(st => `<option value="${st}" ${ct.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
        <div>
          <h3 style="font-family:var(--font-serif);font-size:1.15rem;">Bank Soal Latihan Kompre (${pqDone}/${state.practiceQuestions.length} Dikerjakan)</h3>
          <p style="font-size:0.8rem;color:var(--text-muted);">Soal asli kompre dari PDF &amp; foto (Analisis, Kalkulus, Statistika, Aljabar, Algoritma) lengkap dengan pembahasan langkah demi langkah.</p>
        </div>
        <select onchange="practiceFilterMatkul=this.value;renderCurrentView()" style="border:1px solid var(--border-strong);border-radius:10px;padding:7px 12px;font-size:0.82rem;background:#FFF;">
          <option value="all">Semua Matkul (${state.practiceQuestions.length})</option>
          ${['Analisis Real', 'Kalkulus', 'Statistika', 'Aljabar', 'Algoritma & Daspro', 'Majelis 1'].map(m =>
            `<option value="${m}" ${practiceFilterMatkul === m ? 'selected' : ''}>${m}</option>`
          ).join('')}
        </select>
      </div>

      <div class="task-list" style="margin-bottom:22px;">
        ${state.practiceQuestions.map((q, idx) => ({ q, idx })).filter(({ q }) => practiceFilterMatkul === 'all' || q.matkul === practiceFilterMatkul).map(({ q, idx }) => `
          <div class="question-box ${q.done ? 'done' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <button class="task-check" style="${q.done ? 'background:#4E9A68;border-color:#4E9A68;color:#fff;' : ''}" onclick="togglePracticeDone(${idx})" title="Tandai sudah dikerjakan">${q.done ? '✓' : ''}</button>
                <span class="cat-chip ${getCatMeta(q.matkul).cls}">${escapeHTML(q.matkul)}</span>
                <span style="font-size:0.74rem;color:var(--text-muted);">${escapeHTML(q.source)}</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${q.link ? `<a class="drive-chip" href="${escapeHTML(q.link)}" target="_blank" rel="noopener">↗ GDrive</a>` : ''}
                <button class="btn-secondary btn-sm" onclick="schedulePracticeQuestion(${idx})">+ Jadwalkan Latihan</button>
              </div>
            </div>
            <div style="font-weight:700;font-size:0.95rem;margin-bottom:6px;">${escapeHTML(q.title)}</div>
            <pre class="question-pre">${escapeHTML(q.question)}</pre>
            <details class="solution-details">
              <summary>👁 Lihat Pembahasan &amp; Kunci Jawaban</summary>
              <pre class="solution-pre">${escapeHTML(q.solution)}</pre>
            </details>
          </div>
        `).join('')}
      </div>

      <div style="border-top:1px solid var(--border);padding-top:16px;">
        <h4 style="font-family:var(--font-serif);margin-bottom:10px;">+ Tambah Soal Latihan Sendiri</h4>
        <div class="form-grid">
          <div class="form-group">
            <label>Mata Kuliah</label>
            <select id="pqNewMatkul">
              ${['Analisis Real', 'Kalkulus', 'Statistika', 'Aljabar', 'Algoritma & Daspro', 'Majelis 1'].map(m => `<option value="${m}">${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Judul Singkat Soal</label>
            <input type="text" id="pqNewTitle" placeholder="Contoh: Soal Integral Substitusi Kating" />
          </div>
          <div class="form-group full">
            <label>Teks Soal</label>
            <textarea id="pqNewQuestion" rows="2" placeholder="Tulis soal latihan di sini..."></textarea>
          </div>
          <div class="form-group full">
            <label>Pembahasan / Kunci Jawaban (Opsional)</label>
            <textarea id="pqNewSolution" rows="2" placeholder="Tulis langkah penyelesaian atau catatan..."></textarea>
          </div>
        </div>
        <button class="btn-primary btn-sm" style="margin-top:8px;" onclick="addCustomPracticeQuestion()">Simpan ke Bank Soal</button>
      </div>
    `;
  } else {
    const catalog = (window.KOMPRE_SEED && window.KOMPRE_SEED.gdriveCatalog) || [];
    bodyHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Asal Link</th><th>Nama Folder</th><th>Status</th><th>Cakupan</th><th>Isi File Kunci</th></tr></thead>
          <tbody>
            ${catalog.map(c => `
              <tr>
                <td style="white-space:nowrap;">${escapeHTML(c.asal)}</td>
                <td>${c.status === 'Aktif' ? `<a href="${escapeHTML(c.url)}" target="_blank" rel="noopener" style="font-weight:700;">↗ ${escapeHTML(c.nama)}</a>` : `<span style="color:#991B1B;font-weight:600;">${escapeHTML(c.nama)}</span>`}</td>
                <td><span class="cat-chip" style="${c.status === 'Aktif' ? 'background:#DCFCE7;color:#166534;' : 'background:#FEE2E2;color:#991B1B;'}">${escapeHTML(c.status)}</span></td>
                <td>${escapeHTML(c.cakupan)}</td>
                <td style="color:var(--text-muted);">${escapeHTML(c.isi)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  const stg = state.scoreTargets || {};
  const scoreKeys = ['Kalkulus', 'Statistika', 'Aljabar', 'Algoritma & Daspro', 'Analisis Real'];
  const totalTargetScore = scoreKeys.reduce((acc, k) => acc + Number(stg[k] || 0), 0);
  const avgTargetScore = (totalTargetScore / 5).toFixed(1);
  const scoreBadge = totalTargetScore >= 300
    ? { bg: '#DCFCE7', fg: '#166534', text: `✓ Target Aman Tercapai (${totalTargetScore} / 500 · Rata-rata ${avgTargetScore})` }
    : totalTargetScore >= 275
      ? { bg: '#FEF3D1', fg: '#856404', text: `⚠ Lulus KKM >55 (${totalTargetScore} / 500), kejar target aman 300` }
      : { bg: '#FEE2E2', fg: '#991B1B', text: `✕ Belum Memenuhi KKM Min. 275 (${totalTargetScore} / 500)` };

  container.innerHTML = `
    <div class="card" style="margin-bottom:18px;">
      <div class="section-header" style="margin-bottom:8px;">
        <div>
          <h2>Progres Kompre 4 Minggu (2 – 29 Januari 2027)</h2>
          <div style="font-size:0.82rem;color:var(--text-muted);">${doneCount} dari ${kompreTasks.length} sesi Majelis 2 selesai (${pct}%) · S1 09:00–12:00 · S2 15:30–18:00 · S3 Skripsi 19:30–21:00 · S4 Juz 30 21:30–23:30</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn-primary btn-sm" href="https://tr.ee/zKvGD1XmRD" target="_blank" rel="noopener">🔗 Linktree Kompre</a>
          <button class="btn-secondary btn-sm" onclick="exportToICS()">📅 Export ke Google Calendar (.ICS)</button>
        </div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>

    <details class="card" style="margin-bottom:18px;" ${strategyOpen ? 'open' : ''} ontoggle="strategyOpen=this.open">
      <summary style="cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <strong style="font-family:var(--font-serif);font-size:1.08rem;">🎯 Strategi Kelulusan Majelis 2 &amp; Kalkulator Target Skor</strong>
          <div style="font-size:0.78rem;color:var(--text-muted);">KKM &gt; 55 · Minimal 275 · Target Aman 300 (klik untuk buka kalkulator &amp; template jawaban aman)</div>
        </div>
        <span class="cat-chip" style="background:${scoreBadge.bg};color:${scoreBadge.fg};">${scoreBadge.text}</span>
      </summary>

      <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">
        <div class="grid-2" style="gap:16px;">
          <div>
            <h4 style="font-size:0.9rem;margin-bottom:10px;">Simulasi Pembagian Target Nilai 5 Matkul</h4>
            ${scoreKeys.map(k => `
              <div style="margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:3px;">
                  <span><strong>${k}</strong></span>
                  <span style="font-weight:700;color:var(--plum);">${stg[k] || 0}</span>
                </div>
                <input type="range" min="0" max="100" step="5" value="${stg[k] || 0}"
                  oninput="updateScoreTarget('${k}', this.value)"
                  style="width:100%;accent-color:var(--plum);cursor:pointer;" />
              </div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;font-size:0.82rem;">
            <div style="padding:11px 13px;border-radius:12px;background:var(--bg-canvas);border:1px solid var(--border);">
              <strong>1. Fokus 3 Matkul Andalan (Kejar 70–85):</strong><br/>
              <span style="color:var(--text-muted);">Ulang dasar teori &amp; latihan soal terus-menerus pada 3 matkul terkuat Anda agar mendongkrak total skor melewati target aman 300.</span>
            </div>
            <div style="padding:11px 13px;border-radius:12px;background:#F2FAF4;border:1px solid #D1E7D6;">
              <strong>2. Strategi Cepat Algoritma &amp; DDP (Struktur + Pola Umum):</strong><br/>
              <span style="color:#254B30;">Hafalkan struktur baku: <code>ALGORITMA Nama → KAMUS/DEKLARASI (variabel: integer/real) → DESKRIPSI (input → if/for/while → output)</code> + pola umum (faktorial, luas segitiga/lingkaran, prima, min/max).</span>
            </div>
            <div style="padding:11px 13px;border-radius:12px;background:#FFF7F2;border:1px solid #F2D8C9;">
              <strong>3. Strategi Anti-Kosong Analisis Real (Hafal Definisi &amp; Kerangka):</strong><br/>
              <span style="color:#6D3418;">• <strong>Kontinu di c:</strong> tulis 3 syarat: (1) f(c) ada, (2) lim x→c f(x) ada, (3) lim = f(c).<br/>
              • <strong>Kerangka ε-δ / ε-k:</strong> <em>"Ambil sebarang ε &gt; 0. Pilih δ = ... (atau k ∈ ℕ dengan Sifat Archimedes). Maka untuk setiap ... berlaku |f(x)-f(c)| &lt; ε."</em></span>
            </div>
          </div>
        </div>
      </div>
    </details>

    <div class="subtabs">
      <button class="subtab-btn ${kompreSubtab === 'jadwal' ? 'active' : ''}" onclick="kompreSubtab='jadwal';renderCurrentView()">📋 Jadwal 56 Sesi Kompre</button>
      <button class="subtab-btn ${kompreSubtab === 'latihan' ? 'active' : ''}" onclick="kompreSubtab='latihan';renderCurrentView()">📝 Materi Wajib &amp; Bank Soal</button>
      <button class="subtab-btn ${kompreSubtab === 'majelis1' ? 'active' : ''}" onclick="kompreSubtab='majelis1';renderCurrentView()">🕌 Kisi-Kisi Majelis 1 &amp; An-Naba</button>
      <button class="subtab-btn ${kompreSubtab === 'gdrive' ? 'active' : ''}" onclick="kompreSubtab='gdrive';renderCurrentView()">📁 Katalog Link GDrive</button>
    </div>

    <div class="card">${bodyHTML}</div>
  `;
}

function updateScoreTarget(matkul, val) {
  state.scoreTargets[matkul] = Number(val);
  saveState();
  renderCurrentView();
}

function updateCoreTopicStatus(idx, val) {
  state.coreTopics[idx].status = val;
  if (val === 'Siap') addXP(15);
  saveState();
  renderCurrentView();
}

function togglePracticeDone(idx) {
  const q = state.practiceQuestions[idx];
  q.done = !q.done;
  addXP(q.done ? 20 : -20);
  if (q.done) showToast('✓ Soal latihan selesai! +20 XP');
  saveState();
  renderCurrentView();
}

function schedulePracticeQuestion(idx) {
  const q = state.practiceQuestions[idx];
  openTaskModal(null, selectedDate, q.matkul);
  document.getElementById('taskTitle').value = `Latihan Soal: ${q.title}`;
  document.getElementById('taskNotes').value = q.question.slice(0, 220);
  if (q.link) document.getElementById('taskLink').value = q.link;
}

function addCustomPracticeQuestion() {
  const matkul = document.getElementById('pqNewMatkul').value;
  const title = document.getElementById('pqNewTitle').value.trim();
  const question = document.getElementById('pqNewQuestion').value.trim();
  const solution = document.getElementById('pqNewSolution').value.trim() || 'Belum ada catatan pembahasan.';
  if (!title || !question) {
    showToast('Isi judul dan teks soal terlebih dahulu.');
    return;
  }
  state.practiceQuestions.unshift({
    id: 'pq-' + Date.now(),
    matkul,
    source: 'Tambahan Pribadi',
    title,
    question,
    solution,
    link: '',
    done: false,
  });
  saveState();
  renderCurrentView();
  showToast('Soal latihan baru berhasil ditambahkan!');
}

function toggleAnNaba(idx, field) {
  state.anNaba[idx][field] = !state.anNaba[idx][field];
  if (state.anNaba[idx][field]) addXP(15);
  saveState();
  renderCurrentView();
}

function updateM1Status(idx, val) {
  state.majelis1Kisi[idx].status = val;
  if (val === 'Siap') addXP(15);
  saveState();
}

// ---- VIEW 4: THESIS TRACKER ----
function renderThesisView(container) {
  const th = state.thesis;
  const avg = Math.round(th.chapters.reduce((a, c) => a + Number(c.progress || 0), 0) / th.chapters.length);

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="section-header">
          <div>
            <h2>Progres Bab Skripsi (${avg}%)</h2>
            <div style="font-size:0.8rem;color:var(--text-muted);">Geser slider untuk memperbarui progres tiap bab.</div>
          </div>
          <button class="btn-primary btn-sm" onclick="openTaskModal(null, selectedDate, 'Skripsi')">+ Jadwalkan Sesi Menulis</button>
        </div>
        <div class="progress-track" style="margin-bottom:18px;"><div class="progress-fill" style="width:${avg}%"></div></div>

        ${th.chapters.map((ch, idx) => `
          <div class="chapter-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">
              <strong>${escapeHTML(ch.name)}</strong>
              <span style="font-weight:700;color:var(--plum);">${ch.progress}%</span>
            </div>
            <input type="range" min="0" max="100" step="5" value="${ch.progress}"
              oninput="updateChapterProgress(${idx}, this.value)"
              style="width:100%;accent-color:var(--plum);cursor:pointer;" />
            <input type="text" value="${escapeHTML(ch.notes)}" onchange="updateChapterNotes(${idx}, this.value)"
              placeholder="Catatan bab..."
              style="width:100%;margin-top:8px;border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:0.8rem;background:#FCFBF9;" />
          </div>
        `).join('')}
      </div>

      <div class="side-stack">
        <div class="card">
          <h2 style="font-family:var(--font-serif);font-size:1.15rem;margin-bottom:12px;">Info Skripsi</h2>
          <div class="form-group">
            <label>Judul Skripsi</label>
            <textarea rows="2" onchange="updateThesisField('title', this.value)">${escapeHTML(th.title)}</textarea>
          </div>
          <div class="form-group">
            <label>Pembimbing 1</label>
            <input type="text" value="${escapeHTML(th.advisor1)}" onchange="updateThesisField('advisor1', this.value)" />
          </div>
          <div class="form-group">
            <label>Pembimbing 2</label>
            <input type="text" value="${escapeHTML(th.advisor2)}" onchange="updateThesisField('advisor2', this.value)" />
          </div>
          <div class="form-group">
            <label>Target Sidang</label>
            <input type="date" value="${escapeHTML(th.targetDate)}" onchange="updateThesisField('targetDate', this.value)" />
          </div>
        </div>

        <div class="card">
          <h2 style="font-family:var(--font-serif);font-size:1.15rem;margin-bottom:10px;">Log Bimbingan &amp; Revisi</h2>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="newLogInput" placeholder="Catat hasil bimbingan / revisi dosen..." style="flex:1;border:1px solid var(--border-strong);border-radius:10px;padding:8px 10px;font-size:0.83rem;" />
            <button class="btn-primary btn-sm" onclick="addThesisLog()">Tambah</button>
          </div>
          <div class="task-list">
            ${th.logs.map((lg, idx) => `
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg-canvas);display:flex;justify-content:space-between;gap:8px;">
                <div>
                  <div style="font-size:0.72rem;font-weight:700;color:var(--plum);">${formatDateID(lg.date)}</div>
                  <div style="font-size:0.82rem;">${escapeHTML(lg.note)}</div>
                </div>
                <button class="icon-btn" onclick="deleteThesisLog(${idx})" title="Hapus">✕</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function updateChapterProgress(idx, val) {
  state.thesis.chapters[idx].progress = Number(val);
  saveState();
  renderCurrentView();
}

function updateChapterNotes(idx, val) {
  state.thesis.chapters[idx].notes = val;
  saveState();
}

function updateThesisField(field, val) {
  state.thesis[field] = val;
  saveState();
  showToast('Info skripsi disimpan.');
}

function addThesisLog() {
  const inp = document.getElementById('newLogInput');
  const txt = inp.value.trim();
  if (!txt) return;
  state.thesis.logs.unshift({ id: 'log-' + Date.now(), date: getTodayISO(), note: txt });
  addXP(10);
  saveState();
  renderCurrentView();
}

function deleteThesisLog(idx) {
  state.thesis.logs.splice(idx, 1);
  saveState();
  renderCurrentView();
}

// ---- VIEW 5: CALENDAR ----
function renderCalendarView(container) {
  const firstDay = new Date(calYear, calMonth, 1);
  const startDow = firstDay.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startDow; i++) {
    const d = new Date(calYear, calMonth, 1 - (startDow - i));
    cells.push({ iso: toISO(d), day: d.getDate(), other: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ iso: toISO(new Date(calYear, calMonth, d)), day: d, other: false });
  }
  while (cells.length % 7 !== 0) {
    const last = parseISO(cells[cells.length - 1].iso);
    last.setDate(last.getDate() + 1);
    cells.push({ iso: toISO(last), day: last.getDate(), other: true });
  }

  const selTasks = getTasksByDate(selectedDate);

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="section-header">
          <h2>${BULAN_FULL[calMonth]} ${calYear}</h2>
          <div style="display:flex;gap:6px;">
            <button class="btn-ghost btn-sm" onclick="shiftCalMonth(-1)">‹</button>
            <button class="btn-ghost btn-sm" onclick="calYear=2027;calMonth=0;renderCurrentView()">Jan 2027</button>
            <button class="btn-ghost btn-sm" onclick="shiftCalMonth(1)">›</button>
          </div>
        </div>
        <div class="cal-grid">
          ${['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.map(c => {
            const list = getTasksByDate(c.iso);
            const done = list.filter(t => t.done).length;
            return `
              <div class="cal-cell ${c.other ? 'other-month' : ''} ${c.iso === selectedDate ? 'selected' : ''}" onclick="selectedDate='${c.iso}';renderCurrentView()">
                <div class="cal-date-num">
                  <span>${c.day}</span>
                  ${list.length ? `<span style="font-size:0.68rem;color:var(--text-light);">${done}/${list.length}</span>` : ''}
                </div>
                <div class="cal-dot-row">
                  ${list.slice(0, 6).map(t => `<span class="cal-dot" style="background:${getCatMeta(t.category).dot}" title="${escapeHTML(t.title)}"></span>`).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-header">
          <div>
            <h2>${formatDateID(selectedDate)}</h2>
            <div style="font-size:0.78rem;color:var(--text-muted);">${selTasks.length} kegiatan terjadwal</div>
          </div>
          <button class="btn-primary btn-sm" onclick="openTaskModal(null, '${selectedDate}')">+ Tambah</button>
        </div>
        <div class="task-list">
          ${selTasks.length === 0 ? `<div class="empty-state">Tidak ada kegiatan pada tanggal ini.</div>` : selTasks.map(renderTaskCard).join('')}
        </div>
      </div>
    </div>
  `;
}

function shiftCalMonth(delta) {
  calMonth += delta;
  if (calMonth < 0) { calMonth = 11; calYear -= 1; }
  if (calMonth > 11) { calMonth = 0; calYear += 1; }
  renderCurrentView();
}

// ---- VIEW 6: STUDY ROOM ----
function renderStudyView(container) {
  const mins = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
  const secs = String(timerSecondsLeft % 60).padStart(2, '0');
  const pct = timerTotalSeconds ? Math.round(((timerTotalSeconds - timerSecondsLeft) / timerTotalSeconds) * 100) : 0;
  const openTasks = state.tasks.filter(t => !t.done).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 40);
  const focused = state.tasks.find(t => t.id === timerFocusedTaskId);

  container.innerHTML = `
    <div class="grid-2">
      <div class="card timer-shell">
        <div style="font-size:0.76rem;font-weight:700;letter-spacing:0.12em;color:var(--plum);text-transform:uppercase;">RUANG FOKUS KOMPRE &amp; SKRIPSI</div>
        <div class="timer-display" id="timerClock">${mins}:${secs}</div>
        <div class="progress-track" style="max-width:360px;margin:0 auto 18px;"><div class="progress-fill" style="width:${pct}%"></div></div>

        <div class="timer-presets">
          <button class="filter-pill ${timerTotalSeconds === 1500 ? 'active' : ''}" onclick="setTimerPreset(25)">25 mnt Pomodoro</button>
          <button class="filter-pill ${timerTotalSeconds === 3000 ? 'active' : ''}" onclick="setTimerPreset(50)">50 mnt Deep Work</button>
          <button class="filter-pill ${timerTotalSeconds === 5400 ? 'active' : ''}" onclick="setTimerPreset(90)">90 mnt Sesi Kompre</button>
          <button class="filter-pill ${timerTotalSeconds === 300 ? 'active' : ''}" onclick="setTimerPreset(5)">5 mnt Istirahat</button>
        </div>

        <div class="timer-controls">
          ${timerRunning
            ? `<button class="btn-secondary" onclick="pauseTimer()">⏸ Jeda</button>`
            : `<button class="btn-primary" onclick="startTimer()">▶ Mulai Fokus</button>`}
          <button class="btn-ghost" onclick="resetTimer()">↺ Reset</button>
        </div>
      </div>

      <div class="card">
        <h2 style="font-family:var(--font-serif);font-size:1.15rem;margin-bottom:10px;">Sedang Dikerjakan</h2>
        <div class="form-group">
          <label>Pilih Jadwal Kompre / Skripsi / Kegiatan</label>
          <select onchange="timerFocusedTaskId=this.value;renderCurrentView()">
            <option value="">— Pilih sesi yang ingin difokuskan —</option>
            ${openTasks.map(t => `<option value="${t.id}" ${t.id === timerFocusedTaskId ? 'selected' : ''}>[${t.date}] ${escapeHTML(t.title.slice(0, 62))}</option>`).join('')}
          </select>
        </div>

        ${focused ? `
          <div style="margin-top:14px;padding:15px;border-radius:14px;background:var(--bg-canvas);border:1px solid var(--border);">
            <span class="cat-chip ${getCatMeta(focused.category).cls}">${escapeHTML(focused.category)}</span>
            <h3 style="margin:8px 0 4px;font-size:1rem;">${escapeHTML(focused.title)}</h3>
            <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px;">${escapeHTML(focused.notes || '')}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${focused.link ? `<a class="drive-chip" href="${escapeHTML(focused.link)}" target="_blank" rel="noopener">↗ Buka Materi GDrive</a>` : ''}
              <button class="btn-primary btn-sm" onclick="toggleTaskDone('${focused.id}')">✓ Tandai Selesai (+25 XP)</button>
            </div>
          </div>
        ` : `<div class="empty-state">Pilih satu sesi di atas agar link Google Drive dan checklistnya tampil di sini selama timer berjalan.</div>`}
      </div>
    </div>
  `;
}

function setTimerPreset(minutes) {
  pauseTimer();
  timerTotalSeconds = minutes * 60;
  timerSecondsLeft = timerTotalSeconds;
  renderCurrentView();
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerInterval = setInterval(() => {
    if (timerSecondsLeft <= 1) {
      pauseTimer();
      timerSecondsLeft = 0;
      playChime();
      addXP(20);
      saveState();
      showToast('🎉 Sesi fokus selesai! +20 XP. Ambil istirahat sebentar.');
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification('⏰ Sesi Study Room Selesai!', { body: 'Hebat! Kamu menyelesaikan sesi fokus (+20 XP).' }); } catch (e) {}
      }
      if (currentView === 'study') renderCurrentView();
      return;
    }
    timerSecondsLeft -= 1;
    const el = document.getElementById('timerClock');
    if (el) {
      const m = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
      const s = String(timerSecondsLeft % 60).padStart(2, '0');
      el.textContent = `${m}:${s}`;
    }
  }, 1000);
  if (currentView === 'study') renderCurrentView();
}

function pauseTimer() {
  timerRunning = false;
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  if (currentView === 'study') renderCurrentView();
}

function resetTimer() {
  pauseTimer();
  timerSecondsLeft = timerTotalSeconds;
  renderCurrentView();
}

// ---- VIEW 7: GOALS ----
function renderGoalsView(container) {
  container.innerHTML = `
    <div class="card" style="margin-bottom:18px;">
      <div class="section-header" style="margin-bottom:10px;">
        <h2>Target &amp; Tujuan 2027</h2>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input type="text" id="newGoalTitle" placeholder="Tambah target baru (misal: Skor Tryout Kompre > 85)..." style="flex:2;min-width:220px;border:1px solid var(--border-strong);border-radius:10px;padding:9px 12px;font-size:0.85rem;" />
        <input type="text" id="newGoalTarget" placeholder="Deadline (misal: Feb 2027)" style="flex:1;min-width:130px;border:1px solid var(--border-strong);border-radius:10px;padding:9px 12px;font-size:0.85rem;" />
        <button class="btn-primary" onclick="addGoal()">+ Tambah Target</button>
      </div>
    </div>

    <div class="grid-2" style="grid-template-columns:repeat(auto-fill, minmax(320px, 1fr));">
      ${state.goals.map((g, idx) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <span class="cat-chip ${getCatMeta(g.category).cls}">${escapeHTML(g.category)}</span>
            <button class="icon-btn" onclick="deleteGoal(${idx})" title="Hapus target">✕</button>
          </div>
          <h3 style="margin:10px 0 4px;font-size:1.02rem;">${escapeHTML(g.title)}</h3>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">Target: ${escapeHTML(g.target)} · <strong>${g.progress}%</strong></div>
          <input type="range" min="0" max="100" step="5" value="${g.progress}" oninput="updateGoalProgress(${idx}, this.value)" style="width:100%;accent-color:var(--plum);cursor:pointer;" />
        </div>
      `).join('')}
    </div>
  `;
}

function addGoal() {
  const t = document.getElementById('newGoalTitle').value.trim();
  const d = document.getElementById('newGoalTarget').value.trim() || '2027';
  if (!t) return;
  state.goals.unshift({ id: 'g-' + Date.now(), category: 'Harian', title: t, target: d, progress: 0 });
  saveState();
  renderCurrentView();
}

function updateGoalProgress(idx, val) {
  state.goals[idx].progress = Number(val);
  saveState();
  renderCurrentView();
}

function deleteGoal(idx) {
  state.goals.splice(idx, 1);
  saveState();
  renderCurrentView();
}

// ---- VIEW 8: SETTINGS & BACKUP ----
function renderSettingsView(container) {
  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h2 style="font-family:var(--font-serif);margin-bottom:14px;">Profil &amp; Pengaturan Notifikasi</h2>
        <div class="form-group">
          <label>Nama Panggilan (ditampilkan di Banner)</label>
          <input type="text" id="setName" value="${escapeHTML(state.profile.name)}" />
        </div>
        <div class="form-group">
          <label>Motto Pribadi</label>
          <input type="text" id="setMotto" value="${escapeHTML(state.profile.motto)}" />
        </div>
        <div class="form-group">
          <label>Word for 2027</label>
          <input type="text" id="setWord" value="${escapeHTML(state.profile.wordOfYear)}" />
        </div>
        <div class="form-group">
          <label>Tema Warna Tampilan</label>
          <select id="setTheme" onchange="applyTheme(this.value)">
            ${[
              ['plum', 'Plum Sunset (Default)'],
              ['sage', 'Sage Forest (Hijau Tenang)'],
              ['ocean', 'Ocean Breeze (Biru Fokus)'],
              ['rose', 'Rose Blossom (Pink Hangat)'],
              ['midnight', 'Midnight Dark (Mode Gelap)'],
            ].map(([val, lbl]) =>
              `<option value="${val}" ${(state.profile.theme || 'plum') === val ? 'selected' : ''}>${lbl}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Default Pengingat Jadwal Baru</label>
          <select id="setRemind">
            ${[[0, 'Tepat waktu'], [5, '5 menit sebelum'], [10, '10 menit sebelum'], [15, '15 menit sebelum'], [30, '30 menit sebelum']].map(([v, l]) =>
              `<option value="${v}" ${Number(state.profile.defaultRemind) === v ? 'selected' : ''}>${l}</option>`
            ).join('')}
          </select>
        </div>
        <label style="display:flex;align-items:center;gap:8px;margin:12px 0;font-size:0.86rem;cursor:pointer;">
          <input type="checkbox" id="setSound" ${state.profile.soundEnabled ? 'checked' : ''} style="width:17px;height:17px;" />
          Aktifkan suara lonceng lembut saat pengingat berbunyi
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn-primary" onclick="saveProfileSettings()">Simpan Pengaturan</button>
          <button class="btn-secondary" onclick="handleNotifQuickClick()">🔔 Uji / Aktifkan Notifikasi</button>
        </div>
      </div>

      <div class="side-stack">
        <div class="card">
          <h2 style="font-family:var(--font-serif);margin-bottom:8px;">Backup, Restore &amp; Sinkron HP</h2>
          <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;">
            Semua data tersimpan aman di browser perangkat ini. Gunakan <strong>Export .ICS</strong> untuk memasukkan jadwal Kompre &amp; Skripsi ke Google Calendar / HP agar notifikasi tetap berbunyi meski laptop mati!
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-primary btn-sm" onclick="exportToICS()">📅 Export Kalender (.ICS)</button>
            <button class="btn-secondary btn-sm" onclick="exportBackupJSON()">⬇ Backup JSON</button>
            <label class="btn-ghost btn-sm" style="cursor:pointer;">
              ⬆ Import JSON
              <input type="file" accept=".json" onchange="importBackupJSON(event)" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <h2 style="font-family:var(--font-serif);margin-bottom:8px;color:#991B1B;">Reset Data</h2>
          <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:12px;">Kembalikan ke jadwal bawaan Kompre 1 Bulan (60 sesi) &amp; Skripsi awal.</p>
          <button class="btn-danger btn-sm" onclick="resetAllData()">Reset ke Default</button>
        </div>
      </div>
    </div>
  `;
}

function applyTheme(themeName) {
  const t = themeName || 'plum';
  if (t === 'plum') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

function saveProfileSettings() {
  state.profile.name = document.getElementById('setName').value.trim() || 'Explorer';
  state.profile.motto = document.getElementById('setMotto').value.trim() || 'One step at a time.';
  state.profile.wordOfYear = document.getElementById('setWord').value.trim() || 'Growth';
  state.profile.theme = document.getElementById('setTheme').value || 'plum';
  state.profile.defaultRemind = Number(document.getElementById('setRemind').value);
  state.profile.soundEnabled = document.getElementById('setSound').checked;
  applyTheme(state.profile.theme);
  saveState();
  showToast('Pengaturan profil, tema & notifikasi disimpan!');
}

function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `summit-2027-backup-${getTodayISO()}.json`;
  a.click();
  showToast('Backup JSON berhasil diunduh.');
}

function importBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.tasks) throw new Error('Format tidak valid');
      state = { ...createInitialState(), ...parsed };
      saveState();
      renderCurrentView();
      showToast('Backup berhasil dipulihkan!');
    } catch (err) {
      showToast('Gagal membaca file backup JSON.');
    }
  };
  reader.readAsText(file);
}

function exportToICS() {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Summit 2027 Life Planner//ID',
    'CALSCALE:GREGORIAN',
  ];
  state.tasks.forEach(t => {
    if (!t.date || !t.start) return;
    const dClean = t.date.replace(/-/g, '');
    const sClean = t.start.replace(':', '') + '00';
    const eClean = (t.end ? t.end.replace(':', '') : String(Math.min(23, Number(t.start.slice(0, 2)) + 1)).padStart(2, '0') + t.start.slice(3, 5)) + '00';
    const desc = `${t.notes || ''}${t.link ? '\\nLink Drive: ' + t.link : ''}`.replace(/\n/g, '\\n');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${t.id}@summit2027`);
    lines.push(`DTSTART:${dClean}T${sClean}`);
    lines.push(`DTEND:${dClean}T${eClean}`);
    lines.push(`SUMMARY:${t.title}`);
    lines.push(`DESCRIPTION:${desc}`);
    if (Number(t.remind) >= 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${Number(t.remind)}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:Pengingat ${t.title}`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Jadwal_Kompre_Skripsi_2027.ics`;
  a.click();
  showToast('File .ICS diunduh! Impor ke Google Calendar/HP untuk notifikasi mobile.');
}

function resetAllData() {
  if (!confirm('Yakin ingin mereset semua progres & kembali ke jadwal bawaan?')) return;
  localStorage.removeItem(STORAGE_KEY);
  state = createInitialState();
  saveState();
  renderCurrentView();
  showToast('Data dikembalikan ke pengaturan awal.');
}

// ---- REFLECTION MODAL ----
function openReflectModal() {
  document.getElementById('reflectWord').value = state.profile.wordOfYear || 'Growth';
  const latest = state.reflections[0] || {};
  document.getElementById('reflectWins').value = latest.wins || '';
  document.getElementById('reflectFocus').value = latest.focus || '';
  document.getElementById('reflectModal').classList.remove('hidden');
}

function closeReflectModal() {
  document.getElementById('reflectModal').classList.add('hidden');
}

function saveReflection() {
  const word = document.getElementById('reflectWord').value.trim();
  const wins = document.getElementById('reflectWins').value.trim();
  const focus = document.getElementById('reflectFocus').value.trim();
  if (word) state.profile.wordOfYear = word;
  if (wins || focus) {
    state.reflections.unshift({ date: getTodayISO(), wins, focus });
    addXP(10);
  }
  saveState();
  closeReflectModal();
  renderCurrentView();
  showToast('Refleksi tersimpan! (+10 XP)');
}

// ---- TOAST ----
function showToast(msg) {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3600);
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Close modals when clicking backdrop
  ['taskModal', 'reflectModal'].forEach(mid => {
    document.getElementById(mid).addEventListener('click', e => {
      if (e.target.id === mid) document.getElementById(mid).classList.add('hidden');
    });
  });

  applyTheme(state.profile.theme || 'plum');
  updateHeaderStats();
  updateNotifUI();
  renderCurrentView();

  // Check reminders immediately and every 10 seconds
  checkDueReminders();
  setInterval(checkDueReminders, 10000);
});
