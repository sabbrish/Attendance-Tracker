// present and extra count as attended. Cancelled is ignored unless the subject counts it.
export function statsFor(data, subjectId, from = '') {
  const subject = data.subjects.find(s => s.id === subjectId);
  const rows = data.records.filter(r => r.subjectId === subjectId && r.date >= from &&
    (r.status !== 'cancelled' || subject.countCancelled));
  const present = rows.filter(r => r.status !== 'absent').length;
  const held = rows.length;
  return { present, held, absent: held - present, pct: percent(present, held) };
}

export const percent = (p, h) => h ? +(p / h * 100).toFixed(1) : 100;

// present / (held + m) >= req/100  =>  m <= present*100/req - held
export const canMiss = (present, held, req) =>
  Math.max(0, Math.floor(present * 100 / req - held));

// (present + n) / (held + n) >= req/100  =>  n >= (req*held - 100*present) / (100 - req)
export function mustAttend(present, held, req) {
  if (present * 100 >= req * held) return 0;
  if (req >= 100) return Infinity;
  return Math.ceil((req * held - 100 * present) / (100 - req));
}

export function advice({ present, held }, req) {
  const need = mustAttend(present, held, req);
  if (need === Infinity) return '100% can no longer be reached';
  if (need) return `You must attend the next ${need} classes`;
  return `You can miss ${canMiss(present, held, req)} more classes`;
}

const weekdayOf = date => new Date(date + 'T12:00:00Z').getUTCDay();

export function daySlots(data, date) {
  return data.timetable.filter(s => s.weekday === weekdayOf(date))
    .sort((a, b) => a.period - b.period)
    .map(s => ({ ...s, record: data.records.find(r => r.date === date && r.slotId === s.id) }));
}

export const clashes = (timetable, slot) => timetable.find(s => s.weekday === slot.weekday &&
  (s.period === slot.period || (slot.start < s.end && s.start < slot.end)));
