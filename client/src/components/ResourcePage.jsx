import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import LoadingState from './LoadingState.jsx';
import Modal from './Modal.jsx';
import PageHeader from './PageHeader.jsx';
import StatusBadge from './StatusBadge.jsx';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

function initialValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? '']));
}

function formatValue(value, field, record) {
  if (field.render) return field.render(value, record);
  if (field.type === 'date' && value) return new Date(value).toLocaleDateString();
  if (field.badge && value) return <StatusBadge>{value}</StatusBadge>;
  return value === 0 ? '0' : value || '—';
}

export default function ResourcePage({ config }) {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(initialValues(config.fields));
  const [saving, setSaving] = useState(false);
  const [detailExtra, setDetailExtra] = useState(null);
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(config.endpoint, {
        params: {
          page: pagination.page,
          limit: 10,
          ...(search ? { search } : {}),
          ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
        }
      });
      const rows = config.enrich ? await config.enrich(data.data) : data.data;
      setRecords(rows);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [config.endpoint, pagination.page, search, filters]);

  function openForm(record) {
    setForm(record
      ? Object.fromEntries(config.fields.map((field) => [field.name, field.type === 'date' && record[field.name] ? new Date(record[field.name]).toISOString().slice(0, 10) : record[field.name] ?? '']))
      : initialValues(config.fields));
    setModal(record ?? {});
  }

  async function openDetails(record) {
    setDetail(record);
    setDetailExtra(null);
    if (config.loadDetail) {
      try {
        setDetailExtra(await config.loadDetail(record));
      } catch (requestError) {
        setError(requestError.message);
      }
    }
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ''));
      if (modal?._id) await api.put(`${config.endpoint}/${modal._id}`, payload);
      else await api.post(config.endpoint, payload);
      setModal(null);
      setNotice(`${config.singular} ${modal?._id ? 'updated' : 'created'} successfully.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(record) {
    const action = config.removeVerb ?? 'Delete';
    const effect = config.removeVerb === 'Deactivate' ? 'Existing access records will be retained for audit history.' : 'This action cannot be undone.';
    if (!window.confirm(`${action} ${config.singular.toLowerCase()} "${config.name(record)}"? ${effect}`)) return;
    setError('');
    try {
      await api.delete(`${config.endpoint}/${record._id}`);
      setNotice(`${config.singular} ${action.toLowerCase()}d.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader eyebrow={config.eyebrow} title={config.title} description={config.description} actions={isAdmin && <button className="button button-primary" onClick={() => openForm(null)}><Plus size={17} /> Add {config.singular}</button>} />
      {notice && <div className="alert alert-success" role="status">{notice}<button className="alert-dismiss" onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
      {error && <div className="alert alert-error" role="alert">{error}<button className="alert-dismiss" onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
      <section className="card resource-card">
        <div className="table-toolbar">
          <div className="search-field"><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} placeholder={`Search ${config.title.toLowerCase()}…`} aria-label={`Search ${config.title}`} /></div>
          <div className="toolbar-right">{config.filters?.map((item) => <select key={item.key} value={filters[item.key] ?? ''} onChange={(event) => { setFilters({ ...filters, [item.key]: event.target.value }); setPagination((current) => ({ ...current, page: 1 })); }} aria-label={`Filter by ${item.label}`}><option value="">All {item.label}</option>{item.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>)}<span className="result-count">{pagination.total} results</span></div>
        </div>
        {loading ? <LoadingState /> : records.length === 0 ? <div className="empty-state"><div className="empty-icon"><Search size={21} /></div><h3>No {config.title.toLowerCase()} found</h3><p>{search || Object.values(filters).some(Boolean) ? 'Try adjusting your search or filters.' : `Add your first ${config.singular.toLowerCase()} to get started.`}</p>{!search && !Object.values(filters).some(Boolean) && isAdmin && <button className="button button-secondary" onClick={() => openForm(null)}><Plus size={16} /> Add {config.singular}</button>}</div> : <div className="table-scroll"><table className="data-table"><thead><tr>{config.columns.map((column) => <th key={column.name}>{column.label}</th>)}<th className="actions-heading">Actions</th></tr></thead><tbody>{records.map((record) => <tr key={record._id}>{config.columns.map((column) => <td key={column.name}>{formatValue(record[column.name], column, record)}</td>)}<td><div className="row-actions"><button title="View details" aria-label={`View ${config.name(record)}`} className="icon-button" onClick={() => openDetails(record)}><Eye size={16} /></button>{isAdmin && <><button title="Edit" aria-label={`Edit ${config.name(record)}`} className="icon-button" onClick={() => openForm(record)}><Pencil size={16} /></button>{!(config.removeVerb === 'Deactivate' && record.employmentStatus !== 'active') && <button title={config.removeVerb ?? 'Delete'} aria-label={`${config.removeVerb ?? 'Delete'} ${config.name(record)}`} className="icon-button icon-danger" onClick={() => remove(record)}><Trash2 size={16} /></button>}</>}</div></td></tr>)}</tbody></table></div>}
        {!loading && pagination.pages > 1 && <div className="pagination"><span>Page {pagination.page} of {pagination.pages}</span><div><button className="button button-secondary button-small" disabled={pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}>Previous</button><button className="button button-secondary button-small" disabled={pagination.page >= pagination.pages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}>Next</button></div></div>}
      </section>
      {modal !== null && <Modal title={`${modal?._id ? 'Edit' : 'Add'} ${config.singular}`} onClose={() => setModal(null)}><form className="form-grid" onSubmit={save}>{config.fields.map((field) => <label key={field.name} className={field.full ? 'form-full' : ''}>{field.label}{field.options ? <select required={field.required} value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}><option value="">Select…</option>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input required={field.required} type={field.type ?? 'text'} maxLength={field.maxLength} value={form[field.name]} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} placeholder={field.placeholder} />}</label>)}{error && <div className="alert alert-error form-full" role="alert">{error}</div>}<div className="modal-actions form-full"><button type="button" className="button button-secondary" onClick={() => setModal(null)}>Cancel</button><button disabled={saving} className="button button-primary">{saving ? 'Saving…' : 'Save changes'}</button></div></form></Modal>}
      {detail && <Modal title={`${config.singular} details`} onClose={() => setDetail(null)}><dl className="detail-list">{config.fields.map((field) => <div key={field.name}><dt>{field.label}</dt><dd>{formatValue(detail[field.name], field, detail)}</dd></div>)}</dl>{config.detailContent?.(detailExtra)}<div className="modal-actions"><button className="button button-secondary" onClick={() => setDetail(null)}>Close</button>{isAdmin && <button className="button button-primary" onClick={() => { setDetail(null); openForm(detail); }}>Edit details</button>}</div></Modal>}
    </div>
  );
}
