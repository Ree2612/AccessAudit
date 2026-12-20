import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: 'Other' },
  owner: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

applicationSchema.index({ status: 1, name: 1 });

export default mongoose.model('Application', applicationSchema);
