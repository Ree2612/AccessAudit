import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function authenticate(request, response, next) {
  const token = request.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    response.status(401).json({ success: false, error: { message: 'Authentication required.' } });
    return;
  }

  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be configured with at least 32 characters.');
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id name email role active');
    if (!user || !user.active) {
      response.status(401).json({ success: false, error: { message: 'Authentication required.' } });
      return;
    }

    request.user = user;
    next();
  } catch (error) {
    if (error.message.startsWith('JWT_SECRET must be configured')) return next(error);
    response.status(401).json({ success: false, error: { message: 'Invalid or expired token.' } });
  }
}

export function optionalAuthenticate(request, response, next) {
  if (!request.get('authorization')) {
    next();
    return;
  }
  authenticate(request, response, next);
}

export function authorize(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      response.status(403).json({ success: false, error: { message: 'Insufficient permissions.' } });
      return;
    }
    next();
  };
}
