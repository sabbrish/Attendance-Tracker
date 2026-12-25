import { statsFor, advice, percent, daySlots } from './calc.js';
import { iso, today } from './storage.js';

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sub = (d, id) => d.subjects.find(s => s.id === id);
const options = d => d.subjects.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
const empty = '<p>No subjects yet. <a href="#settings">Add one or load the demo data</a>.</p>';
const bar = (label, pct, colour) =>
  `<div class="bar"><span>${label}</span><i><b style="width:${pct}%;background:${esc(colour)}"></b></i><span>${pct}%</span></div>`;

export function dashboard(d) {
  if (!d.subjects.length) return empty;
  let p = 0, h = 0;
  const cards = d.subjects.map(s => {
    const st = statsFor(d, s.id);
    p += st.present; h += st.held;
    return `<article class="${st.pct >= s.required ? 'ok' : 'low'}">
      <h3><a href="#subject/${encodeURIComponent(s.id)}">${esc(s.name)}</a></h3>
      ${bar(st.pct >= s.required ? 'Safe' : 'Low', st.pct, s.colour)}
      <p>Held ${st.held}, attended ${st.present}, absent ${st.absent}</p>
      <p><strong>${advice(st, s.required)}</strong></p></article>`;
  }).join('');
  const all = percent(p, h);
  const min = Math.max(...d.subjects.map(s => s.required));
  return `<h2 class="total ${all >= min ? 'ok' : 'low'}">Overall ${all}%</h2><section class="grid">${cards}</section>`;
}

export function day(d, date) {
  const toggle = (r, attrs) => ['present', 'absent', 'cancelled'].map(x =>
    `<button ${attrs} data-status="${x}" aria-pressed="${r?.status === x}">${x}</button>`).join('');
  const slots = daySlots(d, date).map(s => `<li>
    <b>P${s.period} ${esc(sub(d, s.subjectId).name)}</b> ${s.start}-${s.end}
    <div>${toggle(s.record, `data-slot="${s.id}"`)}</div>
    <input data-note="${s.record?.id || ''}" placeholder="Note (medical, duty leave)" value="${esc(s.record?.note)}" ${s.record ? '' : 'disabled'}></li>`);
  const extra = d.records.filter(r => r.date === date && !r.slotId).map(r =>
    `<li><b>${esc(sub(d, r.subjectId).name)}</b> extra class <button data-remove="${r.id}">Remove</button>
    <input data-note="${r.id}" placeholder="Note (medical, duty leave)" value="${esc(r.note)}"></li>`);
  return `<label>Date <input type="date" id="date" value="${date}" max="${today()}"></label>
    <ul class="slots">${slots.concat(extra).join('') || '<li>No classes on this day.</li>'}</ul>
    ${d.subjects.length ? `<select id="extra-sub">${options(d)}</select> <button id="add-extra">Add extra class</button>` : empty}`;
}

export function calendar(d, month) {
  const [y, m] = month.split('-').map(Number);
  let cells = DAYS.map(x => `<strong>${x}</strong>`).join('') + '<span></span>'.repeat(new Date(y, m - 1, 1).getDay());
  for (let n = 1; n <= new Date(y, m, 0).getDate(); n++) {
    const date = iso(new Date(y, m - 1, n));
    const recs = d.records.filter(r => r.date === date);
    const expected = date >= d.start && date <= today() && daySlots(d, date).some(s => !s.record);
    const cls = recs.some(r => r.status === 'absent') ? 'low' : expected ? 'unmarked' : recs.length ? 'ok' : '';
    cells += `<a class="${cls}" href="#today/${date}">${n}</a>`;
  }
  return `<label>Month <input type="month" id="month" value="${month}"></label>
    <div class="calendar">${cells}</div>
    <p class="legend"><span class="ok">No absence</span> <span class="low">Absent</span> <span class="unmarked">Not marked</span></p>`;
}

