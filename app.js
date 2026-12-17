'use strict';

/* ---------- IndexedDB (offline data store) ---------- */
const DB_NAME = 'spendsmart', STORE = 'expenses';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      s.createIndex('date', 'date');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
let dbPromise = openDB();

async function run(mode, fn) {
  const db = await dbPromise;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
  });
}
const addExpense = e => run('readwrite', s => s.add(e));
const deleteExpense = id => run('readwrite', s => s.delete(id));
const allExpenses = () => run('readonly', s => s.getAll());

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const fmt = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);
const BUDGET_KEY = 'spendsmart.budget';

function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.id);
  toast.id = setTimeout(() => (t.hidden = true), 2200);
}

/* ---------- rendering ---------- */
async function render() {
  const month = $('monthPick').value;
  const items = (await allExpenses())
    .filter(e => e.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  const total = items.reduce((s, e) => s + e.amount, 0);
  $('total').textContent = fmt(total);

  // budget
  const budget = Number(localStorage.getItem(BUDGET_KEY)) || 0;
  $('budgetInput').value = budget || '';
  const fill = $('budgetFill');
  if (budget > 0) {
    const pct = total / budget * 100;
    fill.style.width = Math.min(pct, 100) + '%';
    fill.className = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : '';
    $('budgetText').textContent = pct >= 100
      ? `Over budget by ${fmt(total - budget)}`
      : `${fmt(budget - total)} left (${pct.toFixed(0)}% used)`;
  } else {
    fill.style.width = '0%';
    $('budgetText').textContent = 'Set a budget to track your spending.';
  }

  // categories
  const byCat = {};
  items.forEach(e => (byCat[e.category] = (byCat[e.category] || 0) + e.amount));
  const cats = $('cats'); cats.replaceChildren();
  Object.entries(byCat).sort((a, b) => b[1] - a[1]).forEach(([name, amt]) => {
    const wrap = document.createElement('div');
    const head = document.createElement('div'); head.className = 'cat-head';
    const l = document.createElement('span'); l.textContent = name;
    const r = document.createElement('span'); r.textContent = fmt(amt);
    head.append(l, r);
    const bar = document.createElement('div'); bar.className = 'cat-bar';
    const inner = document.createElement('div'); inner.style.width = (amt / total * 100) + '%';
    bar.append(inner); wrap.append(head, bar); cats.append(wrap);
  });
  if (!items.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Nothing to show yet.'; cats.append(p); }

  // list
  const list = $('list'); list.replaceChildren();
  $('empty').hidden = items.length > 0;
  items.forEach(e => {
    const li = document.createElement('li');
    const main = document.createElement('div'); main.className = 'item-main';
    const t = document.createElement('div'); t.className = 'item-title'; t.textContent = e.category;
    const s = document.createElement('div'); s.className = 'item-sub';
    s.textContent = e.date + (e.note ? ' · ' + e.note : '');
    main.append(t, s);
    const right = document.createElement('div'); right.className = 'item-right';
    const amt = document.createElement('span'); amt.textContent = fmt(e.amount);
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕';
    del.setAttribute('aria-label', `Delete ${e.category} expense of ${fmt(e.amount)}`);
    del.onclick = async () => { await deleteExpense(e.id); toast('Deleted'); render(); };
    right.append(amt, del);
    li.append(main, right); list.append(li);
  });
}

/* ---------- events ---------- */
$('form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const amount = parseFloat($('amount').value);
  if (!(amount > 0)) return toast('Enter a valid amount');
  const date = $('date').value;
  await addExpense({ amount, category: $('category').value, date, note: $('note').value.trim() });
  $('amount').value = ''; $('note').value = '';
  $('monthPick').value = date.slice(0, 7);
  toast('Expense added'); render();
});
$('monthPick').addEventListener('change', render);
$('budgetInput').addEventListener('change', e => {
  localStorage.setItem(BUDGET_KEY, String(Math.max(0, Number(e.target.value) || 0)));
  render();
});
$('exportBtn').addEventListener('click', async () => {
  const rows = (await allExpenses()).sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length) return toast('Nothing to export');
  const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
  // prefix ' on cells starting with = + - @ to prevent spreadsheet formula injection
  const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;
  const csv = ['Date,Category,Amount,Note',
    ...rows.map(r => [r.date, r.category, r.amount, esc(safe(r.note || ''))].join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'expenses.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

/* ---------- online / offline indicator ---------- */
function updateNet() {
  const n = $('net'), on = navigator.onLine;
  n.textContent = on ? 'Online' : 'Offline';
  n.className = 'badge ' + (on ? 'online' : 'offline');
}
addEventListener('online', () => { updateNet(); toast('Back online'); });
addEventListener('offline', () => { updateNet(); toast('Offline – data is saved on your device'); });

/* ---------- install prompt ---------- */
let deferredPrompt;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e; $('installBtn').hidden = false;
});
$('installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt(); await deferredPrompt.userChoice;
  deferredPrompt = null; $('installBtn').hidden = true;
});
addEventListener('appinstalled', () => toast('Installed!'));

/* ---------- service worker ---------- */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.error));
}

/* ---------- init ---------- */
$('date').value = today();
$('monthPick').value = today().slice(0, 7);
updateNet();
render();
