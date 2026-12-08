import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

const router = Router();

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, role, rollNo, department, teacherCode } = req.body;

    if (!['student', 'teacher'].includes(role)) throw new HttpError(400, 'Choose student or teacher');
    if (!password || password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

    if (role === 'teacher') {
      if (!process.env.TEACHER_INVITE_CODE || teacherCode !== process.env.TEACHER_INVITE_CODE) {
        throw new HttpError(403, 'Invalid teacher invite code');
      }
    } else if (!rollNo) {
      throw new HttpError(400, 'USN is required for students');
    }

    const exists = await User.findOne({
      $or: [{ email: String(email || '').toLowerCase() }, ...(rollNo ? [{ rollNo: String(rollNo).toUpperCase() }] : [])],
    });
    if (exists) throw new HttpError(409, 'An account with this email or USN already exists');

    const user = await User.create({
      name,
      email,
      password,
      role,
      rollNo: role === 'student' ? rollNo : undefined,
      department,
    });

    res.status(201).json({ token: signToken(user), user: user.toPublic() });
  })
);

// POST /api/auth/login  { identifier: email or USN, password }
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const identifier = String(req.body.identifier || '').trim();
    const { password } = req.body;
    if (!identifier || !password) throw new HttpError(400, 'Enter your USN/email and password');

    const user = await User.findOne(
      identifier.includes('@') ? { email: identifier.toLowerCase() } : { rollNo: identifier.toUpperCase() }
    ).select('+password');

    if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Wrong USN/email or password');

    res.json({ token: signToken(user), user: user.toPublic() });
  })
);

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => res.json({ user: req.user.toPublic() }));

export default router;
