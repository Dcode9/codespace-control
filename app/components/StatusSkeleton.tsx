export function StatusSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading codespace status">
      <div className="status-row">
        <div className="skeleton-block skeleton-badge" />
        <div className="skeleton-block skeleton-poll" />
      </div>

      <div className="meta-list" aria-hidden="true">
        <div className="meta-item meta-item-wide">
          <div className="skeleton-block skeleton-label" />
          <div className="skeleton-block skeleton-value" />
        </div>
        <div className="meta-item">
          <div className="skeleton-block skeleton-label" />
          <div className="skeleton-block skeleton-value" />
        </div>
        <div className="meta-item">
          <div className="skeleton-block skeleton-label" />
          <div className="skeleton-block skeleton-value" />
        </div>
      </div>

      <div className="action-bar" aria-hidden="true">
        <div className="skeleton-block skeleton-btn" />
        <div className="skeleton-block skeleton-btn" />
      </div>
    </div>
  );
}