export function detail(d, id) {
  if (!d.subjects.length) return empty;
  const s = sub(d, id) || d.subjects[0];
  const rows = d.records.filter(r => r.subjectId === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const months = [...new Set(rows.map(r => r.date.slice(0, 7)))].map(m => {
    const st = statsFor({ ...d, records: d.records.filter(r => r.date.startsWith(m)) }, s.id);
    return bar(m, st.pct, s.colour);
  }).join('');
  const misses = {};
  d.records.filter(r => r.status === 'absent' && r.slotId).forEach(r => {
    const t = d.timetable.find(x => x.id === r.slotId);
    if (t) misses[`${DAYS[t.weekday]} period ${t.period}`] = (misses[`${DAYS[t.weekday]} period ${t.period}`] || 0) + 1;
  });
  const worst = Object.entries(misses).sort((a, b) => b[1] - a[1])[0];
  return `<select id="pick">${options(d).replace(`value="${esc(s.id)}"`, '$& selected')}</select>
    <p>${worst ? `Across all subjects, you miss most on ${worst[0]} (${worst[1]} times).` : 'No absences yet.'}</p>
    <h3>Last 4 weeks</h3>${trend(d, s)}<h3>By month</h3>${months}<h3>Full log</h3>${table(rows)}`;
}

// Attendance % after every class in the last 4 weeks: green step = present, red step = absent.
function trend(d, s) {
  const from = new Date();
  from.setDate(from.getDate() - 27);
  const rows = d.records.filter(r => r.subjectId === s.id && (r.status !== 'cancelled' || s.countCancelled))
    .sort((a, b) => a.date.localeCompare(b.date) || a.markedAt - b.markedAt);
  let held = 0, present = 0;
  const points = [];
  rows.forEach(r => {
    held++;
    if (r.status !== 'absent') present++;
    if (r.date >= iso(from)) points.push({ date: r.date, ok: r.status !== 'absent', pct: percent(present, held) });
  });
  if (points.length < 2) return '<p>Mark at least 2 classes to see the graph.</p>';
  const x = i => 30 + i * 280 / (points.length - 1);
  const y = v => 130 - v * 1.15;
  const colour = p => p.ok ? '#39ff14' : '#ff3131';
  const steps = points.slice(1).map((p, i) => {
    const q = points[i];
    return `<polygon points="${x(i)},130 ${x(i)},${y(q.pct)} ${x(i + 1)},${y(p.pct)} ${x(i + 1)},130" fill="${colour(p)}" opacity="0.3"/>
      <line x1="${x(i)}" y1="${y(q.pct)}" x2="${x(i + 1)}" y2="${y(p.pct)}" stroke="${colour(p)}" stroke-width="2"
        stroke-linecap="round" style="filter:drop-shadow(0 0 3px ${colour(p)})"/>`;
  }).join('');
  const across = [0, 25, 50, 75, 100].map(v =>
    `<line x1="30" x2="310" y1="${y(v)}" y2="${y(v)}" stroke="#fff" opacity="0.18"/><text x="15" y="${y(v) + 3}" style="fill:#fff">${v}</text>`).join('');
  const down = Array.from({ length: 15 }, (_, i) =>
    `<line x1="${30 + i * 20}" x2="${30 + i * 20}" y1="15" y2="130" stroke="#fff" opacity="0.1"/>`).join('');
  const last = points.at(-1);
  return `<svg class="trend" viewBox="0 0 320 150" style="background:#000;border-radius:8px;max-width:48rem" role="img" aria-label="Attendance now ${last.pct} percent">
    ${steps}${across}${down}
    <line x1="30" x2="310" y1="${y(s.required)}" y2="${y(s.required)}" stroke="#fff" stroke-dasharray="4 3"/>
    <g style="fill:#fff"><text x="45" y="143">${points[0].date.slice(5)}</text><text x="295" y="143">${last.date.slice(5)}</text></g></svg>
    <p><strong>Now ${last.pct}%</strong>. Green: present. Red: absent. Dashed line: ${s.required}% minimum.</p>`;
}

const table = rows => `<div class="scroll"><table><tr><th>Date</th><th>Status</th><th>Note</th><th>Edit history</th></tr>
  ${rows.map(r => `<tr><td>${r.date}</td><td>${esc(r.status)}</td><td>${esc(r.note)}</td><td>${esc((r.history || []).join(', '))}</td></tr>`).join('')}</table></div>`;

export function settings(d) {
  const field = (name, label, type = 'text', value = '') =>
    `<label>${label}<input name="${name}" type="${type}" value="${value}" required></label>`;
  return `<h2>Semester</h2><label>Start date <input type="date" id="start" value="${d.start}"></label>
  <h2>Subjects</h2><form id="subject-form"><input type="hidden" name="edit">
    ${field('id', 'Code')}${field('name', 'Name')}${field('faculty', 'Faculty')}${field('credits', 'Credits', 'number', 4)}
    ${field('colour', 'Colour', 'color', '#1f4e9d')}
    <label>Minimum %<input name="required" type="number" min="1" max="100" value="75" required></label>
    <label><input name="countCancelled" type="checkbox"> Count cancelled classes as attended</label>
    <button>Save subject</button></form>
  <ul>${d.subjects.map(s => `<li>${esc(s.id)}: ${esc(s.name)} <button data-edit="${esc(s.id)}">Edit</button> <button data-delete="${esc(s.id)}">Delete</button></li>`).join('')}</ul>
  <h2>Timetable</h2><form id="slot-form">
    <label>Subject<select name="subjectId" required>${options(d)}</select></label>
    <label>Day<select name="weekday">${DAYS.map((x, i) => `<option value="${i}">${x}</option>`).join('')}</select></label>
    ${field('period', 'Period', 'number', 1)}${field('start', 'From', 'time')}${field('end', 'To', 'time')}
    <button>Add slot</button></form>
  <ul>${[...d.timetable].sort((a, b) => a.weekday - b.weekday || a.period - b.period).map(t =>
    `<li>${DAYS[t.weekday]} P${t.period} ${esc(sub(d, t.subjectId).name)} <button data-slot-delete="${t.id}">Delete</button></li>`).join('')}</ul>
  <h2>Data</h2><button id="demo">Load demo data</button> <button id="export">Export JSON</button>
  <label>Import JSON <input type="file" id="import" accept=".json"></label>`;
}

export const report = d => d.subjects.map(s => {
  const st = statsFor(d, s.id);
  return `<section><h2>${esc(s.id)}: ${esc(s.name)}</h2><p>Faculty: ${esc(s.faculty)}. Attended ${st.present} of ${st.held} (${st.pct}%). Minimum ${s.required}%.</p>
  ${table(d.records.filter(r => r.subjectId === s.id && r.date >= d.start).sort((a, b) => a.date.localeCompare(b.date)))}</section>`;
}).join('') || '<p>No subjects added yet.</p>';
