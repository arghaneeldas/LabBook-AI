import { Router } from 'express';
import Classroom from '../models/Classroom.js';
import Record from '../models/Record.js';
import LabSession from '../models/LabSession.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { loadClassroomFor, randomCode, pick, todayStr } from '../utils/helpers.js';
import { bestMatches, FLAG_THRESHOLD } from '../services/similarity.js';

const router = Router();
router.use(requireAuth);

const SUBMITTED = ['submitted', 'approved', 'changes_requested'];

// GET /api/classrooms  – my classes (teacher: classes I teach, student: classes I joined)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const isTeacher = req.user.role === 'teacher';
    const classrooms = await Classroom.find(isTeacher ? { teacher: req.user._id } : { students: req.user._id })
      .populate('teacher', 'name')
      .sort({ createdAt: -1 });

    const ids = classrooms.map((c) => c._id);
    const now = new Date();
    const sessions = await LabSession.find({ classroom: { $in: ids }, startsAt: { $lte: now }, endsAt: { $gte: now } });

    const counts = await Record.aggregate([
      {
        $match: isTeacher
          ? { classroom: { $in: ids }, status: 'submitted' }
          : { classroom: { $in: ids }, student: req.user._id },
      },
      { $group: { _id: { classroom: '$classroom', status: '$status' }, n: { $sum: 1 } } },
    ]);
    const countOf = (id, status) =>
      counts.filter((c) => c._id.classroom.equals(id) && (!status || c._id.status === status)).reduce((s, c) => s + c.n, 0);

    res.json({
      classrooms: classrooms.map((c) => {
        const live = sessions.find((s) => s.classroom.equals(c._id) && s.isOpen(now));
        return {
          id: c._id,
          name: c.name,
          subjectCode: c.subjectCode,
          section: c.section,
          academicYear: c.academicYear,
          teacherName: c.teacher?.name,
          studentCount: c.students.length,
          joinCode: isTeacher ? c.joinCode : undefined,
          liveSession: live
            ? { expNo: live.expNo, title: live.title, endsAt: live.endedEarlyAt || live.endsAt, labDate: live.labDate }
            : null,
          ...(isTeacher
            ? { toReview: countOf(c._id, 'submitted') }
            : { approved: countOf(c._id, 'approved'), records: countOf(c._id) }),
        };
      }),
    });
  })
);

// POST /api/classrooms  (teacher) – create a class
router.post(
  '/',
  requireRole('teacher'),
  asyncHandler(async (req, res) => {
    const data = pick(req.body, ['name', 'subjectCode', 'section', 'academicYear']);
    if (!data.name) throw new HttpError(400, 'Class name is required');

    let joinCode;
    for (let i = 0; i < 10 && !joinCode; i += 1) {
      const code = randomCode(6);
      if (!(await Classroom.exists({ joinCode: code }))) joinCode = code;
    }
    const classroom = await Classroom.create({ ...data, teacher: req.user._id, joinCode });
    res.status(201).json({ classroom });
  })
);

// POST /api/classrooms/join  (student) { joinCode }
router.post(
  '/join',
  requireRole('student'),
  asyncHandler(async (req, res) => {
    const joinCode = String(req.body.joinCode || '').trim().toUpperCase();
    const classroom = await Classroom.findOne({ joinCode });
    if (!classroom) throw new HttpError(404, 'No class found with that code');
    await Classroom.updateOne({ _id: classroom._id }, { $addToSet: { students: req.user._id } });
    res.json({ classroom: { id: classroom._id, name: classroom.name } });
  })
);

// GET /api/classrooms/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user);
    const isTeacher = classroom.teacher.equals(req.user._id);
    await classroom.populate([
      { path: 'teacher', select: 'name' },
      ...(isTeacher ? [{ path: 'students', select: 'name rollNo email', options: { sort: { rollNo: 1 } } }] : []),
    ]);
    res.json({
      classroom: {
        id: classroom._id,
        name: classroom.name,
        subjectCode: classroom.subjectCode,
        section: classroom.section,
        academicYear: classroom.academicYear,
        teacherName: classroom.teacher?.name,
        studentCount: classroom.students.length,
        joinCode: isTeacher ? classroom.joinCode : undefined,
        students: isTeacher ? classroom.students : undefined,
      },
    });
  })
);

// Similarity flags for a set of submitted records (same day)
function flagsFor(records) {
  const matches = bestMatches(records);
  return matches;
}

