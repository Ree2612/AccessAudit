import { Activity, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import api from '../services/api.js';

export default function ActivityPage() {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/activity', { params: {
        page: pagination.page,
        limit: 20,
        ...(action ? { action } : {}),
        ...(entityType ? { entityType } : {})
      } });
      setRecords(data.data);
      setPagination(data.pagination);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [pagination.page, action, entityType]);

  return (
    <div className="page-stack">
      <PageHeader eyebrow="AUDIT TRAIL" title="Activity logs" description="A timestamped record of access-related actions and the people responsible." actions={<span className="record-count-pill"><Activity size={15} /> {pagination.total} events</span>} />
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <section className="card resource-card">
        <div className="table-toolbar"><div className="search-field"><Search size={17} /><span className="search-caption">Filter activity records</span></div><div className="toolbar-right"><select aria-label="Filter by activity type" value={entityType} onChange={(event) => { setEntityType(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }}><option value="">All record types</option>{['employee', 'application', 'accessAssignment', 'accessRequest', 'accessReview', 'user'].map((type) => <option value={type} key={type}>{type}</option>)}</select><input className="action-filter" placeholder="Action contains…" value={action} onChange={(event) => { setAction(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} aria-label="Filter by action" /></div></div>
        {loading ? <LoadingState /> : records.length === 0 ? <div className="empty-state"><div className="empty-icon"><Activity size={21} /></div><h3>No activity recorded</h3><p>Access-related actions will appear here as your team uses the workspace.</p></div> : <div className="activity-timeline">{records.map((record) => <article className="timeline-row" key={record._id}><span className="timeline-icon"><Activity size={16} /></span><div className="timeline-main"><div className="timeline-title"><strong>{record.description}</strong><span className="event-type">{record.action}</span></div><div className="timeline-meta"><span className="small-avatar">{record.actor?.name?.slice(0, 1) ?? 'S'}</span><span>{record.actor?.name ?? 'System'}</span><span>·</span><span>{record.entityType}</span><span>·</span><time dateTime={record.createdAt}>{new Date(record.createdAt).toLocaleString()}</time></div></div></article>)}</div>}
        {!loading && pagination.pages > 1 && <div className="pagination"><span>Page {pagination.page} of {pagination.pages}</span><div><button className="button button-secondary button-small" disabled={pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}>Previous</button><button className="button button-secondary button-small" disabled={pagination.page >= pagination.pages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}>Next</button></div></div>}
      </section>
    </div>
  );
}
