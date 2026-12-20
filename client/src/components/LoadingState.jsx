export default function LoadingState({ label = 'Loading data…' }) {
  return <div className="loading-state" role="status" aria-live="polite"><span className="spinner" /><span>{label}</span></div>;
}
