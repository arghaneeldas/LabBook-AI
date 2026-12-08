import { Router } from 'express';
import LabSession from '../models/LabSession.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { loadClassroomFor, randomCode, todayStr } from '../utils/helpers.js';

// Lab sessions: /api/classrooms/:id/session
const router = Router();
router.use(requireAuth);

async function currentSession(classroomId) {
  const now = new Date();
  const candidates = await LabSession.find({ classroom: classroomId, startsAt: { $lte: now }, endsAt: { $gte: now } }).sort({
    startsAt: -1,
  });
  return candidates.find((s) => s.isOpen(now)) || null;
}

function view(session, { withCode }) {
  if (!session) return null;
  return {
    id: session._id,
    labDate: session.labDate,
    expNo: session.expNo,
    title: session.title,
    startsAt: session.startsAt,
    endsAt: session.endedEarlyAt || session.endsAt,
    code: withCode ? session.code : undefined,
  };
}

// GET – the open session (students don't see the code; the teacher tells it in the lab)
router.get(
  '/:id/session',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user);
    const session = await currentSession(classroom._id);
    res.json({ session: view(session, { withCode: classroom.teacher.equals(req.user._id) }) });
  })
);

// POST – teacher starts a session { expNo, title, durationMinutes }
router.post(
  '/:id/session',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user, { teacherOnly: true });
    const expNo = Number(req.body.expNo);
    if (!Number.isInteger(expNo) || expNo < 1) throw new HttpError(400, 'Enter the experiment number');
    const minutes = Math.min(Math.max(Number(req.body.durationMinutes) || 180, 15), 600);

    const open = await currentSession(classroom._id);
    if (open) {
      open.endedEarlyAt = new Date();
      await open.save();
    }

    const now = new Date();
    const session = await LabSession.create({
      classroom: classroom._id,
      teacher: req.user._id,
      labDate: todayStr(now),
      expNo,
      title: String(req.body.title || '').trim(),
      code: randomCode(4),
      startsAt: now,
      endsAt: new Date(now.getTime() + minutes * 60 * 1000),
    });
    res.status(201).json({ session: view(session, { withCode: true }) });
  })
);

// POST /end – teacher closes the session early
router.post(
  '/:id/session/end',
  asyncHandler(async (req, res) => {
    const classroom = await loadClassroomFor(req.params.id, req.user, { teacherOnly: true });
    const session = await currentSession(classroom._id);
    if (!session) throw new HttpError(404, 'No lab session is open');
    session.endedEarlyAt = new Date();
    await session.save();
    res.json({ ok: true });
  })
);

export { currentSession };
export default router;
