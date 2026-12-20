import mongoose from 'mongoose';

const accessRequestSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
  requestedRole: {
    type: String,
    enum: ['Viewer', 'Editor', 'Developer', 'Manager', 'Administrator'],
    required: true
  },
  permissions: [{ type: String, trim: true }],
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewerComment: { type: String, trim: true, maxlength: 1000, default: '' },
  decidedAt: { type: Date, default: null }
}, { timestamps: true });

accessRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('AccessRequest', accessRequestSchema);
