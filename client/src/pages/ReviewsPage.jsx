import { Check, ClipboardCheck, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import LoadingState from '../components/LoadingState.jsx';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const roles = ['Viewer', 'Editor', 'Developer', 'Manager', 'Administrator'];

export default function ReviewsPage() {
  const [tab, setTab] = useState('reviews');
  const [reviews, setReviews] = useState([]);
  const [requests, setRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [applications, setApplications] = useState([]);
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [comment, setComment] = useState('');
  const [decision, setDecision] = useState('');
  const [form, setForm] = useState({ assignmentIds: [], employee: '', application: '', requestedRole: 'Viewer', reason: '', dueAt: '' });
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  async function load() {
    setLoading(true);
    try {
      const [reviewsResponse, requestsResponse, assignmentsResponse, employeesResponse, appsResponse] = await Promise.all([
        api.get('/access/reviews', { params: { limit: 100 } }),
        api.get('/access/requests', { params: { limit: 100 } }),
        api.get('/access/assignments', { params: { status: 'active', limit: 100 } }),
        api.get('/employees', { params: { limit: 100 } }),
        api.get('/applications', { params: { status: 'active', limit: 100 } })
      ]);
      setReviews(reviewsResponse.data.data);
      setRequests(requestsResponse.data.data);
      setAssignments(assignmentsResponse.data.data);
      setEmployees(employeesResponse.data.data);
      setApplications(appsResponse.data.data);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function submitReview(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/access/reviews', {
        assignmentIds: form.assignmentIds,
        ...(form.dueAt ? { dueAt: new Date(form.dueAt).toISOString() } : {})
      });
      setModal(null);
      setForm({ ...form, assignmentIds: [], dueAt: '' });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitRequest(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/access/requests', form);
      setModal(null);
      setForm({ ...form, employee: '', application: '', requestedRole: 'Viewer', reason: '' });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function decide() {
    setSaving(true);
    setError('');
    try {
      const url = modal.type === 'review' ? `/access/reviews/${modal.record._id}/decision` : `/access/requests/${modal.record._id}/decision`;
      await api.patch(url, { decision, comment });
      setModal(null);
      setComment('');
      setDecision('');
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const pendingReviews = reviews.filter((item) => item.status === 'pending');
  const pendingRequests = requests.filter((item) => item.status === 'pending');
  const totalPending = pendingReviews.length + pendingRequests.length;
  const records = tab === 'reviews' ? reviews : requests;
  const visibleRecords = records.filter((item) => {
    if (reviewStatus && item.status !== reviewStatus) return false;
    const searchable = tab === 'reviews'
      ? `${item.employee?.fullName ?? ''} ${item.assignment?.employee?.fullName ?? ''} ${item.assignment?.application?.name ?? ''} ${item.comment ?? ''}`
      : `${item.employee?.fullName ?? ''} ${item.application?.name ?? ''} ${item.reason ?? ''}`;
    return !reviewSearch || searchable.toLowerCase().includes(reviewSearch.toLowerCase());
  });

  return (
    <div className="page-stack">
      <PageHeader eyebrow="ACCESS GOVERNANCE" title="Access reviews" description="Make informed access decisions and keep a clear history of every review." actions={<><button className="button button-secondary" onClick={() => setModal({ type: 'request' })}><Plus size={17} /> Request access</button>{isAdmin && <button className="button button-primary" onClick={() => setModal({ type: 'create-review' })}><ClipboardCheck size={17} /> Start review</button>}</>} />
      {error && <div className="alert alert-error" role="alert">{error}<button className="alert-dismiss" onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
      <div className="review-summary-cards"><div className="card review-kpi"><span className="review-kpi-icon icon-amber"><ClipboardCheck size={18} /></span><div><strong>{totalPending}</strong><span>Pending decisions</span></div></div><div className="card review-kpi"><span className="review-kpi-icon icon-blue"><Search size={18} /></span><div><strong>{reviews.length}</strong><span>Total review records</span></div></div><div className="card review-kpi"><span className="review-kpi-icon icon-violet"><Check size={18} /></span><div><strong>{requests.length}</strong><span>Access requests</span></div></div></div>
      <section className="card resource-card">
        <div className="tabs"><button className={tab === 'reviews' ? 'tab-active' : ''} onClick={() => setTab('reviews')}>Access reviews <span>{pendingReviews.length}</span></button><button className={tab === 'requests' ? 'tab-active' : ''} onClick={() => setTab('requests')}>Access requests <span>{pendingRequests.length}</span></button></div>
        <div className="table-toolbar"><div className="search-field"><Search size={17} /><input value={reviewSearch} onChange={(event) => setReviewSearch(event.target.value)} placeholder={`Search ${tab === 'reviews' ? 'employee, application or comment' : 'employee, application or reason'}…`} aria-label="Search reviews and requests" /></div><div className="toolbar-right"><select aria-label="Filter by review status" value={reviewStatus} onChange={(event) => setReviewStatus(event.target.value)}><option value="">All statuses</option>{['pending', 'approved', 'rejected'].map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select><span className="result-count">{visibleRecords.length} results</span></div></div>
        {loading ? <LoadingState /> : visibleRecords.length === 0 ? <div className="empty-state"><div className="empty-icon"><ClipboardCheck size={21} /></div><h3>{tab === 'reviews' ? 'No reviews found' : 'No access requests found'}</h3><p>{reviewSearch || reviewStatus ? 'Try adjusting your search or filters.' : tab === 'reviews' ? 'Create a review from active access assignments.' : 'New access requests will appear here for review.'}</p>{tab === 'reviews' && isAdmin && <button className="button button-secondary" onClick={() => setModal({ type: 'create-review' })}><Plus size={16} /> Start review</button>}</div> : tab === 'reviews' ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Employee</th><th>Application</th><th>Current role</th><th>Due date</th><th>Reviewer</th><th>Status</th><th>Comment</th><th>Decision</th></tr></thead><tbody>{visibleRecords.map((review) => <tr key={review._id}><td>{review.employee?.fullName ?? review.assignment?.employee?.fullName ?? '—'}</td><td>{review.assignment?.application?.name ?? '—'}</td><td>{review.assignment?.role ?? '—'}</td><td>{review.dueAt ? new Date(review.dueAt).toLocaleDateString() : '—'}</td><td>{review.reviewer?.name ?? 'Unassigned'}</td><td><StatusBadge>{review.status}</StatusBadge></td><td>{review.comment || '—'}</td><td>{review.status === 'pending' && <div className="row-actions"><button className="button button-small button-approve" onClick={() => { setModal({ type: 'review', record: review }); setDecision('approved'); }}><Check size={14} /> Keep</button><button className="button button-small button-reject" onClick={() => { setModal({ type: 'review', record: review }); setDecision('rejected'); }}><X size={14} /> Revoke</button></div>}</td></tr>)}</tbody></table></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Employee</th><th>Application</th><th>Requested role</th><th>Reason</th><th>Requested</th><th>Status</th><th>Reviewer comment</th><th>Decision</th></tr></thead><tbody>{visibleRecords.map((item) => <tr key={item._id}><td>{item.employee?.fullName ?? '—'}</td><td>{item.application?.name ?? '—'}</td><td>{item.requestedRole}</td><td className="reason-cell">{item.reason}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><StatusBadge>{item.status}</StatusBadge></td><td>{item.reviewerComment || '—'}</td><td>{item.status === 'pending' && <div className="row-actions"><button className="button button-small button-approve" onClick={() => { setModal({ type: 'request', record: item }); setDecision('approved'); }}><Check size={14} /> Approve</button><button className="button button-small button-reject" onClick={() => { setModal({ type: 'request', record: item }); setDecision('rejected'); }}><X size={14} /> Reject</button></div>}</td></tr>)}</tbody></table></div>}
      </section>
      {modal?.type === 'create-review' && <Modal title="Start an access review" onClose={() => setModal(null)}><form className="form-grid" onSubmit={submitReview}><label className="form-full">Active assignment<select required value={form.assignmentIds[0] ?? ''} onChange={(event) => setForm({ ...form, assignmentIds: event.target.value ? [event.target.value] : [] })}><option value="">Select an assignment…</option>{assignments.map((item) => <option key={item._id} value={item._id}>{item.employee?.fullName} · {item.application?.name} · {item.role}</option>)}</select></label><label className="form-full">Due date<input type="date" value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} /></label><div className="modal-actions form-full"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Creating…' : 'Create review'}</button></div></form></Modal>}
      {modal?.type === 'request' && !modal.record && <Modal title="Request application access" onClose={() => setModal(null)}><form className="form-grid" onSubmit={submitRequest}><label className="form-full">Employee<select required value={form.employee} onChange={(event) => setForm({ ...form, employee: event.target.value })}><option value="">Select employee…</option>{employees.map((item) => <option key={item._id} value={item._id}>{item.fullName}</option>)}</select></label><label className="form-full">Application<select required value={form.application} onChange={(event) => setForm({ ...form, application: event.target.value })}><option value="">Select application…</option>{applications.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label><label className="form-full">Requested role<select value={form.requestedRole} onChange={(event) => setForm({ ...form, requestedRole: event.target.value })}>{roles.map((role) => <option key={role}>{role}</option>)}</select></label><label className="form-full">Business reason<textarea required maxLength={1000} rows="3" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label><div className="modal-actions form-full"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button></div></form></Modal>}
      {modal?.record && <Modal title={`Decision for ${modal.type === 'review' ? 'access review' : 'request'}`} onClose={() => setModal(null)}><div className="decision-summary"><p><strong>{decision === 'approved' ? 'Approve / retain access' : 'Reject / revoke access'}</strong></p><p className="muted">{modal.record.employee?.fullName ?? 'Employee'} · {modal.record.assignment?.application?.name ?? modal.record.application?.name ?? 'Application'}</p></div><label>Reviewer comment<textarea rows="4" maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add context for this decision…" /></label><div className="modal-actions"><button className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button className={`button ${decision === 'approved' ? 'button-primary' : 'button-reject-solid'}`} disabled={saving} onClick={decide}>{saving ? 'Saving…' : decision === 'approved' ? 'Confirm approval' : 'Confirm rejection'}</button></div></Modal>}
    </div>
  );
}
