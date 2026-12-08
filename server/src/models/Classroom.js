import mongoose from 'mongoose';

// One classroom = one lab course for one section, e.g. "Data Structures Lab - CSE A"
const classroomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // "Data Structures Lab"
    subjectCode: { type: String, trim: true }, // "CS301L"
    section: { type: String, trim: true }, // "CSE-A"
    academicYear: { type: String, trim: true }, // "2026-27"
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    joinCode: { type: String, required: true, unique: true, uppercase: true },
  },
  { timestamps: true }
);

export default mongoose.model('Classroom', classroomSchema);
