const apiBase = 'api.php';

const state = {
  entries: [],
  goals: {
    weight: 70,
    water: 2.5,
    sleep: 8,
    calories: 2000,
    note: 'Stay consistent and balanced.'
  },
  user: null,
  authMode: 'login'
};

const elements = {
  authPanel: document.getElementById('authPanel'),
  appShell: document.getElementById('appShell'),
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  showLoginBtn: document.getElementById('showLoginBtn'),
  showRegisterBtn: document.getElementById('showRegisterBtn'),
  authMessage: document.getElementById('authMessage'),
  entryForm: document.getElementById('entryForm'),
  goalsForm: document.getElementById('goalsForm'),
  showResetBtn: document.getElementById('showResetBtn'),
  showLoginFromResetBtn: document.getElementById('showLoginFromResetBtn'),
  resetForm: document.getElementById('resetForm'),
  resetUsername: document.getElementById('resetUsername'),
  resetEmail: document.getElementById('resetEmail'),
  resetPassword: document.getElementById('resetPassword'),
  resetPasswordConfirm: document.getElementById('resetPasswordConfirm'),
  resetMessage: document.getElementById('resetMessage'),
  entryDate: document.getElementById('entryDate'),
  entryWeight: document.getElementById('entryWeight'),
  entryWater: document.getElementById('entryWater'),
  entryCalories: document.getElementById('entryCalories'),
  entrySleep: document.getElementById('entrySleep'),
  entryMood: document.getElementById('entryMood'),
  entryNotes: document.getElementById('entryNotes'),
  goalWeight: document.getElementById('goalWeight'),
  goalWater: document.getElementById('goalWater'),
  goalSleep: document.getElementById('goalSleep'),
  goalCalories: document.getElementById('goalCalories'),
  goalNote: document.getElementById('goalNote'),
  weightSummary: document.getElementById('weightSummary'),
  waterSummary: document.getElementById('waterSummary'),
  sleepSummary: document.getElementById('sleepSummary'),
  moodSummary: document.getElementById('moodSummary'),
  weightProgress: document.getElementById('weightProgress'),
  waterProgress: document.getElementById('waterProgress'),
  sleepProgress: document.getElementById('sleepProgress'),
  moodProgress: document.getElementById('moodProgress'),
  goalSummary: document.getElementById('goalSummary'),
  historyBody: document.getElementById('historyBody'),
  entryCount: document.getElementById('entryCount'),
  todayTimestamp: document.getElementById('todayTimestamp'),
  clearData: document.getElementById('clearData'),
  themeToggle: document.getElementById('themeToggle'),
  logoutBtn: document.getElementById('logoutBtn'),
  currentUserName: document.getElementById('currentUserName'),
  waterChart: document.getElementById('waterChart'),
  sleepChart: document.getElementById('sleepChart'),
  caloriesChart: document.getElementById('caloriesChart')
};

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || 'Server request failed');
  }

  return data;
}

function formatDate(value) {
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' });
}

