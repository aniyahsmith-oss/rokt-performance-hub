import { useState } from 'react';

const CONTENT_TYPES = [
  { value: 'blog', label: 'Blog Post' },
  { value: 'social', label: 'Social Media' },
  { value: 'case-study', label: 'Case Study' },
  { value: 'paid', label: 'Paid Media' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'email', label: 'Email' },
];

const EMPTY_FORM = {
  contentType: 'blog',
  publishDate: '',
  title: '',
  url: '',
  impressions: '',
  clicks: '',
  ctr: '',
  engagementRate: '',
  spend: '',
  conversions: '',
  additionalNotes: '',
};

export default function LogPerformance({ onLogged }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'impressions' || name === 'clicks') {
        const imp = parseFloat(name === 'impressions' ? value : prev.impressions);
        const clk = parseFloat(name === 'clicks' ? value : prev.clicks);
        if (imp > 0 && !isNaN(clk)) {
          next.ctr = ((clk / imp) * 100).toFixed(2);
        } else {
          next.ctr = '';
        }
      }
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Server error');
      const entry = await res.json();
      onLogged(entry);
      setForm(EMPTY_FORM);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3500);
    } catch {
      setError('Failed to save entry. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isPaid = form.contentType === 'paid';
  const ctrIsAutoCalc = !!(form.impressions && form.clicks);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Log Performance</h1>
          <p className="page-description">
            Record content performance metrics for tracking and AI analysis.
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="form">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Content Type</label>
              <select
                name="contentType"
                value={form.contentType}
                onChange={handleChange}
                className="form-select"
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Publish Date</label>
              <input
                type="date"
                name="publishDate"
                value={form.publishDate}
                onChange={handleChange}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              Title <span className="required">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="Enter content title"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">URL</label>
            <input
              type="url"
              name="url"
              value={form.url}
              onChange={handleChange}
              placeholder="https://"
              className="form-input"
            />
          </div>

          <div className="form-section-title">Performance Metrics</div>

          <div className="form-row form-row-3">
            <div className="form-group">
              <label className="form-label">Impressions</label>
              <input
                type="number"
                name="impressions"
                value={form.impressions}
                onChange={handleChange}
                placeholder="0"
                min="0"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Clicks</label>
              <input
                type="number"
                name="clicks"
                value={form.clicks}
                onChange={handleChange}
                placeholder="0"
                min="0"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">CTR (%)</label>
              <input
                type="text"
                name="ctr"
                value={form.ctr}
                onChange={handleChange}
                placeholder="Auto-calculated"
                readOnly={ctrIsAutoCalc}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Engagement Rate (%)</label>
            <input
              type="number"
              name="engagementRate"
              value={form.engagementRate}
              onChange={handleChange}
              placeholder="0.00"
              step="0.01"
              min="0"
              className="form-input"
            />
          </div>

          {isPaid && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Spend ($)</label>
                <input
                  type="number"
                  name="spend"
                  value={form.spend}
                  onChange={handleChange}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Conversions</label>
                <input
                  type="number"
                  name="conversions"
                  value={form.conversions}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  className="form-input"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Additional Notes</label>
            <textarea
              name="additionalNotes"
              value={form.additionalNotes}
              onChange={handleChange}
              placeholder="Any context, learnings, or notes about this content..."
              className="form-textarea"
              rows={4}
            />
          </div>

          {success && (
            <div className="alert alert-success">Entry logged successfully.</div>
          )}
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
            >
              {loading && <span className="spinner" />}
              {loading ? 'Saving...' : 'Log Performance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
