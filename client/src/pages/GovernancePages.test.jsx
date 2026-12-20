import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import api from '../services/api.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import DashboardPage from './DashboardPage.jsx';
import EmployeesPage from './EmployeesPage.jsx';

vi.mock('../services/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}));

const dashboardData = {
  totalEmployees: 12,
  activeEmployees: 10,
  totalApplications: 4,
  activeAssignments: 21,
  pendingReviews: 3,
  highRiskUsers: 1,
  criticalRiskUsers: 0,
  riskDistribution: { low: 8, medium: 3, high: 1, critical: 0 },
  reviewCompletion: { pending: 3, approved: 5, rejected: 1 },
  recentActivity: [],
  recentRequests: [],
  securityAlerts: []
};

function renderWithAuth(children) {
  sessionStorage.setItem('accessaudit-user', JSON.stringify({
    id: 'admin-1',
    name: 'Access Admin',
    email: 'admin@example.test',
    role: 'admin'
  }));
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>{children}</AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

test('dashboard renders current database statistics and risk posture', async () => {
  api.get.mockResolvedValue({ data: { data: dashboardData } });
  renderWithAuth(<DashboardPage />);

  expect(await screen.findByRole('heading', { name: /identity posture.*in clear focus/i })).toBeInTheDocument();
  expect(screen.getByText(/21\s+active grants/)).toBeInTheDocument();
  expect(screen.getByText(/12\s+identities tracked/)).toBeInTheDocument();
  expect(screen.getByText('Risk distribution')).toBeInTheDocument();
  expect(screen.getByText('Review findings')).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith('/dashboard');
});

test('employee directory submits a new employee through the API and refreshes the list', async () => {
  api.get.mockResolvedValue({
    data: {
      data: [],
      pagination: { page: 1, pages: 1, total: 0 }
    }
  });
  api.post.mockResolvedValue({ data: { success: true, data: { _id: 'employee-1' } } });

  renderWithAuth(<EmployeesPage />);
  fireEvent.click(await screen.findByRole('button', { name: /add employee/i }));

  fireEvent.change(screen.getByLabelText('Employee ID'), { target: { value: 'EMP-12' } });
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Jordan Lee' } });
  fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'jordan@example.test' } });
  fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'Engineering' } });
  fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Engineer' } });
  fireEvent.change(screen.getByLabelText('Date of joining'), { target: { value: '2025-01-02' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith('/employees', {
      employeeId: 'EMP-12',
      fullName: 'Jordan Lee',
      email: 'jordan@example.test',
      department: 'Engineering',
      jobTitle: 'Engineer',
      employmentStatus: 'active',
      dateOfJoining: '2025-01-02'
    });
  });
  expect(await screen.findByRole('status')).toHaveTextContent('Employee created successfully.');
  expect(api.get).toHaveBeenCalledWith('/employees', expect.objectContaining({
    params: expect.objectContaining({ page: 1, limit: 10 })
  }));
});
