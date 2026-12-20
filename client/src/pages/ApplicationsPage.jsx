import ResourcePage from '../components/ResourcePage.jsx';

const config = {
  endpoint: '/applications',
  title: 'Applications',
  singular: 'Application',
  eyebrow: 'CONNECTED SYSTEMS',
  description: 'Maintain the systems and business applications used across your organization.',
  name: (application) => application.name,
  filters: [
    { key: 'status', label: 'status', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
    { key: 'category', label: 'category', options: ['Development', 'CRM', 'Productivity', 'Other'].map((value) => ({ value, label: value })) }
  ],
  columns: [
    { name: 'name', label: 'Application', render: (name, application) => <span className="application-name-cell"><span className={`application-monogram mono-${String(application.category ?? 'other').toLowerCase().replace(/[^a-z]/g, '')}`}>{String(name ?? '?').slice(0, 1).toUpperCase()}</span><strong>{name}</strong></span> },
    { name: 'category', label: 'Category' },
    { name: 'owner', label: 'Business owner' },
    { name: 'accessCount', label: 'Employees with access' },
    { name: 'status', label: 'Status', badge: true }
  ],
  fields: [
    { name: 'name', label: 'Application name', required: true, placeholder: 'GitHub' },
    { name: 'category', label: 'Category', placeholder: 'Development' },
    { name: 'owner', label: 'Business owner', placeholder: 'Engineering' },
    { name: 'status', label: 'Status', defaultValue: 'active', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
    { name: 'description', label: 'Description', full: true, placeholder: 'What is this application used for?' }
  ]
};

export default function ApplicationsPage() {
  return <ResourcePage config={config} />;
}
