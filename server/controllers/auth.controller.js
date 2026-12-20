import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { recordActivity } from '../services/activity.service.js';

function tokenFor(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

export async function register(request, response) {
  const { name, email, password } = request.body;
  const adminExists = await User.exists({ role: 'admin' });
  const role = !adminExists
    ? 'admin'
    : request.user?.role === 'admin'
      ? (request.body.role ?? 'reviewer')
      : 'user';

  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role
  });
  await recordActivity({
    actor: user._id,
    action: 'user.registered',
    entityType: 'user',
    entityId: user._id,
    description: `${user.name} registered as a ${user.role}.`
  });
  response.status(201).json({
    success: true,
    data: { token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } }
  });
}

export async function login(request, response) {
  const user = await User.findOne({ email: request.body.email }).select('+passwordHash');
  const matches = user && await bcrypt.compare(request.body.password, user.passwordHash);
  if (!matches || !user.active) {
    response.status(401).json({ success: false, error: { message: 'Email or password is incorrect.' } });
    return;
  }

  await recordActivity({
    actor: user._id,
    action: 'user.login',
    entityType: 'user',
    entityId: user._id,
    description: `${user.name} signed in.`
  });
  response.json({
    success: true,
    data: { token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } }
  });
}

export async function logout(request, response) {
  await recordActivity({
    actor: request.user._id,
    action: 'user.logout',
    entityType: 'user',
    entityId: request.user._id,
    description: `${request.user.name} signed out.`
  });
  response.json({ success: true, data: { message: 'Signed out.' } });
}

export async function profile(request, response) {
  response.json({
    success: true,
    data: { id: request.user.id, name: request.user.name, email: request.user.email, role: request.user.role }
  });
}

export async function updateProfile(request, response) {
  const user = await User.findByIdAndUpdate(
    request.user._id,
    { $set: { name: request.body.name } },
    { new: true, runValidators: true }
  );
  response.json({
    success: true,
    data: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}
