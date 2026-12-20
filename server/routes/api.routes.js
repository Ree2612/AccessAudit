import { Router } from 'express';
import { createCrudController } from '../controllers/crud.controller.js';
import { activity, dashboard, riskReport } from '../controllers/dashboard.controller.js';
import Application from '../models/Application.js';
import AccessAssignment from '../models/AccessAssignment.js';
import Employee from '../models/Employee.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import authRoutes from './auth.routes.js';
import { applicationValidators, createCrudRouter, employeeValidators } from './crud.routes.js';
import accessRoutes from './access.routes.js';

const router = Router();
const employeeController = createCrudController({
  Model: Employee,
  entityType: 'employee',
  searchable: ['fullName', 'email', 'employeeId', 'department'],
  filterFields: ['department', 'employmentStatus'],
  removeAction: 'deactivated',
  removeRecord: async (id) => Employee.findByIdAndUpdate(
    id,
    { $set: { employmentStatus: 'inactive' } },
    { new: true, runValidators: true }
  )
});
const applicationController = createCrudController({
  Model: Application,
  entityType: 'application',
  searchable: ['name', 'category', 'owner'],
  filterFields: ['status', 'category'],
  transformList: async (applications) => {
    const counts = await AccessAssignment.aggregate([
      { $match: { status: 'active', application: { $in: applications.map((application) => application._id) } } },
      { $group: { _id: '$application', count: { $sum: 1 } } }
    ]);
    const countByApplication = new Map(counts.map((item) => [String(item._id), item.count]));
    return applications.map((application) => ({
      ...application.toObject(),
      accessCount: countByApplication.get(String(application._id)) ?? 0
    }));
  },
  removeRecord: async (id) => {
    const activeAssignment = await AccessAssignment.exists({ application: id, status: 'active' });
    if (activeAssignment) {
      const error = new Error('Revoke active employee access before deleting this application.');
      error.status = 409;
      throw error;
    }
    return Application.findByIdAndDelete(id);
  }
});

router.use('/auth', authRoutes);
router.use('/employees', createCrudRouter(employeeController, employeeValidators));
router.use('/applications', createCrudRouter(applicationController, applicationValidators));
router.use('/access', accessRoutes);
router.get('/dashboard', authenticate, asyncHandler(dashboard));
router.get('/risks', authenticate, asyncHandler(riskReport));
router.get('/activity', authenticate, asyncHandler(activity));

export default router;
