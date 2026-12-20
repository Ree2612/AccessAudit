import AccessAssignment from '../models/AccessAssignment.js';
import AccessRequest from '../models/AccessRequest.js';
import AccessReview from '../models/AccessReview.js';
import ActivityLog from '../models/ActivityLog.js';
import Application from '../models/Application.js';
import Employee from '../models/Employee.js';
import { analyzeAccessRisk } from '../services/risk.service.js';

export async function dashboard(request, response) {
  const [
    totalEmployees,
    activeEmployees,
    totalApplications,
    activeAssignments,
    pendingReviews,
    reviewsCompleted,
    reviewsRejected,
    recentActivity,
    recentRequests,
    employees,
    assignments
  ] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ employmentStatus: 'active' }),
    Application.countDocuments({ status: 'active' }),
    AccessAssignment.countDocuments({ status: 'active' }),
    AccessReview.countDocuments({ status: 'pending' }),
    AccessReview.countDocuments({ status: 'approved' }),
    AccessReview.countDocuments({ status: 'rejected' }),
    ActivityLog.find().sort({ createdAt: -1 }).limit(8).populate('actor', 'name email'),
    AccessRequest.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(5)
      .populate('employee application', 'fullName name'),
    Employee.find().select('_id fullName employeeId department jobTitle employmentStatus'),
    AccessAssignment.find().select('employee application role status lastReviewedAt')
  ]);
  const risks = analyzeAccessRisk(employees, assignments);
  const riskDistribution = risks.reduce((counts, risk) => {
    counts[risk.level.toLowerCase()] += 1;
    return counts;
  }, { low: 0, medium: 0, high: 0, critical: 0 });

  response.json({
    success: true,
    data: {
      totalEmployees,
      activeEmployees,
      totalApplications,
      activeAssignments,
      pendingReviews,
      highRiskUsers: riskDistribution.high,
      criticalRiskUsers: riskDistribution.critical,
      riskDistribution,
      reviewCompletion: {
        pending: pendingReviews,
        approved: reviewsCompleted,
        rejected: reviewsRejected
      },
      recentActivity,
      recentRequests,
      securityAlerts: risks.filter((risk) => risk.level === 'High' || risk.level === 'Critical').slice(0, 5)
    }
  });
}

export async function riskReport(_request, response) {
  const [employees, assignments] = await Promise.all([
    Employee.find().select('_id fullName employeeId department jobTitle employmentStatus'),
    AccessAssignment.find().select('employee application role status lastReviewedAt')
  ]);
  const risks = analyzeAccessRisk(employees, assignments);
  response.json({ success: true, data: risks });
}

export async function activity(request, response) {
  const page = Math.max(Number.parseInt(request.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(request.query.limit, 10) || 20, 1), 100);
  const query = {};
  if (request.query.action) {
    const action = String(request.query.action).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.action = new RegExp(action, 'i');
  }
  if (request.query.entityType) query.entityType = request.query.entityType;
  const [data, total] = await Promise.all([
    ActivityLog.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('actor', 'name email'),
    ActivityLog.countDocuments(query)
  ]);
  response.json({
    success: true,
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}
