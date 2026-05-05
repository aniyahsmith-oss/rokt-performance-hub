import { Fragment, useState } from 'react';

const TYPE_COLOR = {
  blog: 'blue',
  social: 'green',
  'case-study': 'purple',
  paid: 'yellow',
  webinar: 'orange',
  email: 'teal',
};

const TYPE_LABEL = {
  blog: 'Blog',
  social: 'Social',
  'case-study': 'Case Study',
  paid: 'Paid',
  webinar: 'Webinar',
  email: 'Email',
};

function fmt(n) {
  const num = parseFloat(n);
  if (isNaN(num) || n === '' || n === null || n === undefined) return '—';
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return num.toLocaleString();
}

export default function PerformanceHistory({ entries, onDelete, onGenerateSuggestions }) {
  const [expanded, setExpanded] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function handleDelete(id) {
    try {
      await fetch(`/api/performance/${id}`, { method: 'DELETE' });
      onDelete(id);
    } finally {
      setConfirmDelete(null);
    }
  }

  if (entries.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Performance History</h1>
            <p className="page-description">No entries logged yet.</p>
          </div>
        </div>
        <div className="card">
          <div className="empty-state">
            Log your first piece of content to start tracking performance.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Performance History</h1>
          <p className="page-description">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} logged
          </p>
        </div>
      </div>

      <div className="card table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Date Logged</th>
              <th>Type</th>
              <th>Title</th>
              <th>Impressions</th>
              <th>Clicks</th>
              <th>CTR</th>
              <th>Eng. Rate</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const isExpanded = expanded === entry.id;
              return (
                <Fragment key={entry.id}>
                  <tr
                    className={`table-row${isExpanded ? ' row-expanded' : ''}`}
                    onClick={() => setExpanded(isExpanded ? null : entry.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{new Date(entry.createdAt).toLocaleDateString()}</td>
                    <td>
                      <span
                        className={`type-badge type-${TYPE_COLOR[entry.contentType] || 'blue'}`}
                      >
                        {TYPE_LABEL[entry.contentType] || entry.contentType}
                      </span>
                    </td>
                    <td>
                      <div className="title-cell">
                        <span className="entry-title">{entry.title}</span>
                        {entry.url && (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noreferrer"
                            className="entry-link"
                            onClick={(e) => e.stopPropagation()}
                            title="Open URL"
                          >
                            ↗
                          </a>
                        )}
                      </div>
                    </td>
                    <td>{fmt(entry.impressions)}</td>
                    <td>{fmt(entry.clicks)}</td>
                    <td>{entry.ctr ? `${entry.ctr}%` : '—'}</td>
                    <td>{entry.engagementRate ? `${entry.engagementRate}%` : '—'}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onGenerateSuggestions(entry)}
                        >
                          Suggestions
                        </button>
                        {confirmDelete === entry.id ? (
                          <>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(entry.id)}
                            >
                              Confirm
                            </button>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDelete(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setConfirmDelete(entry.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="expand-row">
                      <td colSpan={8}>
                        <div className="expand-content">
                          <div className="expand-grid">
                            {entry.publishDate && (
                              <div className="expand-item">
                                <span className="expand-label">Publish Date</span>
                                <span>{entry.publishDate}</span>
                              </div>
                            )}
                            {entry.spend && (
                              <div className="expand-item">
                                <span className="expand-label">Spend</span>
                                <span>${parseFloat(entry.spend).toLocaleString()}</span>
                              </div>
                            )}
                            {entry.conversions && (
                              <div className="expand-item">
                                <span className="expand-label">Conversions</span>
                                <span>{entry.conversions}</span>
                              </div>
                            )}
                          </div>
                          {entry.additionalNotes && (
                            <div className="expand-notes">
                              <span className="expand-label">Notes</span>
                              <p>{entry.additionalNotes}</p>
                            </div>
                          )}
                          {!entry.publishDate && !entry.spend && !entry.conversions && !entry.additionalNotes && (
                            <p style={{ color: 'var(--rokt-gray-400)', fontSize: '13px' }}>
                              No additional details recorded.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
