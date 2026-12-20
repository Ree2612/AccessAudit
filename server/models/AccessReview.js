import mongoose from 'mongoose';

const accessReviewSchema = new mongoose.Schema({
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'AccessAssignment', required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
  dueAt: { type: Date, default: null },
  reviewedAt: { type: Date, default: null }
}, { timestamps: true });

accessReviewSchema.index({ status: 1, dueAt: 1 });

export default mongoose.model('AccessReview', accessReviewSchema);
