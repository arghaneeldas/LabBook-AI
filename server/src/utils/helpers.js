import crypto from 'crypto';
import Classroom from '../models/Classroom.js';
import { HttpError } from './httpError.js';

const TIME_ZONE = process.env.TIME_ZONE || 'Asia/Kolkata';

// Today's date as YYYY-MM-DD in the college's time zone
export function todayStr(date = new Date()) {
  return date.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

// Short code without confusing characters (no 0/O, 1/I)
export function randomCode(length = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) out += chars[crypto.randomInt(chars.length)];
  return out;
}

export function sha256(text = '') {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export function isTeacherOf(classroom, user) {
  return classroom.teacher.toString() === user._id.toString();
}

export function isStudentOf(classroom, user) {
  return classroom.students.some((s) => (s._id || s).toString() === user._id.toString());
}

// Loads a classroom and checks the user belongs to it (as its teacher or a student)
export async function loadClassroomFor(id, user, { teacherOnly = false } = {}) {
  if (!id || !/^[a-f\d]{24}$/i.test(String(id))) throw new HttpError(400, 'Invalid class id');
  const classroom = await Classroom.findById(id);
  if (!classroom) throw new HttpError(404, 'Class not found');
  const teacher = isTeacherOf(classroom, user);
  if (teacherOnly && !teacher) throw new HttpError(403, 'Only the class teacher can do this');
  if (!teacher && !isStudentOf(classroom, user)) throw new HttpError(403, 'You are not in this class');
  return classroom;
}

// Only copy allowed keys from the request body
export function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}
