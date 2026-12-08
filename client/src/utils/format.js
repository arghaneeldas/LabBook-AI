export const COLLEGE_NAME = import.meta.env.VITE_COLLEGE_NAME || 'Your College Name';

export const LANGUAGES = [
  { id: 'c', label: 'C', monaco: 'c', ext: 'c' },
  { id: 'cpp', label: 'C++', monaco: 'cpp', ext: 'cpp' },
  { id: 'java', label: 'Java (class Main)', monaco: 'java', ext: 'java' },
  { id: 'python', label: 'Python 3', monaco: 'python', ext: 'py' },
  { id: 'javascript', label: 'JavaScript (Node)', monaco: 'javascript', ext: 'js' },
];

export const languageLabel = (id) => LANGUAGES.find((l) => l.id === id)?.label || id;

// "2026-11-27" -> "Fri, 27 Nov"
export function niceDate(ymd, opts = { weekday: 'short', day: '2-digit', month: 'short' }) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', opts);
}

// "2026-11-27" -> "27/11/2026"
export function slashDate(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

export function timeOf(dateLike) {
  if (!dateLike) return '';
  return new Date(dateLike).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function dateTimeOf(dateLike) {
  if (!dateLike) return '';
  return new Date(dateLike).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function todayYmd() {
  return new Date().toLocaleDateString('en-CA');
}

export function initials(name = '') {
  return name
    .replace(/^(prof|dr|mr|ms|mrs)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export const STATUS = {
  draft: { label: 'Draft', tone: 'gray' },
  submitted: { label: 'To review', tone: 'indigo' },
  approved: { label: 'Approved', tone: 'green' },
  changes_requested: { label: 'Needs changes', tone: 'red' },
};

export function fileSafe(text) {
  return String(text || 'record').replace(/[^\w-]+/g, '_').replace(/_+/g, '_').slice(0, 60);
}
