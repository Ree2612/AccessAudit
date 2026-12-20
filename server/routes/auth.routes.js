import { Router } from 'express';
import { body } from 'express-validator';
import { login, logout, profile, register, updateProfile } from '../controllers/auth.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/register', optionalAuthenticate, [
  body('name').trim().notEmpty().isLength({ max: 120 }),
  body('email').trim().isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 10, max: 128 })
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72),
  body('role').optional().isIn(['admin', 'reviewer', 'user'])
], validate, asyncHandler(register));

router.post('/login', [
  body('email').trim().isEmail().normalizeEmail(),
  body('password').isString().notEmpty()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
], validate, asyncHandler(login));

router.post('/logout', authenticate, asyncHandler(logout));
router.get('/me', authenticate, asyncHandler(profile));
router.patch('/me', authenticate, [
  body('name').trim().notEmpty().isLength({ max: 120 })
], validate, asyncHandler(updateProfile));

export default router;
