import { useState, useEffect } from 'react';

const INNER_TABS = [
  { id: 'linkedin', label: 'LinkedIn Posts' },
  { id: 'amreposts', label: 'AM Reposts' },
  { id: 'optimizations', label: 'Optimizations' },
  { id: 'ideas', label: 'Next Ideas' },
];

export default function Suggestions({ entries, initialEntry, onEntryConsumed }) {
  const [selectedId, setSelectedId] = useState('');
  const [asanaTasks, setAsanaTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('linkedin');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    fetch('/api/asana/tasks')
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) setAsanaTasks(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialEntry) {
      setSelectedId(initialEntry.id);
      setSuggestions(null);
      setError('');
      onEntryConsumed();
    }
  }, [initialEntry]);

  const selectedEntry = entries.find((e) => e.id === selectedId);

  async function handleGenerate() {
    if (!selectedEntry) return;
    setLoading(true);
    setError('');
    setSuggestions(null);
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entry: selectedEntry, asanaTasks }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSuggestions(data);
      setActiveTab('linkedin');
    } catch (err) {
      setError(err.message || 'Failed to generate suggestions. Check your ANTHROPIC_API_KEY.');
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text, id) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(''), 2000);
    } catch {}
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Suggestions</h1>
          <p className="page-description">
            Generate content recommendations from your performance data.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="suggestions-controls">
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Select Performance Entry</label>
            <select
              className="form-select"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setSuggestions(null);
                setError('');
              }}
            >
              <option value="">Choose an entry...</option>
              {entries.map((e) => (
                <option key={e.id} value={e.id}>
                  {new Date(e.createdAt).toLocaleDateString()} — {e.title}
                </option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleGenerate}
            disabled={!selectedId || loading}
          >
            {loading && <span className="spinner" />}
            {loading ? 'Generating...' : 'Generate Suggestions'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: '4px' }}>
          {error}
        </div>
      )}

      {loading && (
        <div className="loading-state">
          <span className="spinner spinner-lg" />
          <p>Analyzing performance data and generating suggestions...</p>
        </div>
      )}

      {suggestions && !loading && (
        <>
          <div className="summary-banner">
            <div className="summary-label">Performance Summary</div>
            <p className="summary-text">{suggestions.performanceSummary}</p>
          </div>

          <div className="card inner-tabs-card">
            <div className="inner-tabs">
              {INNER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  className={`inner-tab ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inner-tab-content">
              {activeTab === 'linkedin' && (
                <div className="posts-grid">
                  {suggestions.linkedinPosts?.map((post, i) => (
                    <div key={i} className="post-card">
                      <div className="post-header">
                        <span className="post-variant">{post.variant}</span>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            copyText(
                              `${post.hook}\n\n${post.body}\n\n${post.cta}`,
                              `li-${i}`
                            )
                          }
                        >
                          {copied === `li-${i}` ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <p className="post-hook">{post.hook}</p>
                      <p className="post-body">{post.body}</p>
                      <span className="cta-chip">{post.cta}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'amreposts' && (
                <div className="reposts-grid">
                  {suggestions.amReposts?.map((repost, i) => (
                    <div key={i} className="repost-card">
                      <div className="post-header">
                        <span className="persona-label">{repost.persona}</span>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyText(repost.suggestedCaption, `am-${i}`)}
                        >
                          {copied === `am-${i}` ? 'Copied!' : 'Copy Caption'}
                        </button>
                      </div>
                      <p className="repost-intro">{repost.intro}</p>
                      <ul className="talking-points">
                        {repost.talkingPoints?.map((pt, j) => (
                          <li key={j}>{pt}</li>
                        ))}
                      </ul>
                      <blockquote className="suggested-caption">
                        {repost.suggestedCaption}
                      </blockquote>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'optimizations' && (
                <div className="optimizations-grid">
                  {suggestions.optimizationSuggestions?.map((opt, i) => (
                    <div key={i} className="optimization-card">
                      <div className="opt-area">{opt.area}</div>
                      <div className="opt-section">
                        <span className="opt-label">What the data tells us</span>
                        <p>{opt.insight}</p>
                      </div>
                      <div className="opt-section">
                        <span className="opt-label">Recommendation</span>
                        <p>{opt.recommendation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'ideas' && (
                <div className="ideas-grid">
                  {suggestions.nextContentIdeas?.map((idea, i) => (
                    <div key={i} className="idea-card">
                      <span className="type-badge type-blue">{idea.type}</span>
                      <h3 className="idea-title">{idea.title}</h3>
                      <p className="idea-rationale">{idea.rationale}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {!loading && !suggestions && !error && entries.length === 0 && (
        <div className="card">
          <div className="empty-state">
            Log a performance entry first, then come back here to generate suggestions.
          </div>
        </div>
      )}
    </div>
  );
}
