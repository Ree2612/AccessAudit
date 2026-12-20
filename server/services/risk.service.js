const ADMIN_ROLES = new Set(['Administrator', 'Manager']);
const REVIEW_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const PRIVILEGED_JOB_TITLE = /admin|engineer|security|platform|developer|devops|technology|\bit\b/i;
const MANAGER_JOB_TITLE = /manager|director|lead|supervisor/i;

function classify(score) {
  if (score >= 80) return 'Critical';
  if (score >= 60) return 'High';
  if (score >= 30) return 'Medium';
  return 'Low';
}

function idOf(value) {
  return String(value?._id ?? value);
}

export function scoreEmployeeRisk(employee, assignments, now = new Date()) {
  const activeAssignments = assignments.filter((assignment) => assignment.status === 'active');
  let score = 0;
  const reasons = [];
  const recommendations = [];

  if (employee.employmentStatus !== 'active' && activeAssignments.length > 0) {
    score += 60;
    reasons.push(`Employee status is ${employee.employmentStatus} with active access.`);
    recommendations.push('Revoke access or confirm an approved leave exception.');
  }

  const adminAssignments = activeAssignments.filter((assignment) => ADMIN_ROLES.has(assignment.role));
  if (adminAssignments.length > 0) {
    score += Math.min(20 + (adminAssignments.length - 1) * 10, 40);
    reasons.push(`${adminAssignments.length} active Manager/Administrator privilege(s).`);
    recommendations.push('Review elevated roles and reduce privileges to the minimum required.');
  }

  const jobTitle = employee.jobTitle ?? '';
  const inconsistentPrivileges = adminAssignments.filter((assignment) => {
    if (assignment.role === 'Administrator') return !PRIVILEGED_JOB_TITLE.test(jobTitle);
    return !MANAGER_JOB_TITLE.test(jobTitle);
  });
  if (inconsistentPrivileges.length > 0) {
    score += 20;
    reasons.push(`${inconsistentPrivileges.length} elevated role(s) may not align with the employee job title (${jobTitle || 'not specified'}).`);
    recommendations.push('Confirm the role with the application owner and align privileges with the employee job responsibilities.');
  }

  const applications = new Set(activeAssignments.map((assignment) => idOf(assignment.application)));
  if (applications.size > 5) {
    score += Math.min(30 + (applications.size - 6) * 5, 40);
    reasons.push(`Access to ${applications.size} distinct applications exceeds the five-system threshold.`);
    recommendations.push('Validate business need for each application and remove unused access.');
  }

  const overdueAssignments = activeAssignments.filter((assignment) => {
    const lastReviewed = assignment.lastReviewedAt ? new Date(assignment.lastReviewedAt) : null;
    return !lastReviewed || now.getTime() - lastReviewed.getTime() > REVIEW_AGE_MS;
  });
  if (overdueAssignments.length > 0) {
    score += Math.min(10 + (overdueAssignments.length - 1) * 5, 20);
    reasons.push(`${overdueAssignments.length} active assignment(s) have not been reviewed in the last 90 days.`);
    recommendations.push('Schedule an access review for overdue assignments.');
  }

  const finalScore = Math.min(score, 100);
  return {
    employeeId: idOf(employee),
    fullName: employee.fullName,
    department: employee.department,
    jobTitle: employee.jobTitle,
    score: finalScore,
    level: classify(finalScore),
    reasons,
    recommendations
  };
}

export function analyzeAccessRisk(employees, assignments, now = new Date()) {
  const assignmentsByEmployee = new Map();
  for (const assignment of assignments) {
    const employeeId = idOf(assignment.employee);
    const list = assignmentsByEmployee.get(employeeId) ?? [];
    list.push(assignment);
    assignmentsByEmployee.set(employeeId, list);
  }

  return employees
    .map((employee) => scoreEmployeeRisk(
      employee,
      assignmentsByEmployee.get(idOf(employee)) ?? [],
      now
    ))
    .sort((left, right) => right.score - left.score);
}
