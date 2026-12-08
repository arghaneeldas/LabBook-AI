import { Router } from 'express';
import mongoose from 'mongoose';
import Record from '../models/Record.js';
import Classroom from '../models/Classroom.js';
import LabSession from '../models/LabSession.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { isTeacherOf, loadClassroomFor, pick, sha256, todayStr } from '../utils/helpers.js';
import { currentSession } from './sessions.js';

const router = Router();
router.use(requireAuth);

const EDITABLE = ['draft', 'changes_requested'];
const LIST_FIELDS = 'classroom labDate expNo title status inLab outputSource marks maxMarks submittedAt updatedAt';

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid id');
}

// Loads a record the user may see: its student, or the teacher of its class
async function loadRecordFor(id, user) {
  checkId(id);
  const record = await Record.findById(id)
    .populate('student', 'name rollNo')
    .populate({ path: 'classroom', select: 'name subjectCode section teacher', populate: { path: 'teacher', select: 'name' } })
    .populate('session', 'labDate startsAt endsAt endedEarlyAt');
  if (!record) throw new HttpError(404, 'Record not found');
  const isOwner = record.student._id.equals(user._id);
  const isTeacher = record.classroom.teacher._id.equals(user._id);
  if (!isOwner && !isTeacher) throw new HttpError(403, 'You cannot open this record');
  return { record, isOwner, isTeacher };
}

// GET /api/records/mine?classroom=<id>  (student)
router.get(
  '/mine',
  requireRole('student'),
  asyncHandler(async (req, res) => {
    const filter = { student: req.user._id };
    if (req.query.classroom) {
      checkId(req.query.classroom);
      filter.classroom = req.query.classroom;
    }
    const records = await Record.find(filter)
      .select(LIST_FIELDS)
      .populate('classroom', 'name subjectCode')
      .sort({ labDate: -1, expNo: -1 })
      .limit(200);
    res.json({ records });
  })
);

// GET /api/records/book?classroom=<id>  (student) – all submitted records, for the full record book PDF
router.get(
  '/book',
  requireRole('student'),
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.query.classroom, req.user);
    const records = await Record.find({
      student: req.user._id,
      classroom: classroom._id,
      status: { $in: ['submitted', 'approved', 'changes_requested'] },
    })
      .populate('student', 'name rollNo')
      .populate('classroom', 'name subjectCode section')
      .sort({ expNo: 1 });
    res.json({ records });
  })
);

// POST /api/records  (student) – start a new record
router.post(
  '/',
  requireRole('student'),
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.body.classroom, req.user);
    const session = await currentSession(classroom._id);

    const expNo = Number(req.body.expNo || session?.expNo);
    if (!Number.isInteger(expNo) || expNo < 1) throw new HttpError(400, 'Enter the experiment number');

    const existing = await Record.findOne({ student: req.user._id, classroom: classroom._id, expNo });
    if (existing) {
      throw new HttpError(409, `You already have a record for experiment ${expNo}. Open it from your records list.`);
    }

    const record = await Record.create({
      student: req.user._id,
      classroom: classroom._id,
      expNo,
      title: req.body.title || (session && session.expNo === expNo ? session.title : ''),
      labDate: session?.labDate || todayStr(),
      language: req.body.language || 'c',
    });
    res.status(201).json({ record });
  })
);

// POST /api/records/bulk-approve  (teacher) { ids: [], marks }
router.post(
  '/bulk-approve',
  requireRole('teacher'),
  asyncHandler(async (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.filter((id) => mongoose.isValidObjectId(id)) : [];
    if (!ids.length) throw new HttpError(400, 'Select at least one record');
    const marks = Number(req.body.marks);
    if (!Number.isFinite(marks) || marks < 0) throw new HttpError(400, 'Enter marks for the selected records');

    const myClasses = await Classroom.find({ teacher: req.user._id }).distinct('_id');
    const records = await Record.find({ _id: { $in: ids }, classroom: { $in: myClasses }, status: 'submitted' });

    for (const r of records) {
      if (marks > r.maxMarks) throw new HttpError(400, `Marks can't be more than ${r.maxMarks}`);
      r.status = 'approved';
      r.marks = marks;
      r.reviewedAt = new Date();
      r.reviewedBy = req.user._id;
      await r.save();
    }
    res.json({ approved: records.length });
  })
);

