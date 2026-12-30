import { useEffect, useState, useCallback } from "react";

const FILTERS = ["ALL", "INFO", "WARNING", "CRITICAL"];

const DEFAULT_FORM = {
  level: "WARNING",
  source: "",
  eventType: "LOGIN_FAILED",
  message: "",
};

function formatTimestamp(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString();
}

export default function App() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    info: 0,
    warning: 0,
    critical: 0,
    suspiciousActivity: { detected: false, alerts: [] },
  });
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchDashboardData = useCallback(async (selectedFilter) => {
    setLoading(true);
    setError("");

    try {
      const logsUrl =
        selectedFilter === "ALL"
          ? "/api/logs"
          : `/api/logs?level=${encodeURIComponent(selectedFilter)}`;

      const [logsRes, statsRes] = await Promise.all([
        fetch(logsUrl),
        fetch("/api/logs/stats"),
      ]);

      if (!logsRes.ok || !statsRes.ok) {
        throw new Error("Could not load data from the LogWatch backend.");
      }

      const [logsData, statsData] = await Promise.all([
        logsRes.json(),
        statsRes.json(),
      ]);

      setLogs(logsData);
      setStats(statsData);
    } catch (err) {
      setError(
        err.message || "Unable to connect to backend API. Check if the server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(filter);
  }, [filter, fetchDashboardData]);

  const suspiciousSources = new Set(
    (stats.suspiciousActivity?.alerts || []).map((alert) => alert.source)
  );

  async function handleAddLog(e) {
    e.preventDefault();
    setFormError("");

    if (!formData.source.trim() || !formData.message.trim()) {
      setFormError("Please enter both a source and a message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to add demo log.");
      }

      setFormData(DEFAULT_FORM);
      setShowForm(false);
      await fetchDashboardData(filter);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>LogWatch</h1>
          <p className="subtitle">
            Server Activity Monitor &middot; Simulated demo dashboard
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchDashboardData(filter)}
            disabled={loading}
          >
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowForm((prev) => !prev)}
          >
            {showForm ? "Cancel" : "+ Add Demo Log"}
          </button>
        </div>
      </header>

      {error && (
        <div className="banner banner-error" role="alert">
          <strong>Connection Error:</strong> {error}
        </div>
      )}

      {stats.suspiciousActivity?.detected && (
        <section className="banner banner-suspicious" role="alert">
          <div className="banner-title">Suspicious Activity Detected</div>
          <ul className="alert-list">
            {stats.suspiciousActivity.alerts.map((alert) => (
              <li key={alert.source}>{alert.message}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="summary-grid" aria-label="Log summary">
        <div className="card card-total">
          <span className="card-label">Total Logs</span>
          <strong className="card-value">{stats.total}</strong>
        </div>
        <div className="card card-info">
          <span className="card-label">Info</span>
          <strong className="card-value">{stats.info}</strong>
        </div>
        <div className="card card-warning">
          <span className="card-label">Warnings</span>
          <strong className="card-value">{stats.warning}</strong>
        </div>
        <div className="card card-critical">
          <span className="card-label">Critical</span>
          <strong className="card-value">{stats.critical}</strong>
        </div>
      </section>

      {showForm && (
        <section className="panel form-panel">
          <h2>Add Demo Log Entry</h2>
          <form className="log-form" onSubmit={handleAddLog}>
            <div className="form-group">
              <label htmlFor="log-level">Severity</label>
              <select
                id="log-level"
                value={formData.level}
                onChange={(e) =>
                  setFormData({ ...formData, level: e.target.value })
                }
              >
                <option value="INFO">INFO</option>
                <option value="WARNING">WARNING</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="log-source">Source (user / IP / service)</label>
              <input
                id="log-source"
                type="text"
                placeholder="e.g. 192.168.1.99"
                value={formData.source}
                onChange={(e) =>
                  setFormData({ ...formData, source: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="log-event-type">Event Type</label>
              <select
                id="log-event-type"
                value={formData.eventType}
                onChange={(e) =>
                  setFormData({ ...formData, eventType: e.target.value })
                }
              >
                <option value="LOGIN_FAILED">LOGIN_FAILED</option>
                <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
                <option value="SERVICE_STARTED">SERVICE_STARTED</option>
                <option value="HIGH_CPU">HIGH_CPU</option>
                <option value="SUSPICIOUS_ACCESS">SUSPICIOUS_ACCESS</option>
                <option value="GENERAL">GENERAL</option>
              </select>
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="log-message">Message</label>
              <input
                id="log-message"
                type="text"
                placeholder="e.g. Failed login attempt for user guest"
                value={formData.message}
                onChange={(e) =>
                  setFormData({ ...formData, message: e.target.value })
                }
                required
              />
            </div>

            {formError && <p className="form-error">{formError}</p>}

            <div className="form-submit">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Save Log"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2>Activity Logs</h2>
          <div className="filter-group" role="group" aria-label="Filter by severity">
            {FILTERS.map((level) => (
              <button
                key={level}
                type="button"
                className={`filter-btn ${filter === level ? "active" : ""}`}
                onClick={() => setFilter(level)}
              >
                {level === "ALL"
                  ? "All"
                  : level.charAt(0) + level.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="status-text">Loading activity logs...</p>
        ) : logs.length === 0 ? (
          <p className="status-text">No logs found for this filter.</p>
        ) : (
          <div className="table-wrapper">
            <table className="log-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Severity</th>
                  <th>Source</th>
                  <th>Event Type</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isFlagged =
                    log.eventType === "LOGIN_FAILED" &&
                    suspiciousSources.has(log.source);

                  return (
                    <tr
                      key={log._id}
                      className={isFlagged ? "row-suspicious" : ""}
                    >
                      <td className="cell-time">
                        {formatTimestamp(log.createdAt)}
                      </td>
                      <td>
                        <span
                          className={`badge badge-${log.level.toLowerCase()}`}
                        >
                          {log.level}
                        </span>
                      </td>
                      <td className="cell-source">
                        {log.source}
                        {isFlagged && (
                          <span className="flag-pill">Flagged</span>
                        )}
                      </td>
                      <td className="cell-event">{log.eventType}</td>
                      <td>{log.message}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
