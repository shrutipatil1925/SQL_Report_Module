
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  RefreshCw,
  Menu,
  X,
  CheckCircle2,
  TrendingUp,
  Activity
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

import DailyProgress from "./DailyProgress";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";
const ICON_PATH = "/icons/";

const CHART_COLORS = ["#168BC4", "#B9E8F5"];

const getNumber = (...values) => {
  const value = values.find(
    item => item !== undefined && item !== null && item !== ""
  );
  return Number(value || 0);
};

const normalizeProject = project => ({
  project_id: project.project_id || "",
  project_name: project.project_name || project.name || "Unknown Project",
  location: project.location || "N/A",
  pipeline_count: getNumber(
    project.pipeline_count,
    project.total_pipelines,
    project.pipelines
  ),
  planned_length_m: getNumber(
    project.planned_length_m,
    project.planned_length
  ),
  completed_length_m: getNumber(
    project.completed_length_m,
    project.completed_length
  ),
  pending_length_m: getNumber(
    project.pending_length_m,
    project.pending_length
  ),
  progress_percent: getNumber(
    project.progress_percent,
    project.progress_percentage,
    project.progress
  )
});

const formatNumber = value =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 1
  });

const formatPercentage = value =>
  `${Number(value || 0).toFixed(1)}%`;

function ImageIcon({ src, alt = "", className = "" }) {
  return (
    <img
      src={`${ICON_PATH}${src}`}
      alt={alt}
      className={className}
    />
  );
}

function ProgressBar({ value }) {
  const percentage = Math.min(
    Math.max(Number(value || 0), 0),
    100
  );

  const isBelow50 = percentage < 50;

  return (
    <div className={`progress-bar-cell ${isBelow50 ? "below-50" : ""}`}>
      <div className="table-progress-track">
        <div
          className="table-progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="table-progress-value">
        {formatPercentage(percentage)}
      </span>
    </div>
  );
}

