import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../app.js';
import AccessAssignment from '../models/AccessAssignment.js';
import AccessRequest from '../models/AccessRequest.js';
import AccessReview from '../models/AccessReview.js';
import ActivityLog from '../models/ActivityLog.js';
import Application from '../models/Application.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';

let mongo;
let adminToken;
let reviewerToken;
let employee;
let application;

before(async () => {
  process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));

  const registration = await request(app).post('/api/auth/register').send({
    name: 'Avery Admin',
    email: 'avery.admin@example.test',
    password: 'secure-password-123'
  });
  assert.equal(registration.status, 201);
  adminToken = registration.body.data.token;

  const reviewer = await request(app).post('/api/auth/register')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Riley Reviewer',
      email: 'riley.reviewer@example.test',
      password: 'reviewer-password-123',
      role: 'reviewer'
    });
  assert.equal(reviewer.status, 201);
  reviewerToken = reviewer.body.data.token;

  employee = await Employee.create({
    employeeId: 'EMP-100',
    fullName: 'Taylor Employee',
    email: 'taylor.employee@example.test',
    department: 'Engineering',
    jobTitle: 'Developer',
    employmentStatus: 'active',
    dateOfJoining: new Date('2023-02-01')
  });
  application = await Application.create({ name: 'GitHub', category: 'Development' });
});

