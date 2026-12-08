import mongoose from 'mongoose';

// A teacher opens a session during lab hours. Students who submit with its
// code while it is open get "In-lab"; later submissions are marked "Late".
const labSessionSchema = new mongoose.Schema(
  {
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true, index: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    labDate: { type: String, required: true }, // YYYY-MM-DD
    expNo: { type: Number, required: true, min: 1 },
    title: { type: String, trim: true, default: '' },
    code: { type: String, required: true, uppercase: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    endedEarlyAt: Date,
  },
  { timestamps: true }
);

labSessionSchema.methods.isOpen = function isOpen(now = new Date()) {
  const end = this.endedEarlyAt && this.endedEarlyAt < this.endsAt ? this.endedEarlyAt : this.endsAt;
  return now >= this.startsAt && now <= end;
};

export default mongoose.model('LabSession', labSessionSchema);
