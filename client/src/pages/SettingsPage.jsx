import { Check, Save, UserRound } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const { data } = await api.patch('/auth/me', { name });
      const updated = data.data;
      sessionStorage.setItem('accessaudit-user', JSON.stringify(updated));
      setUser(updated);
      setNotice('Profile saved successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeader eyebrow="PREFERENCES" title="Settings" description="Manage your profile and organization workspace details." />
      {notice && <div className="alert alert-success"><Check size={17} />{notice}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <section className="card settings-card"><div className="settings-section-head"><span className="settings-icon"><UserRound size={19} /></span><div><h2>Profile information</h2><p className="muted">Update the name displayed across your audit workspace.</p></div></div><form className="settings-form" onSubmit={save}><label>Full name<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Work email<input disabled value={user?.email ?? ''} /></label><label>Workspace role<input disabled value={user?.role ?? ''} /></label><div className="settings-footer"><p className="muted">Email and role changes are managed by an administrator.</p><button className="button button-primary" disabled={saving}><Save size={16} />{saving ? 'Saving…' : 'Save changes'}</button></div></form></section>
      <section className="card settings-card"><div className="settings-section-head"><span className="settings-icon"><UserRound size={19} /></span><div><h2>Organization</h2><p className="muted">Workspace settings for this AccessAudit instance.</p></div></div><div className="organization-details"><div><span>Organization name</span><strong>Organization workspace</strong></div><div><span>Environment</span><strong>Access governance workspace</strong></div><div><span>Risk scoring</span><strong>Rule-based · explainable</strong></div></div><p className="settings-note">Organization-wide settings are currently read-only in this MVP.</p></section>
    </div>
  );
}
