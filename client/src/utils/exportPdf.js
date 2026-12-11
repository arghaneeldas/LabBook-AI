import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { COLLEGE_NAME, dateTimeOf, slashDate } from './format.js';

const MARGIN = 50;

// jsPDF's built-in fonts only support basic Latin characters
function clean(text = '') {
  return String(text)
    .replace(/\t/g, '    ')
    .replace(/\r/g, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/·/g, '-')
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, '?');
}

// Small helper that writes text top-to-bottom and adds pages when needed
class Writer {
  constructor(doc) {
    this.doc = doc;
    this.W = doc.internal.pageSize.getWidth();
    this.H = doc.internal.pageSize.getHeight();
    this.y = MARGIN;
  }

  get width() {
    return this.W - MARGIN * 2;
  }

  newPage() {
    this.doc.addPage();
    this.y = MARGIN;
  }

  ensure(height) {
    if (this.y + height > this.H - MARGIN) this.newPage();
  }

  text(str, { font = 'times', style = 'normal', size = 11, align = 'left', gap = 6, color = [15, 23, 42] } = {}) {
    const { doc } = this;
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lineH = size * 1.45;
    const lines = doc.splitTextToSize(clean(str), this.width);
    for (const line of lines) {
      this.ensure(lineH);
      const x = align === 'center' ? this.W / 2 : MARGIN;
      doc.text(line, x, this.y + size, { align });
      this.y += lineH;
    }
    this.y += gap;
  }

  labelled(label, body) {
    if (!String(body || '').trim()) return;
    this.text(label, { style: 'bold', size: 12, gap: 2 });
    this.text(body, { size: 11, gap: 10 });
  }

  code(str) {
    this.y += 2;
    this.text(str || ' ', { font: 'courier', size: 9, gap: 12 });
  }

  rule() {
    this.doc.setDrawColor(203, 213, 225);
    this.doc.line(MARGIN, this.y, this.W - MARGIN, this.y);
    this.y += 10;
  }

  header(left, right) {
    const { doc } = this;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(clean(left), MARGIN, this.y + 9);
    doc.text(clean(right), this.W - MARGIN, this.y + 9, { align: 'right' });
    this.y += 16;
    this.rule();
  }

  signatures(student) {
    const { doc } = this;
    // Signatures sit at the bottom of the page; start a new page if the content reaches there
    if (this.y + 40 > this.H - MARGIN) this.newPage();
    const yy = this.H - MARGIN;
    doc.setDrawColor(148, 163, 184);
    doc.line(MARGIN, yy - 12, MARGIN + 200, yy - 12);
    doc.line(this.W - MARGIN - 200, yy - 12, this.W - MARGIN, yy - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(clean(`Student: ${student.name || ''} ${student.rollNo ? `(${student.rollNo})` : ''}`), MARGIN, yy);
    doc.text("Teacher's signature", this.W - MARGIN, yy, { align: 'right' });
    this.y = yy + 10;
  }
}

function verifiedLine(record) {
  if (record.outputSource !== 'executed') return null;
  return `Output verified by LabBook AI - executed ${dateTimeOf(record.verifiedRun?.at)}${record.inLab ? ' - in-lab session' : ''}`;
}

function writeHeading(w, record) {
  w.header(`Exp. No. ${record.expNo}   ${COLLEGE_NAME}`, `Date: ${slashDate(record.labDate)}`);
  w.text(record.title, { style: 'bold', size: 15, align: 'center', gap: 12 });
  w.labelled('Aim:', record.aim);
  w.labelled('Algorithm:', record.algorithm);
}

function bookRecord(w, record) {
  // Left page: output
  w.header(COLLEGE_NAME, `Exp. No. ${record.expNo}`);
  w.text('OUTPUT', { style: 'bold', size: 14, align: 'center', gap: 12 });
  w.code(record.output);
  const note = verifiedLine(record);
  if (note) w.text(note, { font: 'helvetica', size: 9, color: [22, 101, 52] });
  w.signatures(record.student || {});

  // Right page: aim, algorithm, program, result
  w.newPage();
  writeHeading(w, record);
  w.text('Program:', { style: 'bold', size: 12, gap: 2 });
  w.code(record.code);
  w.labelled('Result:', record.result);
}

function singleRecord(w, record) {
  writeHeading(w, record);
  autoTable(w.doc, {
    startY: w.y,
    margin: { left: MARGIN, right: MARGIN },
    head: [['OUTPUT', 'PROGRAM']],
    body: [[clean(record.output), clean(record.code)]],
    theme: 'grid',
    rowPageBreak: 'auto',
    styles: { font: 'courier', fontSize: 8, cellPadding: 6, lineColor: [148, 163, 184], textColor: [15, 23, 42], overflow: 'linebreak' },
    headStyles: { font: 'helvetica', fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [71, 85, 105] },
    columnStyles: { 0: { cellWidth: w.width * 0.4 }, 1: { cellWidth: w.width * 0.6 } },
  });
  w.y = w.doc.lastAutoTable.finalY + 12;
  const note = verifiedLine(record);
  if (note) w.text(note, { font: 'helvetica', size: 9, color: [22, 101, 52] });
  w.labelled('Result:', record.result);
  w.signatures(record.student || {});
}

export function exportPdf(records, { layout = 'book', fileName = 'lab-record.pdf' } = {}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = new Writer(doc);
  records.forEach((record, i) => {
    if (i > 0) w.newPage();
    if (layout === 'single') singleRecord(w, record);
    else bookRecord(w, record);
  });
  doc.save(fileName);
}
