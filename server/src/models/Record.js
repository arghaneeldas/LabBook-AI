import mongoose from 'mongoose';

// One record = one experiment written by one student (one page-pair in the record book)
const recordSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true, index: true },

    labDate: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    expNo: { type: Number, required: [true, 'Experiment number is required'], min: 1 },
    title: { type: String, trim: true, default: '' },

    aim: { type: String, default: '' },
    algorithm: { type: String, default: '' },
    language: { type: String, enum: ['c', 'cpp', 'java', 'python', 'javascript'], default: 'c' },
    code: { type: String, default: '' },
    stdin: { type: String, default: '' },
    output: { type: String, default: '' },
    result: { type: String, default: '' },

    // 'executed' = output came from a real run on the server (Verified)
    // 'manual'   = typed by the student, or code changed after the last run
    outputSource: { type: String, enum: ['executed', 'manual'], default: 'manual' },
    verifiedRun: {
      at: Date,
      codeHash: String,
      stdinHash: String,
      timeSec: Number,
      status: String,
    },

    status: {
      type: String,
      enum: ['draft', 'submitted', 'approved', 'changes_requested'],
      default: 'draft',
      index: true,
    },
    submittedAt: Date,
    // true when submitted with a valid, open lab-session code
    inLab: { type: Boolean, default: false },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'LabSession' },

    marks: { type: Number, min: 0, max: 100 },
    maxMarks: { type: Number, default: 10 },
    feedback: { type: String, default: '' },
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// A student can't have two records for the same experiment in one class
recordSchema.index({ student: 1, classroom: 1, expNo: 1 }, { unique: true });
recordSchema.index({ classroom: 1, labDate: 1 });

export default mongoose.model('Record', recordSchema);