function renderToday() {
  const now = new Date();
  elements.todayTimestamp.textContent = `Last refreshed: ${now.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
}

function sortEntries() {
  state.entries.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function computeSummary() {
  sortEntries();
  if (!state.entries.length) {
    elements.weightSummary.textContent = '-- kg';
    elements.waterSummary.textContent = '-- L';
    elements.sleepSummary.textContent = '-- hrs';
    elements.moodSummary.textContent = '--/5';
    elements.weightProgress.textContent = 'No recent entry yet';
    elements.waterProgress.textContent = 'Add a daily log to begin';
    elements.sleepProgress.textContent = 'Add a daily log to begin';
    elements.moodProgress.textContent = 'Add a daily log to begin';
    elements.goalSummary.textContent = state.goals.note;
    return;
  }

  const latest = state.entries[0];
  const lastSeven = state.entries.slice(0, 7);

  const average = (key) => {
    const valid = lastSeven.filter((entry) => entry[key] != null && entry[key] !== '');
    return valid.length ? valid.reduce((sum, entry) => sum + Number(entry[key]), 0) / valid.length : 0;
  };

  const avgWater = average('water');
  const avgSleep = average('sleep');
  const avgMood = average('mood');

  elements.weightSummary.textContent = `${latest.weight ? latest.weight.toFixed(1) : '--'} kg`;
  elements.waterSummary.textContent = `${avgWater ? avgWater.toFixed(1) : '--'} L`;
  elements.sleepSummary.textContent = `${avgSleep ? avgSleep.toFixed(1) : '--'} hrs`;
  elements.moodSummary.textContent = `${avgMood ? avgMood.toFixed(1) : '--'}/5`;

  const weightDelta = state.entries.length > 1 ? latest.weight - state.entries[1].weight : 0;
  elements.weightProgress.textContent = weightDelta === 0 ? 'Steady' : `${weightDelta > 0 ? '+' : ''}${weightDelta.toFixed(1)} kg since yesterday`;
  elements.waterProgress.textContent = `You hit ${avgWater.toFixed(1)} L average this week (goal ${state.goals.water} L)`;
  elements.sleepProgress.textContent = `Sleep average ${avgSleep.toFixed(1)} hrs, target ${state.goals.sleep} hrs`;
  elements.moodProgress.textContent = `Mood average ${avgMood.toFixed(1)} / 5`;

  const nextGoal = [];
  if (latest.weight && state.goals.weight) nextGoal.push(`Weight ${latest.weight > state.goals.weight ? 'above' : 'below'} target`);
  if (avgWater < state.goals.water) nextGoal.push('Increase hydration');
  if (avgSleep < state.goals.sleep) nextGoal.push('Catch more sleep');
  if (avgMood < 4) nextGoal.push('Support mood with rest');

  elements.goalSummary.textContent = nextGoal.length ? nextGoal.slice(0, 2).join(' · ') : state.goals.note;
}

function renderHistory() {
  sortEntries();
  elements.historyBody.innerHTML = '';
  state.entries.forEach((entry) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${formatDate(entry.date)}</td>
      <td>${entry.weight ? `${entry.weight.toFixed(1)} kg` : '—'}</td>
      <td>${entry.water ? `${entry.water.toFixed(1)} L` : '—'}</td>
      <td>${entry.calories ? entry.calories : '—'}</td>
      <td>${entry.sleep ? `${entry.sleep.toFixed(1)} hrs` : '—'}</td>
      <td>${entry.mood ? entry.mood : '—'}</td>
      <td>${entry.notes ? entry.notes : '—'}</td>
    `;
    elements.historyBody.appendChild(row);
  });
  elements.entryCount.textContent = `${state.entries.length} entries logged`;
}

function getLastSevenData(key) {
  const lastSeven = state.entries.slice(0, 7).reverse();
  return lastSeven.map((entry) => ({ label: formatDate(entry.date), value: entry[key] || 0 }));
}

function renderCanvas(canvas, data, label) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const padding = 32;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 5; y++) {
    const yPos = padding + ((height - padding * 2) / 4) * y;
    ctx.beginPath();
    ctx.moveTo(padding, yPos);
    ctx.lineTo(width - padding, yPos);
    ctx.stroke();
  }
  const values = data.map((item) => item.value);
  const maxValue = Math.max(...values, 1, state.goals[label] || 1);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;
  const usableHeight = height - padding * 2;
  const usableWidth = width - padding * 2;

  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(103, 208, 255, 0.95)';
  ctx.fillStyle = 'rgba(103, 208, 255, 0.18)';
  ctx.beginPath();

  data.forEach((point, index) => {
    const x = padding + (usableWidth / (data.length - 1)) * index;
    const y = height - padding - ((point.value - minValue) / range) * usableHeight;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.lineTo(width - padding, height - padding);
  ctx.lineTo(padding, height - padding);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e6edf9';
  ctx.font = '14px Inter, sans-serif';
  ctx.textAlign = 'center';
  data.forEach((point, index) => {
    const x = padding + (usableWidth / (data.length - 1)) * index;
    const y = height - padding - ((point.value - minValue) / range) * usableHeight;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(point.label.replace(/\s.*$/, ''), x, height - 12);
  });

  ctx.restore();
}

function renderCharts() {
  renderCanvas(elements.waterChart, getLastSevenData('water'), 'water');
  renderCanvas(elements.sleepChart, getLastSevenData('sleep'), 'sleep');
  renderCanvas(elements.caloriesChart, getLastSevenData('calories'), 'calories');
}

function updateGoalsForm() {
  elements.goalWeight.value = state.goals.weight || '';
  elements.goalWater.value = state.goals.water || '';
  elements.goalSleep.value = state.goals.sleep || '';
  elements.goalCalories.value = state.goals.calories || '';
  elements.goalNote.value = state.goals.note || '';
}

function addOrUpdateEntry(entry) {
  const existingIndex = state.entries.findIndex((item) => item.date === entry.date);
  if (existingIndex > -1) {
    state.entries[existingIndex] = entry;
  } else {
    state.entries.push(entry);
  }
}

function setAuthMode(mode) {
  state.authMode = mode;
  elements.showLoginBtn.classList.toggle('active', mode === 'login');
  elements.showRegisterBtn.classList.toggle('active', mode === 'register');
  elements.loginForm.classList.toggle('hidden', mode !== 'login');
  elements.registerForm.classList.toggle('hidden', mode !== 'register');
  elements.resetForm.classList.toggle('hidden', mode !== 'reset');
}

function clearResetForm() {
  elements.resetForm.reset();
  elements.resetMessage.textContent = '';
}

function updateResetMessage(message) {
  elements.resetMessage.textContent = message;
}

function showApp(isAuthenticated) {
  elements.authPanel.hidden = isAuthenticated;
  elements.appShell.hidden = !isAuthenticated;
  document.body.classList.toggle('auth-screen', !isAuthenticated);
  document.body.classList.toggle('dashboard-screen', isAuthenticated);

  if (isAuthenticated && state.user) {
    elements.currentUserName.textContent = state.user.full_name || state.user.username;
  }
}

function activatePage(pageId) {
  const pages = document.querySelectorAll('.page-panel');
  pages.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== pageId);
  });

  const buttons = document.querySelectorAll('.sidebar-btn');
  buttons.forEach((button) => {
    button.classList.toggle('active', button.dataset.page === pageId.replace('page', '').toLowerCase());
  });
}

