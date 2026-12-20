import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createAssignment,
  createRequest,
  createReviews,
  decideRequest,
  decideReview,
  listAssignments,
  listRequests,
  listReviews,
  revokeAssignment,
  updateAssignment
} from '../controllers/access.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const roles = ['Viewer', 'Editor', 'Developer', 'Manager', 'Administrator'];

router.use(authenticate);
router.get('/assignments', asyncHandler(listAssignments));
router.post('/assignments', authorize('admin'), [
  body('employee').isMongoId(),
  body('application').isMongoId(),
  body('role').isIn(roles),
  body('permissions').optional().isArray({ max: 100 }),
  body('permissions.*').optional().isString().trim().isLength({ max: 120 })
], validate, asyncHandler(createAssignment));
router.put('/assignments/:id', authorize('admin'), [
  param('id').isMongoId(),
  body('role').optional().isIn(roles),
  body('permissions').optional().isArray({ max: 100 }),
  body('permissions.*').optional().isString().trim().isLength({ max: 120 })
], validate, asyncHandler(updateAssignment));
router.delete('/assignments/:id', authorize('admin'), [
  param('id').isMongoId()
], validate, asyncHandler(revokeAssignment));

router.get('/requests', asyncHandler(listRequests));
router.post('/requests', [
  body('employee').isMongoId(),
  body('application').isMongoId(),
  body('requestedRole').isIn(roles),
  body('permissions').optional().isArray({ max: 100 }),
  body('permissions.*').optional().isString().trim().isLength({ max: 120 }),
  body('reason').trim().notEmpty().isLength({ max: 1000 })
], validate, asyncHandler(createRequest));
router.patch('/requests/:id/decision', authorize('admin', 'reviewer'), [
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  body('comment').optional().isString().trim().isLength({ max: 1000 })
], validate, asyncHandler(decideRequest));

router.get('/reviews', asyncHandler(listReviews));
router.post('/reviews', authorize('admin'), [
  body('assignmentIds').isArray({ min: 1, max: 500 }),
  body('assignmentIds.*').isMongoId(),
  body('dueAt').optional().isISO8601().toDate()
], validate, asyncHandler(createReviews));
router.patch('/reviews/:id/decision', authorize('admin', 'reviewer'), [
  param('id').isMongoId(),
  body('decision').isIn(['approved', 'rejected']),
  body('comment').optional().isString().trim().isLength({ max: 1000 })
], validate, asyncHandler(decideReview));

export default router;