test('authenticates, validates, authorizes, and completes access governance workflows', async () => {
  const login = await request(app).post('/api/auth/login').send({
    email: 'avery.admin@example.test',
    password: 'secure-password-123'
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.role, 'admin');

  const reviewerLogin = await request(app).post('/api/auth/login').send({
    email: 'riley.reviewer@example.test',
    password: 'reviewer-password-123'
  });
  assert.equal(reviewerLogin.status, 200);
  assert.equal(reviewerLogin.body.data.user.role, 'reviewer');

  const selfRegistered = await request(app).post('/api/auth/register').send({
    name: 'Casey User',
    email: 'casey.user@example.test',
    password: 'standard-password-123',
    role: 'admin'
  });
  assert.equal(selfRegistered.status, 201);
  assert.equal(selfRegistered.body.data.user.role, 'user');
  const userLogin = await request(app).post('/api/auth/login').send({
    email: 'casey.user@example.test',
    password: 'standard-password-123'
  });
  assert.equal(userLogin.status, 200);
  assert.equal(userLogin.body.data.user.role, 'user');
  const userToken = userLogin.body.data.token;
  const userDashboard = await request(app).get('/api/dashboard')
    .set('Authorization', `Bearer ${userToken}`);
  assert.equal(userDashboard.status, 200);

  const userCannotCreateEmployee = await request(app).post('/api/employees')
    .set('Authorization', `Bearer ${userToken}`)
    .send({
      employeeId: 'EMP-101',
      fullName: 'Another Person',
      email: 'another@example.test',
      department: 'IT',
      jobTitle: 'Analyst',
      dateOfJoining: '2024-01-01'
    });
  assert.equal(userCannotCreateEmployee.status, 403);

  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'avery.admin@example.test',
    password: 'wrong-password'
  });
  assert.equal(badLogin.status, 401);

  const noToken = await request(app).get('/api/employees');
  assert.equal(noToken.status, 401);
  const invalidToken = await request(app).get('/api/employees').set('Authorization', 'Bearer invalid');
  assert.equal(invalidToken.status, 401);

  const invalidEmployee = await request(app).post('/api/employees')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ employeeId: '', email: 'not-an-email' });
  assert.equal(invalidEmployee.status, 400);
  const overlongPassword = await request(app).post('/api/auth/register')
    .send({
      name: 'Too Long',
      email: 'long.password@example.test',
      password: 'a'.repeat(73)
    });
  assert.equal(overlongPassword.status, 400);

  const reviewerCannotCreateEmployee = await request(app).post('/api/employees')
    .set('Authorization', `Bearer ${reviewerToken}`)
    .send({
      employeeId: 'EMP-101',
      fullName: 'Another Person',
      email: 'another@example.test',
      department: 'IT',
      jobTitle: 'Analyst',
      dateOfJoining: '2024-01-01'
    });
  assert.equal(reviewerCannotCreateEmployee.status, 403);

  const duplicateEmployee = await request(app).post('/api/employees')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      employeeId: 'EMP-200',
      fullName: 'Duplicate Email',
      email: employee.email,
      department: 'IT',
      jobTitle: 'Analyst',
      dateOfJoining: '2024-01-01'
    });
  assert.equal(duplicateEmployee.status, 409);

  const employeeUpdate = await request(app).put(`/api/employees/${employee.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ jobTitle: 'Senior Developer' });
  assert.equal(employeeUpdate.status, 200);
  assert.equal(employeeUpdate.body.data.jobTitle, 'Senior Developer');
  const filteredEmployees = await request(app).get('/api/employees')
    .set('Authorization', `Bearer ${adminToken}`)
    .query({ search: 'Taylor', department: 'Engineering', employmentStatus: 'active' });
  assert.equal(filteredEmployees.body.pagination.total, 1);

  const newApplication = await request(app).post('/api/applications')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Salesforce', category: 'CRM' });
  assert.equal(newApplication.status, 201);
  const filteredApplications = await request(app).get('/api/applications')
    .set('Authorization', `Bearer ${adminToken}`)
    .query({ search: 'Sales', category: 'CRM', status: 'active' });
  assert.equal(filteredApplications.body.pagination.total, 1);

  const badId = await request(app).get('/api/employees/not-an-object-id')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(badId.status, 400);
  const missingRecord = await request(app).get('/api/employees/65f0c2b19a003e0011223344')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(missingRecord.status, 404);

  const assigned = await request(app).post('/api/access/assignments')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      employee: employee.id,
      application: application.id,
      role: 'Administrator',
      permissions: ['workspace:admin']
    });
  assert.equal(assigned.status, 201);
  const filteredAssignments = await request(app).get('/api/access/assignments')
    .set('Authorization', `Bearer ${adminToken}`)
    .query({ search: 'Taylor', status: 'active', role: 'Administrator' });
  assert.equal(filteredAssignments.body.pagination.total, 1);
  const applicationList = await request(app).get('/api/applications')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(applicationList.status, 200);
  assert.equal(applicationList.body.data.find((item) => item.name === 'GitHub').accessCount, 1);
  const applicationDeleteBlocked = await request(app).delete(`/api/applications/${application.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(applicationDeleteBlocked.status, 409);

  const pendingRequest = await request(app).post('/api/access/requests')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      employee: employee.id,
      application: newApplication.body.data._id,
      requestedRole: 'Viewer',
      reason: 'Read customer records for the quarterly review.'
    });
  assert.equal(pendingRequest.status, 201);
  const approvedRequest = await request(app).patch(`/api/access/requests/${pendingRequest.body.data._id}/decision`)
    .set('Authorization', `Bearer ${reviewerToken}`)
    .send({ decision: 'approved', comment: 'Approved for quarterly review.' });
  assert.equal(approvedRequest.status, 200);
  assert.equal(await AccessAssignment.countDocuments({ employee: employee.id, status: 'active' }), 2);

  const review = await request(app).post('/api/access/reviews')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignmentIds: [assigned.body.data._id] });
  assert.equal(review.status, 201);
  const approvedReview = await request(app).patch(`/api/access/reviews/${review.body.data[0]._id}/decision`)
    .set('Authorization', `Bearer ${reviewerToken}`)
    .send({ decision: 'approved', comment: 'Still required.' });
  assert.equal(approvedReview.status, 200);
  assert.ok((await AccessAssignment.findById(assigned.body.data._id)).lastReviewedAt);

  const rejectedReviewBatch = await request(app).post('/api/access/reviews')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignmentIds: [assigned.body.data._id] });
  assert.equal(rejectedReviewBatch.status, 201);
  const rejectedReview = await request(app).patch(`/api/access/reviews/${rejectedReviewBatch.body.data[0]._id}/decision`)
    .set('Authorization', `Bearer ${reviewerToken}`)
    .send({ decision: 'rejected', comment: 'No longer needed.' });
  assert.equal(rejectedReview.status, 200);
  assert.equal((await AccessAssignment.findById(assigned.body.data._id)).status, 'revoked');
  assert.equal(await AccessReview.countDocuments({ status: 'rejected' }), 1);

  const dashboard = await request(app).get('/api/dashboard')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.body.data.totalEmployees, 1);
  assert.equal(dashboard.body.data.totalApplications, 2);
  assert.equal(dashboard.body.data.criticalRiskUsers, 0);

  const risk = await request(app).get('/api/risks').set('Authorization', `Bearer ${adminToken}`);
  assert.equal(risk.status, 200);
  assert.equal(risk.body.data[0].level, 'Low');
  assert.ok(risk.body.data[0].reasons.length > 0);

  const activities = await request(app).get('/api/activity')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(activities.status, 200);
  assert.ok(activities.body.data.length > 0);
  assert.ok(await ActivityLog.countDocuments());
  assert.ok(await AccessRequest.countDocuments());

  const requestAssignment = await AccessAssignment.findOne({
    employee: employee.id,
    application: newApplication.body.data._id,
    status: 'active'
  });
  const revoked = await request(app).delete(`/api/access/assignments/${requestAssignment.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(revoked.status, 200);
  assert.equal(revoked.body.data.status, 'revoked');

  const deletedEmployee = await request(app).delete(`/api/employees/${employee.id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(deletedEmployee.status, 200);
  assert.equal((await Employee.findById(employee.id)).employmentStatus, 'inactive');
});
