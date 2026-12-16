
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle
} from "lucide-react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [projects, setProjects] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [reportResponse, alertResponse] = await Promise.all([
        fetch(`${API_URL}/api/reports/project-progress`),
        fetch(`${API_URL}/api/reports/below-50`)
      ]);

      if (!reportResponse.ok || !alertResponse.ok) {
        throw new Error("Unable to load reports from API.");
      }

      const reportData = await reportResponse.json();
      const alertData = await alertResponse.json();

      setProjects(reportData);
      setAlerts(alertData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const totalPlanned = projects.reduce(
    (sum, p) => sum + Number(p.planned_length_m), 0
  );

  const totalCompleted = projects.reduce(
    (sum, p) => sum + Number(p.completed_length_m), 0
  );

  const totalPending = projects.reduce(
    (sum, p) => sum + Number(p.pending_length_m), 0
  );

  const overallProgress = totalPlanned
    ? ((totalCompleted / totalPlanned) * 100).toFixed(1)
    : "0.0";

  const formatNumber = (value) =>
    Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 1
    });

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">G</div>
          <div>
            <h2>GeoInfra</h2>
            <span>PROJECT MANAGEMENT</span>
          </div>
        </div>

        <div className="nav-heading">MAIN MENU</div>

        <div className="nav-item active">
          <LayoutDashboard size={18} />
          Dashboard
        </div>

        <div className="sidebar-footer">
          <span className="status-dot"></span>
          Reporting System
          <span>Online</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Pipeline Progress Dashboard</h1>
            <p>Project-wise performance and reporting overview</p>
          </div>

          <button className="refresh-btn" onClick={loadReports}>
            <RefreshCw size={16} />
            Refresh Data
          </button>
        </header>

        {error && <div className="error-message">{error}</div>}

        {loading ? (
          <div className="loading">Loading project reports...</div>
        ) : (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">
                  <TrendingUp />
                </div>
                <span>Total Planned</span>
                <h2>{formatNumber(totalPlanned)} m</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <CheckCircle2 />
                </div>
                <span>Completed Length</span>
                <h2>{formatNumber(totalCompleted)} m</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <Clock />
                </div>
                <span>Pending Length</span>
                <h2>{formatNumber(totalPending)} m</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple">
                  <AlertTriangle />
                </div>
                <span>Overall Progress</span>
                <h2>{overallProgress}%</h2>
              </div>
            </section>

            <section className="report-panel">
              <div className="panel-heading">
                <div>
                  <h2>Project-wise Progress Report</h2>
                  <p>Pipeline completion status across all projects</p>
                </div>
                <span className="project-count">
                  {projects.length} Projects
                </span>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Location</th>
                      <th>Pipelines</th>
                      <th>Planned (m)</th>
                      <th>Completed (m)</th>
                      <th>Pending (m)</th>
                      <th>Progress</th>
                    </tr>
                  </thead>

                  <tbody>
                    {projects.map((project) => {
                      const belowTarget =
                        Number(project.progress_percentage) < 50;

                      return (
                        <tr
                          key={project.project_id}
                          className={belowTarget ? "below-target" : ""}
                        >
                          <td>
                            <strong>{project.project_name}</strong>
                            <small>{project.project_id}</small>
                          </td>
                          <td>{project.location}</td>
                          <td>{project.total_pipelines}</td>
                          <td>{formatNumber(project.planned_length_m)}</td>
                          <td>{formatNumber(project.completed_length_m)}</td>
                          <td>{formatNumber(project.pending_length_m)}</td>
                          <td>
                            <strong>
                              {project.progress_percentage}%
                            </strong>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  <tfoot>
                    <tr>
                      <td colSpan="2">Total (All Projects)</td>
                      <td>
                        {projects.reduce(
                          (sum, p) => sum + Number(p.total_pipelines), 0
                        )}
                      </td>
                      <td>{formatNumber(totalPlanned)}</td>
                      <td>{formatNumber(totalCompleted)}</td>
                      <td>{formatNumber(totalPending)}</td>
                      <td>{overallProgress}%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <section className="alert-panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    <AlertTriangle size={19} />
                    Projects Below 50% Progress
                  </h2>
                  <p>Projects requiring management attention</p>
                </div>
                <span className="alert-count">{alerts.length} Alerts</span>
              </div>

              {alerts.map((alert) => (
                <div className="alert-item" key={alert.project_id}>
                  <div>
                    <strong>{alert.project_name}</strong>
                    <small>{alert.project_id}</small>
                  </div>
                  <strong>{alert.progress_percentage}%</strong>
                </div>
              ))}

              {alerts.length === 0 && (
                <p className="no-alerts">No projects below 50% progress.</p>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
