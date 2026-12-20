import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import LoadingState from '../components/LoadingState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import api from '../services/api.js';

export default function RiskPage() {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('');

  useEffect(() => {
    api.get('/risks')
      .then(({ data }) => setRisks(data.data))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const visible = risks.filter((risk) => !level || risk.level === level);
  const critical = risks.filter((risk) => risk.level === 'Critical').length;
  const high = risks.filter((risk) => risk.level === 'High').length;
  const medium = risks.filter((risk) => risk.level === 'Medium').length;
  const low = risks.filter((risk) => risk.level === 'Low').length;
  const distribution = [
    { label: 'Critical', value: critical, color: '#fb7185' },
    { label: 'High', value: high, color: '#fb923c' },
    { label: 'Medium', value: medium, color: '#fbbf24' },
    { label: 'Low', value: low, color: '#34d399' }
  ];

  return (
    <div className="page-stack">
      <PageHeader eyebrow="EXPLAINABLE SECURITY" title="Risk analysis" description="Rule-based insights highlight access that may need human review." actions={<span className="date-stamp">Rules updated · Current policy</span>} />
      <div className="risk-notice"><ShieldAlert size={19} /><div><strong>Transparent, rule-based scoring</strong><p>Signals include inactive employment with active access, elevated roles, unusually many applications and assignments overdue for review. This is not real-time monitoring or AI.</p></div></div>
      <div className="risk-summary-cards"><div className="card risk-kpi"><div className="risk-kpi-heading"><span className="risk-level-dot dot-critical" />Critical risk</div><strong>{critical}</strong><span>Immediate review recommended</span></div><div className="card risk-kpi"><div className="risk-kpi-heading"><span className="risk-level-dot dot-high" />High risk</div><strong>{high}</strong><span>Prioritize these users</span></div><div className="card risk-kpi"><div className="risk-kpi-heading"><span className="risk-level-dot dot-medium" />Employees assessed</div><strong>{risks.length}</strong><span>Scored from current records</span></div></div>
      <section className="card risk-distribution-card">
        <div className="risk-distribution-head"><div><h2>Risk distribution</h2><p>Current employee scores across all four policy bands</p></div><span>{risks.length} assessed</span></div>
        <div className="risk-distribution-bar" role="img" aria-label={distribution.map((item) => `${item.label}: ${item.value}`).join(', ')}>{distribution.map((item) => <span key={item.label} style={{ width: `${risks.length ? item.value / risks.length * 100 : 0}%`, backgroundColor: item.color }} />)}</div>
        <div className="risk-distribution-legend">{distribution.map((item) => <div key={item.label}><i style={{ backgroundColor: item.color }} /><span>{item.label}</span><strong>{item.value}</strong></div>)}</div>
      </section>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <section className="card resource-card">
        <div className="table-toolbar"><div><h2 className="table-section-title">Employee risk register</h2><p className="muted table-subtitle">Every score includes the signals and suggested next steps.</p></div><select aria-label="Filter by risk level" value={level} onChange={(event) => setLevel(event.target.value)}><option value="">All risk levels</option>{['Critical', 'High', 'Medium', 'Low'].map((item) => <option key={item}>{item}</option>)}</select></div>
        {loading ? <LoadingState /> : visible.length === 0 ? <div className="empty-state"><div className="empty-icon"><ShieldAlert size={21} /></div><h3>No risk findings</h3><p>No employees match the current risk filter.</p></div> : <div className="risk-register">{visible.map((risk) => <article className={`risk-row risk-row-${risk.level.toLowerCase()}`} key={risk.employeeId}><div className="risk-person"><span className={`risk-person-avatar risk-avatar-${risk.level.toLowerCase()}`}>{risk.fullName?.slice(0, 1) ?? 'E'}</span><div><strong>{risk.fullName ?? 'Employee record'}</strong><span>{[risk.employeeId, risk.department, risk.jobTitle].filter(Boolean).join(' · ') || risk.employeeId}</span></div></div><div className="risk-score"><strong>{risk.score}</strong><span>/ 100</span></div><StatusBadge>{risk.level}</StatusBadge><div className="risk-explanations"><strong>Why flagged</strong>{risk.reasons.length ? <ul>{risk.reasons.map((reason) => <li key={reason}><AlertTriangle size={14} />{reason}</li>)}</ul> : <span className="muted">No elevated risk indicators found.</span>}</div><div className="risk-explanations remediation"><strong>Recommended actions</strong>{risk.recommendations.length ? <ul>{risk.recommendations.map((recommendation) => <li key={recommendation}><ArrowRight size={14} />{recommendation}</li>)}</ul> : <span className="muted">Continue regular access reviews.</span>}</div></article>)}</div>}
      </section>
      <div className="risk-rule-foot"><strong>Scoring thresholds:</strong> Low 0–29 · Medium 30–59 · High 60–79 · Critical 80–100. Scores are capped at 100 and use the latest records available in the database.</div>
    </div>
  );
}
