import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAccessRisk, scoreEmployeeRisk } from './risk.service.js';

const now = new Date('2026-01-01T00:00:00.000Z');

test('scores inactive employee access as high risk and recommends revocation', () => {
  const result = scoreEmployeeRisk(
    { _id: 'employee-1', employmentStatus: 'terminated', jobTitle: 'Developer' },
    [{ status: 'active', role: 'Viewer', application: 'app-1' }],
    now
  );

  assert.equal(result.score, 70);
  assert.equal(result.level, 'High');
  assert.match(result.reasons[0], /terminated/);
  assert.match(result.recommendations[0], /Revoke access/);
});

test('identifies stale administrative access and excessive application count', () => {
  const assignments = [
    { status: 'active', role: 'Administrator', application: 'app-1' },
    ...Array.from({ length: 5 }, (_, index) => ({
      status: 'active',
      role: 'Viewer',
      application: `app-${index + 2}`,
      lastReviewedAt: now
    }))
  ];

  const result = scoreEmployeeRisk(
    { _id: 'employee-2', employmentStatus: 'terminated', jobTitle: 'Security Engineer' },
    assignments,
    now
  );

  assert.equal(result.level, 'Critical');
  assert.equal(result.score, 100);
  assert.equal(result.reasons.length, 4);
});

test('returns low risk for employee with no active assignments', () => {
  const results = analyzeAccessRisk(
    [{ _id: 'employee-3', employmentStatus: 'active' }],
    [{ employee: 'employee-3', status: 'revoked', role: 'Administrator' }],
    now
  );

  assert.deepEqual(results[0], {
    employeeId: 'employee-3',
    fullName: undefined,
    department: undefined,
    jobTitle: undefined,
    score: 0,
    level: 'Low',
    reasons: [],
    recommendations: []
  });
});

test('flags elevated access that does not match the employee job title', () => {
  const result = scoreEmployeeRisk(
    { _id: 'employee-4', employmentStatus: 'active', jobTitle: 'Financial Analyst' },
    [{ status: 'active', role: 'Administrator', application: 'app-1', lastReviewedAt: now }],
    now
  );

  assert.equal(result.level, 'Medium');
  assert.ok(result.reasons.some((reason) => reason.includes('align with the employee job title')));
  assert.ok(result.recommendations.some((recommendation) => recommendation.includes('application owner')));
});

test('classifies access to six distinct systems as medium risk', () => {
  const assignments = Array.from({ length: 6 }, (_, index) => ({
    status: 'active',
    role: 'Viewer',
    application: `app-${index}`,
    lastReviewedAt: now
  }));
  const result = scoreEmployeeRisk(
    { _id: 'employee-5', employmentStatus: 'active', jobTitle: 'Analyst' },
    assignments,
    now
  );

  assert.equal(result.score, 30);
  assert.equal(result.level, 'Medium');
  assert.ok(result.reasons.some((reason) => reason.includes('6 distinct applications')));
});