// GET /api/records/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { record, isOwner, isTeacher } = await loadRecordFor(req.params.id, req.user);
    res.json({ record, canEdit: isOwner && EDITABLE.includes(record.status), canReview: isTeacher });
  })
);

// PUT /api/records/:id  (student, while draft or changes requested)
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const record = await Record.findById(req.params.id);
    if (!record || !record.student.equals(req.user._id)) throw new HttpError(404, 'Record not found');
    if (!EDITABLE.includes(record.status)) throw new HttpError(400, 'This record is submitted and can no longer be edited');

    const updates = pick(req.body, ['labDate', 'expNo', 'title', 'aim', 'algorithm', 'language', 'code', 'stdin', 'output', 'result']);
    if (updates.expNo !== undefined) updates.expNo = Number(updates.expNo);
    Object.assign(record, updates);

    // The output stays "Verified" only if code, input and output still match the last real run
    if (record.outputSource === 'executed') {
      const v = record.verifiedRun || {};
      const codeChanged = sha256(record.code) !== v.codeHash || sha256(record.stdin) !== v.stdinHash;
      const outputEdited = updates.output !== undefined && record.isModified('output');
      if (codeChanged || outputEdited) record.outputSource = 'manual';
    }

    await record.save();
    res.json({ record: { ...record.toObject(), student: undefined } });
  })
);

// POST /api/records/:id/submit  { sessionCode }  (student)
router.post(
  '/:id/submit',
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const record = await Record.findById(req.params.id);
    if (!record || !record.student.equals(req.user._id)) throw new HttpError(404, 'Record not found');
    if (!EDITABLE.includes(record.status)) throw new HttpError(400, 'Already submitted');

    const missing = ['title', 'aim', 'code', 'output', 'result'].filter((f) => !String(record[f] || '').trim());
    if (missing.length) throw new HttpError(400, `Please fill in: ${missing.join(', ')}`);

    const sessionCode = String(req.body.sessionCode || '').trim().toUpperCase();
    let inLab = false;
    let session = null;
    if (sessionCode) {
      session = await LabSession.findOne({ classroom: record.classroom, code: sessionCode }).sort({ startsAt: -1 });
      if (!session || !session.isOpen()) throw new HttpError(400, 'Lab session code is wrong or the session has ended');
      inLab = true;
    }

    record.status = 'submitted';
    record.submittedAt = new Date();
    record.inLab = inLab;
    record.session = session?._id;
    if (session) record.labDate = session.labDate;
    await record.save();
    res.json({ record });
  })
);

// POST /api/records/:id/review  (teacher) { action: 'approve' | 'changes', marks, feedback }
router.post(
  '/:id/review',
  requireRole('teacher'),
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const record = await Record.findById(req.params.id).populate('classroom', 'teacher');
    if (!record) throw new HttpError(404, 'Record not found');
    if (!isTeacherOf(record.classroom, req.user)) throw new HttpError(403, 'Not your class');
    if (record.status === 'draft') throw new HttpError(400, 'This record has not been submitted yet');

    const { action, feedback = '' } = req.body;
    if (action === 'approve') {
      const marks = Number(req.body.marks);
      if (!Number.isFinite(marks) || marks < 0 || marks > record.maxMarks) {
        throw new HttpError(400, `Marks must be between 0 and ${record.maxMarks}`);
      }
      record.status = 'approved';
      record.marks = marks;
    } else if (action === 'changes') {
      if (!String(feedback).trim()) throw new HttpError(400, 'Tell the student what to change');
      record.status = 'changes_requested';
    } else {
      throw new HttpError(400, 'Unknown action');
    }
    record.feedback = feedback;
    record.reviewedAt = new Date();
    record.reviewedBy = req.user._id;
    await record.save();
    res.json({ record: { id: record._id, status: record.status, marks: record.marks, feedback: record.feedback } });
  })
);

export default router;
