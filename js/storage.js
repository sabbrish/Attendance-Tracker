const KEYS = ['subjects', 'timetable', 'records'];

export function load() {
  const data = { start: localStorage.getItem('att:start') || today() };
  KEYS.forEach(k => {
    try { data[k] = JSON.parse(localStorage.getItem('att:' + k)) || []; }
    catch { data[k] = []; }
  });
  return data;
}

export function save(data) {
  KEYS.forEach(k => localStorage.setItem('att:' + k, JSON.stringify(data[k])));
  localStorage.setItem('att:start', data.start);
}

export const iso = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
