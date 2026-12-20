import { KeyRound, Pencil, Plus, Search, ShieldOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import LoadingState from '../components/LoadingState.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const roles = ['Viewer', 'Editor', 'Developer', 'Manager', 'Administrator'];
const emptyForm = { employee: '', application: '', role: 'Viewer', permissions: '' };

export default function AccessPage() {
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState({ active: 0, revoked: 0 });
  const [applicationCount, setApplicationCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [accessResponse, activeResponse, revokedResponse, employeeResponse, applicationResponse] = await Promise.all([
        api.get('/access/assignments', { params: { page, limit: 10, ...(search ? { search } : {}), ...(status ? { status } : {}) } }),
        api.get('/access/assignments', { params: { status: 'active', limit: 1 } }),
        api.get('/access/assignments', { params: { status: 'revoked', limit: 1 } }),
        api.get('/employees', { params: { limit: 100 } }),
        api.get('/applications', { params: { limit: 100 } })
      ]);
      setAssignments(accessResponse.data.data);
      setPagination(accessResponse.data.pagination);
      setSummary({ active: activeResponse.data.pagination.total, revoked: revokedResponse.data.pagination.total });
      setApplicationCount(applicationResponse.data.pagination.total);
      setEmployees(employeeResponse.data.data);
      setApplications(applicationResponse.data.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, search, status]);

  function openForm(assignment = null) {
    setForm(assignment ? {
      employee: assignment.employee?._id ?? '',
      application: assignment.application?._id ?? '',
      role: assignment.role,
      permissions: assignment.permissions?.join(', ') ?? ''
    } : emptyForm);
    setModal(assignment ?? {});
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        role: form.role,
        permissions: form.permissions.split(',').map((item) => item.trim()).filter(Boolean)
      };
      if (modal?._id) await api.put(`/access/assignments/${modal._id}`, payload);
      else await api.post('/access/assignments', { ...payload, employee: form.employee, application: form.application });
      setModal(null);
      setNotice(`Access ${modal?._id ? 'updated' : 'assigned'} successfully.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function revoke(assignment) {
    if (!window.confirm(`Revoke ${assignment.role} access for ${assignment.employee?.fullName} to ${assignment.application?.name}?`)) return;
    try {
      await api.delete(`/access/assignments/${assignment._id}`);
      setNotice('Access has been revoked.');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader eyebrow="PERMISSION MANAGEMENT" title="Access management" description="Assign, review and revoke employee permissions across connected systems." actions={isAdmin && <button className="button button-primary" onClick={() => openForm()}><Plus size={17} /> Assign access</button>} />
      {notice && <div className="alert alert-success" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
      {error && <div className="alert alert-error" role="alert">{error}<button className="alert-dismiss" onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
      <div className="access-summary-grid"><div className="card mini-stat"><span className="mini-stat-icon icon-blue"><KeyRound size={18} /></span><div><strong>{summary.active}</strong><span>Active assignments</span></div></div><div className="card mini-stat"><span className="mini-stat-icon icon-green"><ShieldOff size={18} /></span><div><strong>{summary.revoked}</strong><span>Revoked assignments</span></div></div><div className="card mini-stat"><span className="mini-stat-icon icon-violet"><KeyRound size={18} /></span><div><strong>{applicationCount}</strong><span>Connected applications</span></div></div></div>
      <section className="card resource-card">
        <div className="table-toolbar"><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search employee, application or role…" aria-label="Search access assignments" /></div><div className="toolbar-right"><select aria-label="Filter by assignment status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="active">Active</option><option value="revoked">Revoked</option></select><span className="result-count">{pagination.total} assignments</span></div></div>
        {loading ? <LoadingState /> : assignments.length === 0 ? <div className="empty-state"><div className="empty-icon"><KeyRound size={21} /></div><h3>No assignments found</h3><p>Change your filters or add an application access assignment.</p>{isAdmin && <button className="button button-secondary" onClick={() => openForm()}><Plus size={16} /> Assign access</button>}</div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Employee</th><th>Application</th><th>Role</th><th>Permissions</th><th>Assigned</th><th>Last reviewed</th><th>Status</th><th className="actions-heading">Actions</th></tr></thead><tbody>{assignments.map((assignment) => <tr key={assignment._id}><td><div className="table-person"><span className="small-avatar">{assignment.employee?.fullName?.slice(0, 1) ?? '?'}</span><span><strong>{assignment.employee?.fullName ?? 'Unknown employee'}</strong><small>{assignment.employee?.department ?? '—'}</small></span></div></td><td>{assignment.application?.name ?? 'Unknown application'}</td><td><span className="role-pill">{assignment.role}</span></td><td><span className="permission-text">{assignment.permissions?.join(', ') || 'No custom permissions'}</span></td><td>{new Date(assignment.assignedAt).toLocaleDateString()}</td><td>{assignment.lastReviewedAt ? new Date(assignment.lastReviewedAt).toLocaleDateString() : <span className="muted">Not reviewed</span>}</td><td><StatusBadge>{assignment.status}</StatusBadge></td><td><div className="row-actions">{isAdmin && assignment.status === 'active' && <><button className="icon-button" aria-label="Edit assignment" onClick={() => openForm(assignment)}><Pencil size={16} /></button><button className="icon-button icon-danger" aria-label="Revoke assignment" onClick={() => revoke(assignment)}><ShieldOff size={16} /></button></>}</div></td></tr>)}</tbody></table></div>}
        {!loading && pagination.pages > 1 && <div className="pagination"><span>Page {pagination.page} of {pagination.pages} · {pagination.total} total</span><div><button className="button button-secondary button-small" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="button button-secondary button-small" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>}
      </section>
      {modal !== null && <Modal title={`${modal?._id ? 'Edit' : 'Assign'} access`} onClose={() => setModal(null)}><form className="form-grid" onSubmit={save}>{!modal?._id && <><label className="form-full">Employee<select required value={form.employee} onChange={(event) => setForm({ ...form, employee: event.target.value })}><option value="">Select employee…</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.fullName} · {employee.department}</option>)}</select></label><label className="form-full">Application<select required value={form.application} onChange={(event) => setForm({ ...form, application: event.target.value })}><option value="">Select application…</option>{applications.map((application) => <option key={application._id} value={application._id}>{application.name}</option>)}</select></label></>}<label className="form-full">Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{roles.map((role) => <option key={role}>{role}</option>)}</select></label><label className="form-full">Permissions <span className="optional-label">comma separated</span><input value={form.permissions} onChange={(event) => setForm({ ...form, permissions: event.target.value })} placeholder="repository:read, repository:write" /></label><div className="modal-actions form-full"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save assignment'}</button></div></form></Modal>}
    </div>
  );
}
