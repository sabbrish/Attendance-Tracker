import { load, save, uid, today, iso } from './storage.js';
import { clashes, daySlots } from './calc.js';
import * as ui from './ui.js';
import { drawGraph } from './graph.js';

let data = load();
let month = today().slice(0, 7);
const view = document.querySelector('#view');
const route = () => location.hash.slice(1).split('/');

function render() {
  const [page, arg] = route();
  if (page === 'today') view.innerHTML = ui.day(data, arg || today());
  else if (page === 'calendar') view.innerHTML = ui.calendar(data, month);
  else if (page === 'subject') view.innerHTML = ui.detail(data, decodeURIComponent(arg || ''));
  else if (page === 'settings') view.innerHTML = ui.settings(data);
  else view.innerHTML = ui.dashboard(data);
  const graph = view.querySelector('.graph');
  if (graph) drawGraph(graph);
}
const commit = () => { save(data); render(); };

function mark(date, slotId, status) {
  const old = data.records.find(r => r.date === date && r.slotId === slotId);
  if (old) {
    if (old.status !== status) (old.history ||= []).push(`${old.status} until ${today()}`);
    Object.assign(old, { status, markedAt: Date.now() });
  } else {
    const slot = data.timetable.find(s => s.id === slotId);
    data.records.push({ id: uid(), subjectId: slot.subjectId, date, slotId, status, note: '', markedAt: Date.now() });
  }
}

view.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const x = b.dataset;
  const date = route()[1] || today();
    if (x.status && b.getAttribute('aria-pressed') === 'true') {
    // clicking the selected button again clears the mark
    data.records = data.records.filter(r => !(r.date === date && r.slotId === x.slot));
  } else if (x.status) mark(date, x.slot, x.status);
  else if (b.id === 'add-extra') data.records.push({ id: uid(), date, slotId: null, status: 'extra', note: '',
    subjectId: view.querySelector('#extra-sub').value, markedAt: Date.now() });
  else if (x.remove) data.records = data.records.filter(r => r.id !== x.remove);
  else if (x.slotDelete) data.timetable = data.timetable.filter(s => s.id !== x.slotDelete);
  else if (x.delete) {
    if (!confirm('Delete this subject with its slots and records?')) return;
    data.subjects = data.subjects.filter(s => s.id !== x.delete);
    for (const k of ['timetable', 'records']) data[k] = data[k].filter(r => r.subjectId !== x.delete);
  } else if (x.edit) {
    const s = data.subjects.find(s => s.id === x.edit);
    const f = view.querySelector('#subject-form').elements;
    for (const k of ['id', 'name', 'faculty', 'credits', 'colour', 'required']) f[k].value = s[k];
    f.edit.value = s.id; f.id.readOnly = true; f.countCancelled.checked = s.countCancelled;
    return f.name.focus();
  } else if (b.id === 'demo') return loadDemo();
  else if (b.id === 'export') return exportData();
  else return;
  commit();
});

view.addEventListener('submit', e => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(e.target));
  if (e.target.getAttribute('id') === 'subject-form') {
    const id = v.id.trim();
    if (!id) return alert('Enter a subject code.');
    if (!v.edit && data.subjects.some(s => s.id === id)) return alert('That code already exists.');
    const s = { id, name: v.name, faculty: v.faculty, credits: +v.credits, colour: v.colour,
      required: +v.required, countCancelled: !!v.countCancelled };
    data.subjects = v.edit ? data.subjects.map(o => o.id === id ? s : o) : [...data.subjects, s];
  } else {
    const slot = { id: uid(), subjectId: v.subjectId, weekday: +v.weekday, period: +v.period, start: v.start, end: v.end };
    if (!v.subjectId) return alert('Add a subject first.');
    if (slot.end <= slot.start) return alert('End time must be after start time.');
    const hit = clashes(data.timetable, slot);
    if (hit) return alert(`Clash with ${hit.subjectId}, period ${hit.period}.`);
    data.timetable.push(slot);
  }
  commit();
});

view.addEventListener('change', async e => {
  const t = e.target;
  const date = route()[1] || today();
  if (t.id === 'date' && t.value) location.hash = `today/${t.value}`;
  else if (t.id === 'month' && t.value) { month = t.value; render(); }
  else if (t.id === 'pick') location.hash = `subject/${encodeURIComponent(t.value)}`;
  else if (t.id === 'start' && t.value) { data.start = t.value; commit(); }
  else if (t.dataset.note) {
    const r = data.records.find(x => x.id === t.dataset.note);
    (r.history ||= []).push(`note "${r.note || ''}" until ${today()}`);
    r.note = t.value; save(data);
  } else if (t.id === 'import' && t.files[0]) {
    try {
      const next = JSON.parse(await t.files[0].text());
      if (!['subjects', 'timetable', 'records'].every(k => Array.isArray(next[k]))) throw new Error();
      data = { ...next, start: next.start || today() };
      commit();
    } catch { alert('That file is not a valid attendance backup.'); }
  }
});

function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'attendance-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

async function loadDemo() {
  if (data.subjects.length && !confirm('Replace your data with demo data?')) return;
  try {
    const seed = await (await fetch('./data/seed.json')).json();
    data = { ...seed, records: [] };
    const d = new Date();
    d.setDate(d.getDate() - 35);
    data.start = iso(d);
    let n = 0;
    for (; iso(d) < today(); d.setDate(d.getDate() + 1)) {
      daySlots(data, iso(d)).forEach(s => mark(iso(d), s.id, ++n % 5 === 0 ? 'absent' : 'present'));
    }
    commit();
  } catch { alert('Demo data needs a local server such as Live Server.'); }
}

window.addEventListener('hashchange', render);
render();
