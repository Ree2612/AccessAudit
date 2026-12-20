import {
  Activity, ArrowRight, Boxes, CircleAlert, Clock3, ShieldAlert, ShieldCheck, Users,
  Fingerprint, LockKeyhole
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip
} from 'recharts';
import PageHeader from '../components/PageHeader.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import api from '../services/api.js';

function RiskTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const [entry] = payload;
  return (
    <div className="chart-tooltip">
      <span className="legend-dot" style={{ backgroundColor: entry.payload.fill }} />
      <span>{entry.name}</span>
      <strong>{entry.value}</strong>
      <small>employees</small>
    </div>
  );
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setDashboard(data.data))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading your security overview…" />;
  if (error) return <div className="alert alert-error" role="alert">{error} <button className="inline-action" onClick={() => window.location.reload()}>Retry</button></div>;

  const stats = [
    { label: 'Total employees', value: dashboard.totalEmployees, icon: Users, tone: 'blue', foot: `${dashboard.activeEmployees} currently active` },
    { label: 'Connected applications', value: dashboard.totalApplications, icon: Boxes, tone: 'violet', foot: 'Systems in governance scope' },
    { label: 'Active assignments', value: dashboard.activeAssignments, icon: ShieldCheck, tone: 'green', foot: 'Across connected systems' },
    { label: 'Pending reviews', value: dashboard.pendingReviews, icon: Clock3, tone: 'amber', foot: 'Awaiting reviewer action' }
  ];
  const riskData = Object.entries(dashboard.riskDistribution).map(([name, value], index) => ({
    name: name[0].toUpperCase() + name.slice(1), value, fill: ['#34d399', '#fbbf24', '#fb923c', '#fb7185'][index]
  }));
  const elevatedRiskUsers = dashboard.highRiskUsers + dashboard.criticalRiskUsers;
  const reviewData = [
    { name: 'Approved', value: dashboard.reviewCompletion.approved },
    { name: 'Pending', value: dashboard.reviewCompletion.pending },
    { name: 'Rejected', value: dashboard.reviewCompletion.rejected }
  ];

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="hero-eyebrow"><span className="hero-live-dot" /> ACCESS ASSURANCE OVERVIEW</div>
          <h1>Identity posture,<br /><span>in clear focus.</span></h1>
          <p>One workspace to understand access, review privilege and reduce identity risk across your organization.</p>
          <div className="hero-signal-row"><span><Fingerprint size={15} /> {dashboard.totalEmployees} identities tracked</span><i /><span><LockKeyhole size={14} /> {dashboard.activeAssignments} active grants</span></div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-orbit orbit-outer" /><div className="hero-orbit orbit-inner" />
          <svg className="hero-shield-svg" viewBox="0 0 220 220" fill="none">
            <defs>
              <linearGradient id="shield-fill" x1="36" y1="26" x2="182" y2="196" gradientUnits="userSpaceOnUse"><stop stopColor="#31D7E8" stopOpacity=".23" /><stop offset="1" stopColor="#6366F1" stopOpacity=".08" /></linearGradient>
              <linearGradient id="shield-line" x1="40" y1="34" x2="178" y2="184" gradientUnits="userSpaceOnUse"><stop stopColor="#8CF6FA" /><stop offset="1" stopColor="#7581F8" /></linearGradient>
              <filter id="shield-glow" x="30" y="24" width="160" height="180" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="7" /></filter>
            </defs>
            <path d="M110 32 166 53v45c0 37-22 66-56 84-34-18-56-47-56-84V53l56-21Z" fill="#22D3EE" opacity=".16" filter="url(#shield-glow)" />
            <path d="M110 32 166 53v45c0 37-22 66-56 84-34-18-56-47-56-84V53l56-21Z" fill="url(#shield-fill)" stroke="url(#shield-line)" strokeWidth="1.7" />
            <path d="m83 108 18 18 37-40" stroke="#9AF3F5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M52 63 26 49m142 14 26-14M55 150l-22 15m132-15 22 15" stroke="#3B7185" strokeWidth="1.2" strokeDasharray="3 5" />
            <circle cx="25" cy="48" r="5" fill="#22D3EE" /><circle cx="195" cy="48" r="4" fill="#818CF8" /><circle cx="32" cy="166" r="4" fill="#818CF8" /><circle cx="186" cy="165" r="5" fill="#22D3EE" />
          </svg>
          <div className="hero-chip chip-top"><span /> GOVERNANCE ACTIVE</div>
          <div className="hero-chip chip-bottom"><ShieldCheck size={14} /> Every grant accountable</div>
        </div>
        <div className={`hero-risk ${elevatedRiskUsers ? 'hero-risk-alert' : ''}`}>
          <span className="hero-risk-label">ELEVATED RISK</span>
          <strong>{elevatedRiskUsers.toString().padStart(2, '0')}</strong>
          <span>{dashboard.criticalRiskUsers} critical <i /> {dashboard.highRiskUsers} high</span>
          <Link to="/risk">Review findings <ArrowRight size={14} /></Link>
        </div>
        <div className="hero-grid-pattern" />
      </section>
      {dashboard.criticalRiskUsers > 0 && <div className="alert alert-critical"><ShieldAlert size={19} /><div><strong>{dashboard.criticalRiskUsers} critical risk user{dashboard.criticalRiskUsers === 1 ? '' : 's'} identified</strong><span>Review elevated or inactive-user access as soon as possible.</span></div><Link to="/risk">Review risks <ArrowRight size={15} /></Link></div>}
      <section className="stats-grid">
        {stats.map(({ label, value, icon: Icon, tone, foot }) => <article className="stat-card" key={label}>
          <div className="stat-card-top"><span>{label}</span><span className={`stat-icon icon-${tone}`}><Icon size={18} /></span></div>
          <div className="stat-value">{value.toLocaleString()}</div><div className="stat-foot"><span>{foot}</span></div>
        </article>)}
      </section>
      <section className="dashboard-grid">
        <article className="card chart-card">
          <div className="card-heading"><div><h2>Risk distribution</h2><p className="muted">Employees by current rule-based risk level</p></div><Link className="text-link" to="/risk">View analysis <ArrowRight size={15} /></Link></div>
          <div className="risk-chart-wrap">
            <div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={riskData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={88} paddingAngle={3} stroke="none" animationDuration={850}>{riskData.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie><Tooltip content={<RiskTooltip />} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{riskData.reduce((total, item) => total + item.value, 0)}</strong><span>employees</span></div></div>
            <div className="chart-legend">{riskData.map((item) => <div key={item.name}><span className="legend-dot" style={{ backgroundColor: item.fill }} /><span>{item.name}</span><strong>{item.value}</strong></div>)}</div>
          </div>
        </article>
        <article className="card chart-card review-card">
          <div className="card-heading"><div><h2>Access review status</h2><p className="muted">Current review workflow breakdown</p></div><Link className="text-link" to="/reviews">Open reviews <ArrowRight size={15} /></Link></div>
          <div className="review-summary"><div className="review-total">{reviewData.reduce((total, item) => total + item.value, 0)}<span>Total reviews</span></div><div className="review-bars">{reviewData.map((item, index) => <div className="review-bar-row" key={item.name}><div><span>{item.name}</span><strong>{item.value}</strong></div><div className="progress-track"><span style={{ width: `${reviewData.reduce((sum, entry) => sum + entry.value, 0) ? (item.value / reviewData.reduce((sum, entry) => sum + entry.value, 0)) * 100 : 0}%`, background: ['#2563eb', '#f0a52b', '#d93c52'][index] }} /></div></div>)}</div></div>
          <div className="chart-note"><Activity size={15} /> Review completion data is calculated from stored review decisions.</div>
        </article>
      </section>
      <section className="dashboard-grid lower-grid">
        <article className="card table-card">
          <div className="card-heading"><div><h2>Recent activity</h2><p className="muted">Latest actions in your workspace</p></div><Link className="text-link" to="/activity">View all <ArrowRight size={15} /></Link></div>
          {!dashboard.recentActivity.length ? <div className="empty-inline">No activity recorded yet.</div> : <div className="activity-list">{dashboard.recentActivity.slice(0, 5).map((activity) => <div className="activity-row" key={activity._id}><span className="activity-dot"><Activity size={15} /></span><div className="activity-description"><strong>{activity.description}</strong><span>{activity.actor?.name ?? 'System'} · {new Date(activity.createdAt).toLocaleString()}</span></div></div>)}</div>}
        </article>
        <article className="card table-card">
          <div className="card-heading"><div><h2>Pending access requests</h2><p className="muted">Requests awaiting a decision</p></div><Link className="text-link" to="/reviews">View all <ArrowRight size={15} /></Link></div>
          {!dashboard.recentRequests.length ? <div className="empty-inline">No pending requests. You're all caught up.</div> : <div className="request-list">{dashboard.recentRequests.map((item) => <div className="request-row" key={item._id}><div className="request-avatar">{item.employee?.fullName?.slice(0, 1) ?? '?'}</div><div className="request-main"><strong>{item.employee?.fullName ?? 'Employee'}</strong><span>{item.application?.name ?? 'Application'} · {item.requestedRole}</span></div><StatusBadge>pending</StatusBadge></div>)}</div>}
        </article>
      </section>
      <section className="card security-alerts-card">
        <div className="card-heading"><div><h2>Security alerts</h2><p className="muted">High and critical users flagged by current risk rules</p></div><Link className="text-link" to="/risk">Open risk register <ArrowRight size={15} /></Link></div>
        {!dashboard.securityAlerts.length ? <div className="empty-inline">No high or critical risk alerts at this time.</div> : <div className="security-alert-list">{dashboard.securityAlerts.map((risk) => <div key={risk.employeeId}><span className={`risk-level-dot dot-${risk.level.toLowerCase()}`} /><div><strong>{risk.fullName ?? 'Employee'} · {risk.level} risk</strong><span>{risk.reasons[0]}</span></div><Link to="/risk" aria-label={`Review risk for ${risk.fullName ?? 'employee'}`}><ArrowRight size={16} /></Link></div>)}</div>}
      </section>
      <section className="alert-strip"><div className="alert-strip-icon"><CircleAlert size={19} /></div><div><strong>Rule-based risk insights</strong><p>Risk levels are based on access privileges, employment status, application counts and review age—not real-time monitoring.</p></div><Link to="/risk">How scoring works <ArrowRight size={15} /></Link></section>
    </div>
  );
}
