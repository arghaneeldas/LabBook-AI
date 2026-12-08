import { STATUS } from '../utils/format.js';

export function StatusBadge({ status, marks, maxMarks, studentView = false }) {
  const s = STATUS[status] || { label: status, tone: 'gray' };
  let label = s.label;
  if (studentView && status === 'submitted') label = 'Submitted';
  if (status === 'approved' && marks != null) label = `Approved · ${marks}/${maxMarks || 10}`;
  return <span className={`badge ${s.tone}`}>{label}</span>;
}

export function OutputBadge({ source }) {
  return source === 'executed' ? <span className="badge green">Verified</span> : <span className="badge amber">Manual</span>;
}

export function SessionBadge({ inLab }) {
  return inLab ? <span className="badge green">In-lab</span> : <span className="badge amber">Late</span>;
}
