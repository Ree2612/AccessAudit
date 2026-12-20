import mongoose from 'mongoose';

const accessAssignmentSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
  role: {
    type: String,
    enum: ['Viewer', 'Editor', 'Developer', 'Manager', 'Administrator'],
    required: true
  },
  permissions: [{ type: String, trim: true }],
  status: { type: String, enum: ['active', 'revoked'], default: 'active', index: true },
  assignedAt: { type: Date, default: Date.now },
  lastReviewedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null }
}, { timestamps: true });

accessAssignmentSchema.index({ employee: 1, application: 1, status: 1 });

export default mongoose.model('AccessAssignment', accessAssignmentSchema);
