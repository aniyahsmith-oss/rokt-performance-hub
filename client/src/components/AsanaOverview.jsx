import { useState, useEffect } from 'react';

function isOverdue(due_on) {
  if (!due_on) return false;
  return new Date(due_on) < new Date(new Date().toDateString());
}

function isDueThisWeek(due_on) {
  if (!due_on) return false;
  const due = new Date(due_on);
  const today = new Date(new Date().toDateString());
  const weekOut = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  return due >= today && due <= weekOut;
}

function duePillClass(due_on) {
  if (!due_on) return 'due-pill due-pill-gray';
  if (isOverdue(due_on)) return 'due-pill due-pill-red';
  if (isDueThisWeek(due_on)) return 'due-pill due-pill-yellow';
  return 'due-pill due-pill-gray';
}

export default function AsanaOverview() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  async function fetchTasks() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/asana/tasks');
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTasks();
  }, []);

  const overdueTasks = tasks.filter((t) => isOverdue(t.due_on));
  const weekTasks = tasks.filter((t) => isDueThisWeek(t.due_on));

  const filtered =
    filter === 'overdue' ? overdueTasks : filter === 'week' ? weekTasks : tasks;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Asana Overview</h1>
          <p className="page-description">Live task view from your Asana project.</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchTasks} disabled={loading}>
          {loading && <span className="spinner" style={{ borderColor: 'rgba(30,94,255,0.3)', borderTopColor: 'var(--rokt-blue)' }} />}
          Refresh
        </button>
      </div>

      {error ? (
        <div className="alert alert-error">
          {error}. Make sure ASANA_ACCESS_TOKEN and either ASANA_PROJECT_ID or
          ASANA_WORKSPACE_ID are set in your .env file.
        </div>
      ) : (
        <>
          <div className="stat-cards">
            <div className="stat-card stat-blue">
              <div className="stat-value">{loading ? '—' : tasks.length}</div>
              <div className="stat-label">Open Tasks</div>
            </div>
            <div className="stat-card stat-yellow">
              <div className="stat-value">{loading ? '—' : weekTasks.length}</div>
              <div className="stat-label">Due This Week</div>
            </div>
            <div className="stat-card stat-red">
              <div className="stat-value">{loading ? '—' : overdueTasks.length}</div>
              <div className="stat-label">Overdue</div>
            </div>
          </div>

          <div className="filter-bar">
            {[
              ['all', 'All Tasks'],
              ['week', 'Due This Week'],
              ['overdue', 'Overdue'],
            ].map(([val, label]) => (
              <button
                key={val}
                className={`filter-btn ${filter === val ? 'active' : ''}`}
                onClick={() => setFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="card">
            {loading ? (
              <div className="loading-state">
                <span className="spinner spinner-lg" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">No tasks match this filter.</div>
            ) : (
              <div className="task-list">
                {filtered.map((task) => (
                  <div key={task.gid} className="task-row">
                    <div className="task-check" />
                    <div className="task-body">
                      <div className="task-name">
                        {task.permalink_url ? (
                          <a
                            href={task.permalink_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {task.name}
                          </a>
                        ) : (
                          <span>{task.name}</span>
                        )}
                      </div>
                      {task.assignee?.name && (
                        <div className="task-assignee">{task.assignee.name}</div>
                      )}
                      {task.notes && (
                        <div className="task-notes">
                          {task.notes.length > 120
                            ? task.notes.slice(0, 120) + '...'
                            : task.notes}
                        </div>
                      )}
                    </div>
                    {task.due_on && (
                      <div className={duePillClass(task.due_on)}>{task.due_on}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
