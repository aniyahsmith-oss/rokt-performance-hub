import { useState, useEffect } from 'react';
import LogPerformance from './components/LogPerformance';
import PerformanceHistory from './components/PerformanceHistory';
import Suggestions from './components/Suggestions';
import AsanaOverview from './components/AsanaOverview';

export default function App() {
  const [activeTab, setActiveTab] = useState('log');
  const [entries, setEntries] = useState([]);
  const [health, setHealth] = useState({ anthropic: false, asana: false });
  const [selectedEntry, setSelectedEntry] = useState(null);

  useEffect(() => {
    fetch('/api/performance')
      .then((r) => r.json())
      .then(setEntries)
      .catch(console.error);

    fetch('/api/health')
      .then((r) => r.json())
      .then(setHealth)
      .catch(console.error);
  }, []);

  function handleLogged(entry) {
    setEntries((prev) => [entry, ...prev]);
  }

  function handleDelete(id) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  function handleGenerateSuggestions(entry) {
    setSelectedEntry(entry);
    setActiveTab('suggestions');
  }

  const tabs = [
    { id: 'log', label: 'Log Performance' },
    { id: 'history', label: 'Performance History', badge: entries.length },
    { id: 'suggestions', label: 'AI Suggestions' },
    { id: 'asana', label: 'Asana Overview' },
  ];

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <div className="logomark">R</div>
          <span className="app-title">Rokt Performance Hub</span>
        </div>
        <div className="header-badges">
          <span className={`status-badge ${health.anthropic ? 'connected' : 'disconnected'}`}>
            AI {health.anthropic ? 'Connected' : 'Disconnected'}
          </span>
          <span className={`status-badge ${health.asana ? 'connected' : 'disconnected'}`}>
            Asana {health.asana ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </header>

      <nav className="app-nav">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.badge > 0 && <span className="tab-badge">{tab.badge}</span>}
          </button>
        ))}
      </nav>

      <main className="app-main">
        {activeTab === 'log' && <LogPerformance onLogged={handleLogged} />}
        {activeTab === 'history' && (
          <PerformanceHistory
            entries={entries}
            onDelete={handleDelete}
            onGenerateSuggestions={handleGenerateSuggestions}
          />
        )}
        {activeTab === 'suggestions' && (
          <Suggestions
            entries={entries}
            initialEntry={selectedEntry}
            onEntryConsumed={() => setSelectedEntry(null)}
          />
        )}
        {activeTab === 'asana' && <AsanaOverview />}
      </main>
    </div>
  );
}