/* Custom tooltip for the donut chart */
function CustomDonutTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const item = payload[0];

  return (
    <div className="donut-custom-tooltip">
      <strong>{item.name}</strong>
      <span>{formatNumber(item.value)} m</span>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, colorClass }) {
  return (
    <div className={`stat-card ${colorClass}`}>
      <div className="stat-card-content">
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{subtitle}</span>
      </div>
      <div className="stat-icon">
        <ImageIcon src={icon} />
      </div>
    </div>
  );
}

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [below50Projects, setBelow50Projects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    localStorage.setItem(
      "geoinfra-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "project.png" },
    { id: "reports", label: "Pipeline Reports", icon: "pipelines.png" },
    { id: "progress", label: "Daily Progress", icon: "progress.png" },
    { id: "alerts", label: "Project Alerts", icon: "icons8-alert-50.png" }
  ];

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [progressResponse, alertsResponse] = await Promise.all([
        fetch(`${API_URL}/api/reports/project-progress`),
        fetch(`${API_URL}/api/reports/below-50`)
      ]);

      if (!progressResponse.ok || !alertsResponse.ok) {
        throw new Error("Unable to fetch project reports.");
      }

      const progressData = await progressResponse.json();
      const alertsData = await alertsResponse.json();

      if (!Array.isArray(progressData) || !Array.isArray(alertsData)) {
        throw new Error("Unexpected response received from the server.");
      }

      setProjects(progressData.map(normalizeProject));
      setBelow50Projects(alertsData.map(normalizeProject));
      return true;
    } catch (err) {
      setError(
        err.message || "Unable to connect to the GeoInfra reporting server."
      );
      setProjects([]);
      setBelow50Projects([]);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const totals = useMemo(() => {
    const planned = projects.reduce(
      (sum, project) => sum + project.planned_length_m, 0
    );
    const completed = projects.reduce(
      (sum, project) => sum + project.completed_length_m, 0
    );
    const pending = projects.reduce(
      (sum, project) => sum + project.pending_length_m, 0
    );
    const pipelineCount = projects.reduce(
      (sum, project) => sum + project.pipeline_count, 0
    );

    return {
      planned,
      completed,
      pending,
      pipelineCount,
      progress: planned > 0 ? (completed / planned) * 100 : 0
    };
  }, [projects]);

  const pieData = [
    { name: "Completed", value: totals.completed },
    { name: "Pending", value: totals.pending }
  ];

  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) =>
      a.project_id.localeCompare(b.project_id, undefined, {
        numeric: true
      })
    );
  }, [projects]);

  const barData = sortedProjects.map(project => ({
    name: project.project_id,
    completed: project.completed_length_m,
    pending: project.pending_length_m
  }));

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        project.project_id.toLowerCase().includes(search) ||
        project.project_name.toLowerCase().includes(search) ||
        project.location.toLowerCase().includes(search);

      let matchesStatus = true;

      if (filterStatus === "below50") {
        matchesStatus = project.progress_percent < 50;
      } else if (filterStatus === "ontrack") {
        matchesStatus = project.progress_percent >= 50;
      }

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchTerm, filterStatus]);

  const downloadCSV = () => {
    const headers = [
      "Project ID",
      "Project Name",
      "Location",
      "Pipeline Count",
      "Planned Length (m)",
      "Completed Length (m)",
      "Pending Length (m)",
      "Progress (%)"
    ];

    const rows = projects.map(project => [
      project.project_id,
      project.project_name,
      project.location,
      project.pipeline_count,
      project.planned_length_m,
      project.completed_length_m,
      project.pending_length_m,
      project.progress_percent.toFixed(1)
    ]);

    rows.push([
      "TOTAL",
      "",
      "",
      totals.pipelineCount,
      totals.planned,
      totals.completed,
      totals.pending,
      totals.progress.toFixed(1)
    ]);

    const csvContent = [headers, ...rows]
      .map(row =>
        row
          .map(value => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "GeoInfra_Project_Report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleNavigation = page => {
    setActivePage(page);
    setSidebarOpen(false);
    setSearchTerm("");
    setFilterStatus("all");
  };

  const PageHeading = ({ title, description, action }) => (
    <div className="page-heading">
      <div className="page-heading-text">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && (
        <div className="page-heading-action">{action}</div>
      )}
    </div>
  );

  const PageSearch = () => (
    <div className="search-wrapper">
      <ImageIcon
        src="icons8-search-50.png"
        className="search-icon"
      />
      <input
        type="text"
        placeholder="Search by project ID, name or location..."
        value={searchTerm}
        onChange={event => setSearchTerm(event.target.value)}
      />
      {searchTerm && (
        <button
          type="button"
          className="clear-search"
          onClick={() => setSearchTerm("")}
          aria-label="Clear search"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );

  const ProjectTable = ({ data }) => (
    <div className="table-scroll">
      <table className="project-table">
        <thead>
          <tr>
            <th>Project ID</th>
            <th>Project Name</th>
            <th>Location</th>
            <th>Planned (m)</th>
            <th>Completed (m)</th>
            <th>Pending (m)</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan="7" className="empty-state">
                No projects found.
              </td>
            </tr>
          ) : (
            data.map((project, index) => (
              <tr
                key={`${project.project_id}-${index}`}
                className={
                  project.progress_percent < 50 ? "low-progress-row" : ""
                }
              >
                <td className="project-id-cell">{project.project_id}</td>
                <td className="project-name-cell">{project.project_name}</td>
                <td>
                  <span className="location-cell">
                    <ImageIcon src="location.png" />
                    {project.location}
                  </span>
                </td>
                <td>{formatNumber(project.planned_length_m)}</td>
                <td>{formatNumber(project.completed_length_m)}</td>
                <td>{formatNumber(project.pending_length_m)}</td>
                <td>
                  <ProgressBar value={project.progress_percent} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderDashboard = () => (
    <div className="page-container">
      <PageHeading
        title="Pipeline Progress Dashboard"
        description="Monitor project execution, pipeline completion and field progress."
        action={
          <div className="heading-actions">
            <button className="secondary-button" onClick={fetchReports}>
              <RefreshCw size={16} />
              Refresh
            </button>
            <button className="primary-button" onClick={downloadCSV}>
              <ImageIcon src="download.png" />
              Export Report
            </button>
          </div>
        }
      />

      <div className="dashboard-toolbar">
        <PageSearch />
      </div>

      <section className="stats-grid">
        <StatCard
          title="Total Projects"
          value={formatNumber(projects.length)}
          subtitle="Projects in reporting system"
          icon="project.png"
          colorClass="blue-stat"
        />
        <StatCard
          title="Total Pipelines"
          value={formatNumber(totals.pipelineCount)}
          subtitle="Across all projects"
          icon="pipelines.png"
          colorClass="green-stat"
        />
        <StatCard
          title="Completed Length"
          value={`${formatNumber(totals.completed)} m`}
          subtitle="Pipeline work completed"
          icon="progress.png"
          colorClass="teal-stat"
        />
        <StatCard
          title="Pending Length"
          value={`${formatNumber(totals.pending)} m`}
          subtitle="Pipeline work remaining"
          icon="history.png"
          colorClass="orange-stat"
        />
      </section>

      <section className="dashboard-main-grid">
        <div className="dashboard-left-column">
          <div className="chart-card completion-chart-card">
            <div className="card-heading">
              <div>
                <h3>Pipeline Completion Overview</h3>
                <p>Completed and pending pipeline length</p>
              </div>
              <span className="card-icon blue-icon">
                <TrendingUp size={19} />
              </span>
            </div>

            <div className="chart-metrics-row">
              <div className="chart-metric completed-metric">
                <span className="metric-dot" />
                <div>
                  <small>Completed</small>
                  <strong>{formatNumber(totals.completed)} m</strong>
                </div>
              </div>

              <div className="chart-metric pending-metric">
                <span className="metric-dot" />
                <div>
                  <small>Pending</small>
                  <strong>{formatNumber(totals.pending)} m</strong>
                </div>
              </div>

              <div className="chart-total">
                <small>Total Planned</small>
                <strong>{formatNumber(totals.planned)} m</strong>
              </div>
            </div>

            <div className="donut-chart-wrap">
              <ResponsiveContainer width="100%" height={270}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={78}
                    outerRadius={108}
                    paddingAngle={5}
                    cornerRadius={7}
                    stroke="none"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index]}
                      />
                    ))}
                  </Pie>

                  <Tooltip content={<CustomDonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="donut-center-label">
                <strong>{formatPercentage(totals.progress)}</strong>
                <span>Overall completed</span>
              </div>
            </div>
          </div>

          <div className="chart-card project-chart-card">
            <div className="card-heading">
              <div>
                <h3>Project-wise Pipeline Progress</h3>
                <p>Completed versus pending length by project</p>
              </div>
              <span className="card-icon green-icon">
                <Activity size={19} />
              </span>
            </div>

            <div className="bar-chart-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={barData}
                  margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--chart-grid)"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={value => `${formatNumber(value)} m`}
                  />
                  <Legend />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    stackId="a"
                    fill="#168BC4"
                  />
                  <Bar
                    dataKey="pending"
                    name="Pending"
                    stackId="a"
                    fill="#B9E8F5"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <aside className="dashboard-right-column">
          <div className="progress-summary-card">
            <div className="progress-card-top">
              <div>
                <span className="progress-card-eyebrow">
                  PROJECT PERFORMANCE
                </span>
                <h3>Overall Progress</h3>
              </div>
              <span className="progress-card-icon">
                <ImageIcon src="progress.png" />
              </span>
            </div>

            <div className="overall-progress-number">
              {formatPercentage(totals.progress)}
            </div>
            <p className="progress-card-caption">
              Total pipeline work completed
            </p>

            <div className="overall-progress-track">
              <div
                className="overall-progress-fill"
                style={{
                  width: `${Math.min(Math.max(totals.progress, 0), 100)}%`
                }}
              />
            </div>

            <div className="progress-card-footer">
              <span>
                <i className="status-dot completed-status" />
                Completed
              </span>
              <strong>{formatNumber(totals.completed)} m</strong>
            </div>

            <div className="progress-card-footer">
              <span>
                <i className="status-dot pending-status" />
                Remaining
              </span>
              <strong>{formatNumber(totals.pending)} m</strong>
            </div>

            <div className="progress-card-total">
              <span>Total planned</span>
              <strong>{formatNumber(totals.planned)} m</strong>
            </div>
          </div>

          <div className="attention-card">
            <div className="attention-card-heading">
              <span className="attention-icon">
                <ImageIcon src="icons8-alert-50.png" />
              </span>
              <div>
                <h3>Projects Need Attention</h3>
                <p>Progress below 50%</p>
              </div>
            </div>

            <div className="attention-count">
              {below50Projects.length}
              <span>projects</span>
            </div>

            <div className="attention-divider" />

            {below50Projects.length === 0 ? (
              <p className="attention-empty">
                All projects are above 50% progress.
              </p>
            ) : (
              <div className="attention-list">
                {below50Projects.slice(0, 4).map(project => (
                  <div
                    className="attention-project"
                    key={project.project_id}
                  >
                    <div>
                      <strong>{project.project_id}</strong>
                      <span>{project.project_name}</span>
                    </div>
                    <span className="attention-percentage">
                      {formatPercentage(project.progress_percent)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              className="attention-link"
              onClick={() => handleNavigation("alerts")}
            >
              View all alerts <span>→</span>
            </button>
          </div>
        </aside>
      </section>

      <section className="table-card dashboard-table-card">
        <div className="table-card-heading">
          <div>
            <h3>Project-wise Progress Report</h3>
            <p>Detailed pipeline execution status for all projects</p>
          </div>
          <button
            className="text-button"
            onClick={() => handleNavigation("reports")}
          >
            View full report →
          </button>
        </div>
        <ProjectTable data={filteredProjects.slice(0, 8)} />
      </section>
    </div>
  );

  const renderReports = () => (
    <div className="page-container">
      <PageHeading
        title="Pipeline Reports"
        description="Detailed project-wise pipeline execution and completion report."
        action={
          <div className="heading-actions">
            <button className="secondary-button" onClick={fetchReports}>
              <RefreshCw size={16} />
              Refresh
            </button>
            <button className="primary-button" onClick={downloadCSV}>
              <ImageIcon src="download.png" />
              Export CSV
            </button>
          </div>
        }
      />

      <div className="report-summary-grid">
        <div className="report-summary-card planned-summary">
          <span className="report-card-label">Planned Length</span>
          <strong>{formatNumber(totals.planned)} m</strong>
          <span className="report-card-note">Total pipeline target</span>
          <span className="report-card-icon">
            <ImageIcon src="pipelines.png" />
          </span>
        </div>

        <div className="report-summary-card completed-summary">
          <span className="report-card-label">Completed Length</span>
          <strong>{formatNumber(totals.completed)} m</strong>
          <span className="report-card-note">Work successfully completed</span>
          <span className="report-card-icon">
            <ImageIcon src="progress.png" />
          </span>
        </div>

        <div className="report-summary-card pending-summary">
          <span className="report-card-label">Pending Length</span>
          <strong>{formatNumber(totals.pending)} m</strong>
          <span className="report-card-note">Work remaining to complete</span>
          <span className="report-card-icon">
            <ImageIcon src="history.png" />
          </span>
        </div>

        <div className="report-summary-card overall-summary">
          <span className="report-card-label">Overall Progress</span>
          <strong>{formatPercentage(totals.progress)}</strong>
          <span className="report-card-note">Total project completion</span>
          <span className="report-card-icon">
            <ImageIcon src="project.png" />
          </span>
        </div>
      </div>

      <div className="report-toolbar">
        <PageSearch />
        <select
          className="status-filter"
          value={filterStatus}
          onChange={event => setFilterStatus(event.target.value)}
        >
          <option value="all">All Projects</option>
          <option value="below50">Below 50%</option>
          <option value="ontrack">50% and Above</option>
        </select>
      </div>

      <section className="table-card report-table-card">
        <div className="table-card-heading">
          <div>
            <h3>Project-wise Progress Details</h3>
            <p>Pipeline length and completion percentage by project</p>
          </div>
        </div>
        <ProjectTable data={filteredProjects} />
      </section>
    </div>
  );

  const renderAlerts = () => (
    <div className="page-container">
      <PageHeading
        title="Project Alerts"
        description="Monitor projects that require additional attention."
        action={
          <button className="secondary-button" onClick={fetchReports}>
            <RefreshCw size={16} />
            Refresh Alerts
          </button>
        }
      />

      <div className="alert-overview-card">
        <div className="alert-overview-icon">
          <ImageIcon src="alert.png" />
        </div>
        <div>
          <span>Projects below 50% progress</span>
          <strong>{below50Projects.length}</strong>
          <p>These projects may need review and follow-up.</p>
        </div>
      </div>

      <section className="table-card alerts-table-card">
        <div className="table-card-heading">
          <div>
            <h3>Projects Requiring Attention</h3>
            <p>Projects with progress below the 50% threshold</p>
          </div>
        </div>

        {below50Projects.length === 0 ? (
          <div className="no-alerts-state">
            <CheckCircle2 size={38} />
            <h3>No pending alerts</h3>
            <p>All projects have reached at least 50% progress.</p>
          </div>
        ) : (
          <ProjectTable data={below50Projects} />
        )}
      </section>
    </div>
  );

  const renderProgress = () => (
    <div className="page-container">
      <PageHeading
        title="Daily Progress Entry"
        description="Record and manage daily pipeline execution updates."
      />
      <DailyProgress onProgressSaved={fetchReports} />
    </div>
  );

  const renderPage = () => {
    switch (activePage) {
      case "reports":
        return renderReports();
      case "progress":
        return renderProgress();
      case "alerts":
        return renderAlerts();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className={`app-container ${darkMode ? "dark-theme" : ""}`}>
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <img
            src={`${ICON_PATH}GeoInfrasys_logo.png`}
            alt="GeoInfra Systems"
            className="sidebar-logo"
          />
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="mobile-close-button"
          >
            <X size={20} />
          </button>
        </div>

        <p className="sidebar-section-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {navItems.map(item => {
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
                className={`nav-item ${isActive ? "active" : ""}`}
              >
                <ImageIcon src={item.icon} />
                <span>{item.label}</span>
                {item.id === "alerts" && below50Projects.length > 0 && (
                  <span className="nav-alert-count">
                    {below50Projects.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          className="theme-toggle-button"
          onClick={() => setDarkMode(previous => !previous)}
        >
          <ImageIcon src="dark_mode.png" />
          {darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        </button>

        <div className="sidebar-spacer" />

        <div className="sidebar-status">
          <div className="connection-status">
            <span className={`connection-dot ${error ? "offline" : ""}`} />
            {error ? "Connection Error" : "System Connected"}
          </div>
          <p>GeoInfra Reporting System v1.2</p>
        </div>
      </aside>

      <main className="main-content">
        <div className="mobile-menu-row">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
            Menu
          </button>
        </div>

        {error && (
          <div className="api-error">
            <div>
              <strong>API Error:</strong> {error}
            </div>
            <button onClick={fetchReports}>Retry</button>
          </div>
        )}

        {loading && projects.length === 0 && activePage !== "progress" ? (
          <div className="loading-state">
            <RefreshCw size={30} />
            <p>Loading GeoInfra project data...</p>
          </div>
        ) : (
          renderPage()
        )}

        <footer className="app-footer">
          GeoInfra Systems | Pipeline Progress Reporting System
        </footer>
      </main>
    </div>
  );
}

export default App;
