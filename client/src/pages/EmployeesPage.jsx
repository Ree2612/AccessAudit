import LoadingState from '../components/LoadingState.jsx';
import ResourcePage from '../components/ResourcePage.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import api from '../services/api.js';

const employmentStatuses = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'on_leave', label: 'On leave' },
  { value: 'terminated', label: 'Terminated' }
];

const config = {
  endpoint: '/employees',
  title: 'Employees',
  singular: 'Employee',
  removeVerb: 'Deactivate',
  eyebrow: 'IDENTITY DIRECTORY',
  description: 'Manage employee identities and understand their access footprint.',
  name: (employee) => employee.fullName,
  filters: [
    { key: 'department', label: 'department', options: ['Engineering', 'Finance', 'Operations', 'IT', 'Sales'].map((value) => ({ value, label: value })) },
    { key: 'employmentStatus', label: 'status', options: employmentStatuses }
  ],
  columns: [
    { name: 'fullName', label: 'Employee' },
    { name: 'employeeId', label: 'Employee ID' },
    { name: 'department', label: 'Department' },
    { name: 'jobTitle', label: 'Job title' },
    { name: 'employmentStatus', label: 'Status', badge: true },
    { name: 'dateOfJoining', label: 'Joined', type: 'date' }
  ],
  fields: [
    { name: 'employeeId', label: 'Employee ID', required: true, placeholder: 'EMP-1001' },
    { name: 'fullName', label: 'Full name', required: true, placeholder: 'Alex Morgan' },
    { name: 'email', label: 'Work email', required: true, type: 'email', placeholder: 'alex@company.com' },
    { name: 'department', label: 'Department', required: true, placeholder: 'Engineering' },
    { name: 'jobTitle', label: 'Job title', required: true, placeholder: 'Software Engineer' },
    { name: 'employmentStatus', label: 'Employment status', options: employmentStatuses, defaultValue: 'active' },
    { name: 'dateOfJoining', label: 'Date of joining', type: 'date', required: true }
  ],
  loadDetail: async (employee) => {
    const { data } = await api.get('/access/assignments', { params: { employee: employee._id, limit: 100 } });
    return data.data;
  },
  detailContent: (assignments) => <EmployeeAccess assignments={assignments} />
};

function EmployeeAccess({ assignments }) {
  if (assignments === null) return <LoadingState label="Loading employee access…" />;
  if (assignments === undefined) return null;
  return (
    <section className="employee-access-detail">
      <h3>Application access</h3>
      {!assignments.length ? <p className="muted">No application assignments recorded.</p> : assignments.map((assignment) => <div key={assignment._id}><span>{assignment.application?.name ?? 'Application'}</span><StatusBadge>{assignment.status}</StatusBadge><small>{assignment.role}</small></div>)}
    </section>
  );
}

export default function EmployeesPage() {
  return <ResourcePage config={config} />;
}