// GET /api/classrooms/:id/days  (teacher) – lab days with counts + overview stats
router.get(
  '/:id/days',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user, { teacherOnly: true });
    const [records, sessions] = await Promise.all([
      Record.find({ classroom: classroom._id, status: { $in: SUBMITTED } }).select(
        'student labDate expNo title status inLab outputSource code'
      ),
      LabSession.find({ classroom: classroom._id }).select('labDate expNo title'),
    ]);

    const days = new Map();
    const dayOf = (date) => {
      if (!days.has(date)) days.set(date, { date, experiments: new Map(), records: [] });
      return days.get(date);
    };
    sessions.forEach((s) => dayOf(s.labDate).experiments.set(s.expNo, s.title));
    records.forEach((r) => {
      const d = dayOf(r.labDate);
      d.records.push(r);
      if (!d.experiments.has(r.expNo)) d.experiments.set(r.expNo, r.title);
    });

    const result = [...days.values()]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((d) => {
        const matches = flagsFor(d.records);
        const flagged = [...matches.values()].filter((m) => m.score >= FLAG_THRESHOLD).length;
        return {
          date: d.date,
          experiments: [...d.experiments.entries()].map(([expNo, title]) => ({ expNo, title })),
          submitted: d.records.length,
          reviewed: d.records.filter((r) => r.status !== 'submitted').length,
          late: d.records.filter((r) => !r.inLab).length,
          flagged,
        };
      });

    const today = todayStr();
    res.json({
      days: result,
      stats: {
        studentCount: classroom.students.length,
        submittedToday: records.filter((r) => r.labDate === today).length,
        toReview: records.filter((r) => r.status === 'submitted').length,
        verifiedPct: records.length
          ? Math.round((records.filter((r) => r.outputSource === 'executed').length / records.length) * 100)
          : 0,
        flaggedToday: result.find((d) => d.date === today)?.flagged || 0,
      },
    });
  })
);

// GET /api/classrooms/:id/days/:date  (teacher) – every student's submission for one day
router.get(
  '/:id/days/:date',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user, { teacherOnly: true });
    await classroom.populate({ path: 'students', select: 'name rollNo' });
    const { date } = req.params;

    const records = await Record.find({ classroom: classroom._id, labDate: date, status: { $in: SUBMITTED } }).select(
      'student expNo title status inLab outputSource code submittedAt marks maxMarks'
    );
    const matches = flagsFor(records);
    const rollOf = new Map(classroom.students.map((s) => [s._id.toString(), s.rollNo]));

    const rows = classroom.students
      .map((s) => {
        const recs = records.filter((r) => r.student.equals(s._id));
        if (!recs.length) return [{ student: s, record: null }];
        return recs.map((r) => {
          const m = matches.get(r._id.toString());
          return {
            student: s,
            record: {
              id: r._id,
              expNo: r.expNo,
              title: r.title,
              status: r.status,
              inLab: r.inLab,
              outputSource: r.outputSource,
              submittedAt: r.submittedAt,
              marks: r.marks,
              maxMarks: r.maxMarks,
              similarity: m
                ? { score: Math.round(m.score * 100), withRollNo: rollOf.get(m.withStudent.toString()), withRecord: m.withRecord }
                : null,
            },
          };
        });
      })
      .flat()
      .sort((a, b) => String(a.student.rollNo || '').localeCompare(String(b.student.rollNo || '')));

    res.json({ date, flagThreshold: Math.round(FLAG_THRESHOLD * 100), rows });
  })
);

// GET /api/classrooms/:id/marks.csv  (teacher) – marks sheet, opens in Excel
router.get(
  '/:id/marks.csv',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user, { teacherOnly: true });
    await classroom.populate({ path: 'students', select: 'name rollNo', options: { sort: { rollNo: 1 } } });
    const records = await Record.find({ classroom: classroom._id }).select('student expNo status marks');

    const expNos = [...new Set(records.map((r) => r.expNo))].sort((a, b) => a - b);
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [[ 'USN', 'Name', ...expNos.map((n) => `Exp ${n}`), 'Total' ].map(esc).join(',')];

    for (const s of classroom.students) {
      let total = 0;
      const cells = expNos.map((n) => {
        const r = records.find((x) => x.student.equals(s._id) && x.expNo === n);
        if (!r) return '';
        if (r.status === 'approved') {
          total += r.marks || 0;
          return r.marks ?? '';
        }
        return r.status === 'draft' ? '' : r.status.replace('_', ' ');
      });
      lines.push([s.rollNo, s.name, ...cells, total].map(esc).join(','));
    }

    const fileName = `${(classroom.subjectCode || classroom.name).replace(/[^\w-]+/g, '_')}_marks.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(`﻿${lines.join('\r\n')}`);
  })
);

export default router;
