import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  fullName: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  department: { type: String, required: true, trim: true },
  jobTitle: { type: String, required: true, trim: true },
  employmentStatus: {
    type: String,
    enum: ['active', 'inactive', 'on_leave', 'terminated'],
    default: 'active'
  },
  dateOfJoining: { type: Date, required: true }
}, { timestamps: true });

employeeSchema.index({ department: 1, employmentStatus: 1 });
employeeSchema.index({ fullName: 'text', email: 'text', employeeId: 'text' });

export default mongoose.model('Employee', employeeSchema);
