export default function StatusBadge({ children, tone }) {
  const value = String(children ?? '').toLowerCase().replaceAll('_', ' ');
  const selectedTone = tone ?? (
    ['active', 'approved', 'low'].includes(value) ? 'green'
      : ['pending', 'medium', 'on leave'].includes(value) ? 'amber'
        : ['critical', 'high', 'rejected', 'terminated', 'inactive', 'revoked'].includes(value) ? 'red'
          : 'blue'
  );
  return <span className={`status-badge badge-${selectedTone}`}>{children}</span>;
}
