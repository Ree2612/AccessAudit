import AccessAssignment from '../models/AccessAssignment.js';
import AccessRequest from '../models/AccessRequest.js';
import AccessReview from '../models/AccessReview.js';
import Application from '../models/Application.js';
import Employee from '../models/Employee.js';
import { recordActivity } from '../services/activity.service.js';
import { notFound, pagination, sendList } from '../utils/http.js';

const assignmentPopulate = [{ path: 'employee' }, { path: 'application' }];

export async function listAssignments(request, response) {
  const { page, limit, skip } = pagination(request);
  const query = {};
  if (request.query.status) query.status = request.query.status;
  if (request.query.employee) query.employee = request.query.employee;
  if (request.query.application) query.application = request.query.application;
  if (request.query.role) query.role = request.query.role;
  if (request.query.search) {
    const text = String(request.query.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(text, 'i');
    const [employees, applications] = await Promise.all([
      Employee.find({ $or: [{ fullName: pattern }, { email: pattern }, { employeeId: pattern }] }).select('_id'),
      Application.find({ name: pattern }).select('_id')
    ]);
    query.$or = [
      { employee: { $in: employees.map((employee) => employee._id) } },
      { application: { $in: applications.map((application) => application._id) } },
      { role: pattern }
    ];
  }
  const [data, total] = await Promise.all([
    AccessAssignment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(assignmentPopulate),
    AccessAssignment.countDocuments(query)
  ]);
  sendList(response, data, total, page, limit);
}

export async function createAssignment(request, response) {
  const [employee, application] = await Promise.all([
    Employee.findById(request.body.employee),
    Application.findById(request.body.application)
  ]);
  if (!employee || !application) throw notFound('Employee or application not found.');

  const existing = await AccessAssignment.findOne({
    employee: employee._id,
    application: application._id,
    status: 'active'
  });
  if (existing) {
    const error = new Error('This employee already has active access to the application.');
    error.status = 409;
    throw error;
  }

  const assignment = await AccessAssignment.create(request.body);
  await recordActivity({
    actor: request.user._id,
    action: 'access.assigned',
    entityType: 'accessAssignment',
    entityId: assignment._id,
    description: `${employee.fullName} was assigned ${assignment.role} access to ${application.name}.`
  });
  response.status(201).json({
    success: true,
    data: await assignment.populate(assignmentPopulate)
  });
}

export async function updateAssignment(request, response) {
  const assignment = await AccessAssignment.findById(request.params.id);
  if (!assignment) throw notFound();
  for (const field of ['role', 'permissions']) {
    if (request.body[field] !== undefined) assignment[field] = request.body[field];
  }
  await assignment.save();
  await recordActivity({
    actor: request.user._id,
    action: 'access.updated',
    entityType: 'accessAssignment',
    entityId: assignment._id,
    description: 'Access role or permissions were updated.'
  });
  response.json({ success: true, data: await assignment.populate(assignmentPopulate) });
}

export async function revokeAssignment(request, response) {
  const assignment = await AccessAssignment.findOneAndUpdate(
    { _id: request.params.id, status: 'active' },
    { $set: { status: 'revoked', revokedAt: new Date() } },
    { new: true }
  ).populate(assignmentPopulate);
  if (!assignment) throw notFound('Active access assignment not found.');
  await recordActivity({
    actor: request.user._id,
    action: 'access.revoked',
    entityType: 'accessAssignment',
    entityId: assignment._id,
    description: 'Access assignment revoked.'
  });
  response.json({ success: true, data: assignment });
}

export async function listRequests(request, response) {
  const { page, limit, skip } = pagination(request);
  const query = {};
  if (request.query.status) query.status = request.query.status;
  const [data, total] = await Promise.all([
    AccessRequest.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('employee application requestedBy decidedBy', 'fullName name email role'),
    AccessRequest.countDocuments(query)
  ]);
  sendList(response, data, total, page, limit);
}

export async function createRequest(request, response) {
  const [employee, application] = await Promise.all([
    Employee.findById(request.body.employee),
    Application.findById(request.body.application)
  ]);
  if (!employee || !application) throw notFound('Employee or application not found.');

  const accessRequest = await AccessRequest.create({
    ...request.body,
    requestedBy: request.user._id
  });
  await recordActivity({
    actor: request.user._id,
    action: 'access.requested',
    entityType: 'accessRequest',
    entityId: accessRequest._id,
    description: `Access request submitted for ${employee.fullName} to ${application.name}.`
  });
  response.status(201).json({ success: true, data: accessRequest });
}

export async function decideRequest(request, response) {
  const accessRequest = await AccessRequest.findOneAndUpdate(
    { _id: request.params.id, status: 'pending' },
    {
      $set: {
        status: request.body.decision,
        decidedBy: request.user._id,
        reviewerComment: request.body.comment ?? '',
        decidedAt: new Date()
      }
    },
    { new: true, runValidators: true }
  );
  if (!accessRequest) throw notFound('Pending access request not found.');

  if (accessRequest.status === 'approved') {
    const duplicate = await AccessAssignment.exists({
      employee: accessRequest.employee,
      application: accessRequest.application,
      status: 'active'
    });
    if (!duplicate) {
      const assignment = await AccessAssignment.create({
        employee: accessRequest.employee,
        application: accessRequest.application,
        role: accessRequest.requestedRole,
        permissions: accessRequest.permissions
      });
      await recordActivity({
        actor: request.user._id,
        action: 'access.assigned',
        entityType: 'accessAssignment',
        entityId: assignment._id,
        description: 'Access was assigned after an approved access request.'
      });
    }
  }

  await recordActivity({
    actor: request.user._id,
    action: `access.request.${accessRequest.status}`,
    entityType: 'accessRequest',
    entityId: accessRequest._id,
    description: `Access request ${accessRequest.status}.`,
    metadata: { comment: accessRequest.reviewerComment }
  });
  response.json({ success: true, data: accessRequest });
}

export async function createReviews(request, response) {
  const assignments = await AccessAssignment.find({
    _id: { $in: request.body.assignmentIds },
    status: 'active'
  });
  if (assignments.length !== request.body.assignmentIds.length) {
    const error = new Error('One or more active access assignments were not found.');
    error.status = 400;
    throw error;
  }
  const reviews = await AccessReview.insertMany(assignments.map((assignment) => ({
    assignment: assignment._id,
    employee: assignment.employee,
    dueAt: request.body.dueAt
  })));
  await recordActivity({
    actor: request.user._id,
    action: 'review.created',
    entityType: 'accessReview',
    description: `${reviews.length} access review(s) were created.`
  });
  response.status(201).json({ success: true, data: reviews });
}

export async function listReviews(request, response) {
  const { page, limit, skip } = pagination(request);
  const query = {};
  if (request.query.status) query.status = request.query.status;
  const [data, total] = await Promise.all([
    AccessReview.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate({ path: 'assignment', populate: assignmentPopulate })
      .populate('employee reviewer', 'fullName name email'),
    AccessReview.countDocuments(query)
  ]);
  sendList(response, data, total, page, limit);
}

export async function decideReview(request, response) {
  const review = await AccessReview.findOneAndUpdate(
    { _id: request.params.id, status: 'pending' },
    {
      $set: {
        status: request.body.decision,
        reviewer: request.user._id,
        comment: request.body.comment ?? '',
        reviewedAt: new Date()
      }
    },
    { new: true, runValidators: true }
  );
  if (!review) throw notFound('Pending access review not found.');

  const assignmentUpdate = request.body.decision === 'rejected'
    ? { status: 'revoked', revokedAt: new Date() }
    : { lastReviewedAt: new Date() };
  await AccessAssignment.findByIdAndUpdate(review.assignment, { $set: assignmentUpdate });

  await recordActivity({
    actor: request.user._id,
    action: `review.${review.status}`,
    entityType: 'accessReview',
    entityId: review._id,
    description: `Access review ${review.status}.`,
    metadata: { comment: review.comment }
  });
  response.json({ success: true, data: review });
}
