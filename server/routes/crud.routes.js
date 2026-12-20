import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const employeeFields = [
  body('employeeId').optional().trim().notEmpty(),
  body('fullName').optional().trim().notEmpty().isLength({ max: 160 }),
  body('email').optional().trim().isEmail().normalizeEmail(),
  body('department').optional().trim().notEmpty(),
  body('jobTitle').optional().trim().notEmpty(),
  body('employmentStatus').optional().isIn(['active', 'inactive', 'on_leave', 'terminated']),
  body('dateOfJoining').optional().isISO8601().toDate()
];

const applicationFields = [
  body('name').optional().trim().notEmpty().isLength({ max: 160 }),
  body('description').optional().isString().isLength({ max: 1000 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('owner').optional().trim().isLength({ max: 160 }),
  body('status').optional().isIn(['active', 'inactive'])
];

export function createCrudRouter(controller, { fields, requiredFields }) {
  const router = Router();
  router.use(authenticate);
  router.get('/', asyncHandler(controller.list));
  router.post('/', authorize('admin'), [
    ...requiredFields,
    ...fields
  ], validate, asyncHandler(controller.create));
  router.get('/:id', [param('id').isMongoId()], validate, asyncHandler(controller.get));
  router.put('/:id', authorize('admin'), [
    param('id').isMongoId(),
    ...fields
  ], validate, asyncHandler(controller.update));
  router.delete('/:id', authorize('admin'), [
    param('id').isMongoId()
  ], validate, asyncHandler(controller.remove));
  return router;
}

export const employeeValidators = {
  fields: employeeFields,
  requiredFields: [
    body('employeeId').trim().notEmpty(),
    body('fullName').trim().notEmpty().isLength({ max: 160 }),
    body('email').trim().isEmail().normalizeEmail(),
    body('department').trim().notEmpty(),
    body('jobTitle').trim().notEmpty(),
    body('dateOfJoining').isISO8601().toDate()
  ]
};

export const applicationValidators = {
  fields: applicationFields,
  requiredFields: [body('name').trim().notEmpty().isLength({ max: 160 })]
};
