import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveBlob } from '../api.js';
import { COLLEGE_NAME, dateTimeOf, slashDate } from './format.js';

const SERIF = 'Times New Roman';
const MONO = 'Courier New';

// docx sizes are in half-points: 22 = 11pt
const text = (t, opts = {}) => new TextRun({ text: t, font: SERIF, size: 22, ...opts });

function lines(str, opts) {
  const parts = String(str || '').replace(/\t/g, '    ').replace(/\r/g, '').split('\n');
  return parts.map((line, i) => new TextRun({ text: line, break: i ? 1 : 0, ...opts }));
}

const mono = (str) => new Paragraph({ children: lines(str, { font: MONO, size: 18 }), spacing: { after: 160 } });

function header(left, right) {
  return new Paragraph({
    children: [text(left, { size: 18, color: '64748B' }), text(`\t${right}`, { size: 18, color: '64748B' })],
    tabStops: [{ type: 'right', position: 9000 }],
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 } },
    spacing: { after: 200 },
  });
}

const centered = (t, size = 30) =>
  new Paragraph({ alignment: AlignmentType.CENTER, children: [text(t, { bold: true, size })], spacing: { after: 200 } });

function labelled(label, body) {
  if (!String(body || '').trim()) return [];
  return [
    new Paragraph({ children: [text(label, { bold: true })], spacing: { after: 40 } }),
    new Paragraph({ children: lines(body, { font: SERIF, size: 22 }), spacing: { after: 160 } }),
  ];
}

function verified(record) {
  if (record.outputSource !== 'executed') return [];
  return [
    new Paragraph({
      children: [
        text(`✓ Output verified by LabBook AI · executed ${dateTimeOf(record.verifiedRun?.at)}${record.inLab ? ' · in-lab session' : ''}`, {
          size: 18,
          color: '166534',
        }),
      ],
      spacing: { after: 200 },
    }),
  ];
}

function signatures(student = {}) {
  return new Paragraph({
    children: [
      text(`Student: ${student.name || ''} ${student.rollNo ? `(${student.rollNo})` : ''}`, { size: 18 }),
      text("\tTeacher's signature", { size: 18 }),
    ],
    tabStops: [{ type: 'right', position: 9000 }],
    spacing: { before: 600 },
  });
}

const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

function heading(record) {
  return [
    header(`Exp. No. ${record.expNo}   ${COLLEGE_NAME}`, `Date: ${slashDate(record.labDate)}`),
    centered(record.title || ''),
    ...labelled('Aim:', record.aim),
    ...labelled('Algorithm:', record.algorithm),
  ];
}

function bookRecord(record) {
  return [
    header(COLLEGE_NAME, `Exp. No. ${record.expNo}`),
    centered('OUTPUT', 26),
    mono(record.output),
    ...verified(record),
    signatures(record.student),
    pageBreak(),
    ...heading(record),
    new Paragraph({ children: [text('Program:', { bold: true })], spacing: { after: 40 } }),
    mono(record.code),
    ...labelled('Result:', record.result),
  ];
}

function cell(label, body, width) {
  return new TableCell({
    width: { size: width, type: WidthType.PERCENTAGE },
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    children: [
      new Paragraph({ children: [text(label, { bold: true, size: 16, color: '64748B' })], spacing: { after: 80 } }),
      new Paragraph({ children: lines(body, { font: MONO, size: 16 }) }),
    ],
  });
}

function singleRecord(record) {
  return [
    ...heading(record),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: [cell('OUTPUT', record.output, 40), cell('PROGRAM', record.code, 60)] })],
    }),
    new Paragraph({ text: '', spacing: { after: 120 } }),
    ...verified(record),
    ...labelled('Result:', record.result),
    signatures(record.student),
  ];
}

export async function exportDocx(records, { layout = 'book', fileName = 'lab-record.docx' } = {}) {
  const children = [];
  records.forEach((record, i) => {
    if (i > 0) children.push(pageBreak());
    children.push(...(layout === 'single' ? singleRecord(record) : bookRecord(record)));
  });

  const doc = new Document({
    creator: 'LabBook AI',
    title: 'Lab record',
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children }],
  });
  saveBlob(await Packer.toBlob(doc), fileName);
}