async function loadState() {
  const data = await request(`${apiBase}?action=getState`);
  state.entries = Array.isArray(data.entries) ? data.entries : [];
  const goals = data.goals || {};
  state.goals = {
    weight: goals.weight ?? goals.target_weight ?? state.goals.weight,
    water: goals.water ?? state.goals.water,
    sleep: goals.sleep ?? state.goals.sleep,
    calories: goals.calories ?? state.goals.calories,
    note: goals.note ?? state.goals.note
  };
}

async function saveEntry(entry) {
  await request(`${apiBase}?action=entry`, {
    method: 'POST',
    body: JSON.stringify(entry)
  });
}

async function saveGoals(goals) {
  await request(`${apiBase}?action=goals`, {
    method: 'POST',
    body: JSON.stringify(goals)
  });
}

async function clearServerData() {
  await request(`${apiBase}?action=clear`, { method: 'POST' });
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const response = await request(`${apiBase}?action=login`, {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    state.user = response.user;
    elements.authMessage.textContent = `Welcome back, ${response.user.username}!`;
    showApp(true);
    await loadState();
    renderAll();
    activatePage('pageOverview');
  } catch (error) {
    elements.authMessage.textContent = error.message;
  }
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  const payload = {
    email: document.getElementById('registerEmail').value.trim(),
    fullName: document.getElementById('registerFullName').value.trim(),
    username: document.getElementById('registerUsername').value.trim(),
    password: document.getElementById('registerPassword').value
  };

  try {
    const response = await request(`${apiBase}?action=register`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    state.user = response.user;
    elements.authMessage.textContent = `Account created for ${response.user.username}.`;
    showApp(true);
    await loadState();
    renderAll();
  } catch (error) {
    elements.authMessage.textContent = error.message;
  }
}

async function handleResetSubmit(event) {
  event.preventDefault();
  const username = elements.resetUsername.value.trim();
  const email = elements.resetEmail.value.trim();
  const password = elements.resetPassword.value;
  const confirmPassword = elements.resetPasswordConfirm.value;

  if (!username || !email || !password) {
    elements.authMessage.textContent = 'Please complete all reset fields.';
    return;
  }

  if (password !== confirmPassword) {
    updateResetMessage('Passwords do not match.');
    return;
  }

  try {
    await request(`${apiBase}?action=resetPassword`, {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    });
    updateResetMessage('Password reset successful. Please log in.');
    clearResetForm();
    setTimeout(() => setAuthMode('login'), 1200);
  } catch (error) {
    updateResetMessage(error.message);
  }
}

async function handleLogout() {
  try {
    await request(`${apiBase}?action=logout`, { method: 'POST' });
  } catch (error) {
    console.error(error.message);
  }
  state.user = null;
  showApp(false);
  elements.authMessage.textContent = 'You have been signed out.';
  setAuthMode('login');
}

async function handleEntrySubmit(event) {
  event.preventDefault();
  const entry = {
    date: elements.entryDate.value,
    weight: parseFloat(elements.entryWeight.value) || null,
    water: parseFloat(elements.entryWater.value) || null,
    calories: parseInt(elements.entryCalories.value, 10) || null,
    sleep: parseFloat(elements.entrySleep.value) || null,
    mood: elements.entryMood.value ? parseInt(elements.entryMood.value, 10) : null,
    notes: elements.entryNotes.value.trim() || ''
  };

  if (!entry.date) {
    elements.entryDate.focus();
    return;
  }

  try {
    await saveEntry(entry);
    addOrUpdateEntry(entry);
    renderAll();
    elements.entryForm.reset();
    setDefaultDate();
  } catch (error) {
    alert('Unable to save entry: ' + error.message);
  }
}

async function handleGoalsSubmit(event) {
  event.preventDefault();
  const goals = {
    weight: parseFloat(elements.goalWeight.value) || state.goals.weight,
    water: parseFloat(elements.goalWater.value) || state.goals.water,
    sleep: parseFloat(elements.goalSleep.value) || state.goals.sleep,
    calories: parseInt(elements.goalCalories.value, 10) || state.goals.calories,
    note: elements.goalNote.value.trim() || state.goals.note
  };

  try {
    await saveGoals(goals);
    state.goals = { ...state.goals, ...goals };
    renderAll();
  } catch (error) {
    alert('Unable to update goals: ' + error.message);
  }
}

async function handleClearData() {
  if (!confirm('This will clear all saved entries and goals. Are you sure?')) return;

  try {
    await clearServerData();
    state.entries = [];
    state.goals = {
      weight: 70,
      water: 2.5,
      sleep: 8,
      calories: 2000,
      note: 'Stay consistent and balanced.'
    };
    renderAll();
    elements.entryForm.reset();
    setDefaultDate();
  } catch (error) {
    alert('Unable to clear tracker data: ' + error.message);
  }
}

function setDefaultDate() {
  const now = new Date();
  elements.entryDate.value = now.toISOString().slice(0, 10);
}

function renderAll() {
  renderToday();
  computeSummary();
  renderHistory();
  renderCharts();
  updateGoalsForm();
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'light') {
    document.documentElement.removeAttribute('data-theme');
    elements.themeToggle.textContent = '🌙';
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
    elements.themeToggle.textContent = '🌞';
  }
}

function attachEvents() {
  elements.entryForm.addEventListener('submit', handleEntrySubmit);
  elements.goalsForm.addEventListener('submit', handleGoalsSubmit);
  elements.clearData.addEventListener('click', handleClearData);
  elements.themeToggle.addEventListener('click', toggleTheme);
  elements.logoutBtn.addEventListener('click', handleLogout);
  elements.showLoginBtn.addEventListener('click', () => setAuthMode('login'));
  elements.showRegisterBtn.addEventListener('click', () => setAuthMode('register'));
  elements.loginForm.addEventListener('submit', handleLoginSubmit);
  elements.registerForm.addEventListener('submit', handleRegisterSubmit);
  elements.showResetBtn.addEventListener('click', () => {
    setAuthMode('reset');
    updateResetMessage('');
  });
  elements.showLoginFromResetBtn.addEventListener('click', () => {
    setAuthMode('login');
    updateResetMessage('');
  });
  elements.resetForm.addEventListener('submit', handleResetSubmit);

  const sidebarButtons = document.querySelectorAll('.sidebar-btn');
  sidebarButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.page;
      activatePage(`page${target.charAt(0).toUpperCase() + target.slice(1)}`);
      document.body.classList.remove('sidebar-open');
    });
  });

  const menuToggle = document.getElementById('menuToggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-open');
    });
  }

  document.addEventListener('click', (event) => {
    const sidebar = document.querySelector('.sidebar');
    const menu = document.getElementById('menuToggle');
    if (!sidebar || !menu) return;
    if (document.body.classList.contains('sidebar-open') && !sidebar.contains(event.target) && !menu.contains(event.target)) {
      document.body.classList.remove('sidebar-open');
    }
  });
}

async function initialize() {
  attachEvents();
  setDefaultDate();
  setAuthMode('login');
  renderAll();
  showApp(false);

  try {
    const response = await request(`${apiBase}?action=me`);
    state.user = response.user;
    showApp(true);
    await loadState();
    renderAll();
    activatePage('pageOverview');
  } catch (error) {
    state.user = null;
    showApp(false);
    elements.authMessage.textContent = 'Please sign in to continue.';
  }
}

initialize();
