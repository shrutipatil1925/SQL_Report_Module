
import { useEffect, useMemo, useState } from "react";
import {
  Waves,
  Droplets,
  MapPin,
  Construction,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Activity,
  Gauge,
  Database,
  Search,
  Download,
  Filter,
  RotateCcw,
  ChartNoAxesCombined,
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
  CartesianGrid,
  LabelList,
} from "recharts";

import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const COLORS = {
  completed: "#18a999",
  pending: "#eba84f",
};

const formatNumber = (value) =>
  Number(value ?? 0).toLocaleString("en-IN", {
    maximumFractionDigits: 1,
  });

function App() {
  const [projects, setProjects] = useState([]);
  const [below50, setBelow50] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const getProjectName = (p) => p.project_name ?? p.name ?? "Unnamed Project";
  const getProjectId = (p) => p.project_id ?? "";
  const getLocation = (p) => p.location ?? "—";

  const getPipelineCount = (p) =>
    Number(p.pipeline_count ?? p.total_pipelines ?? p.pipelines ?? 0);

  const getPlanned = (p) =>
    Number(p.planned_length_m ?? p.planned_length ?? 0);

  const getCompleted = (p) =>
    Number(p.completed_length_m ?? p.completed_length ?? 0);

  const getPending = (p) =>
    Number(
      p.pending_length_m ??
      p.pending_length ??
      getPlanned(p) - getCompleted(p)
    );

  const getProgress = (p) =>
    Number(
      p.progress_percent ??
      p.progress_percentage ??
      p.progress ??
      (getPlanned(p)
        ? (getCompleted(p) / getPlanned(p)) * 100
        : 0)
    );

  const loadReports = async () => {
    try {
      setError("");
      setLoading(true);

      const [progressResponse, alertResponse] = await Promise.all([
        fetch(`${API_URL}/api/reports/project-progress`),
        fetch(`${API_URL}/api/reports/below-50`),
      ]);

      if (!progressResponse.ok || !alertResponse.ok) {
        throw new Error("Unable to load reporting data.");
      }

      const progressData = await progressResponse.json();
      const alertData = await alertResponse.json();

      setProjects(Array.isArray(progressData) ? progressData : []);
      setBelow50(Array.isArray(alertData) ? alertData : []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(
        "Cannot connect to backend. Please make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const totals = useMemo(
    () =>
      projects.reduce(
        (acc, p) => ({
          pipelines: acc.pipelines + getPipelineCount(p),
          planned: acc.planned + getPlanned(p),
          completed: acc.completed + getCompleted(p),
          pending: acc.pending + getPending(p),
        }),
        { pipelines: 0, planned: 0, completed: 0, pending: 0 }
      ),
    [projects]
  );

  const completedPercentage = totals.planned
    ? (totals.completed / totals.planned) * 100
    : 0;

  const pendingPercentage = totals.planned
    ? (totals.pending / totals.planned) * 100
    : 0;

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const query = search.toLowerCase();

      const matchesSearch =
        getProjectName(p).toLowerCase().includes(query) ||
        getLocation(p).toLowerCase().includes(query) ||
        getProjectId(p).toLowerCase().includes(query);

      const progress = getProgress(p);

      const matchesFilter =
        filter === "all" ||
        (filter === "below50" && progress < 50) ||
        (filter === "above50" && progress >= 50);

      return matchesSearch && matchesFilter;
    });
  }, [projects, search, filter]);

  const pieData = [
    {
      name: "Completed",
      value: totals.completed,
      percentage: completedPercentage,
    },
    {
      name: "Pending",
      value: totals.pending,
      percentage: pendingPercentage,
    },
  ];

  const chartData = projects.map((p) => ({
    name: getProjectId(p) || getProjectName(p).slice(0, 10),
    completed: getCompleted(p),
    pending: getPending(p),
  }));

  const exportCSV = () => {
    const headers = [
      "Project ID",
      "Project Name",
      "Location",
      "Pipelines",
      "Planned Length (m)",
      "Completed Length (m)",
      "Pending Length (m)",
      "Progress (%)",
    ];

    const rows = projects.map((p) => [
      getProjectId(p),
      getProjectName(p),
      getLocation(p),
      getPipelineCount(p),
      getPlanned(p),
      getCompleted(p),
      getPending(p),
      getProgress(p).toFixed(1),
    ]);

    rows.push([
      "",
      "Total",
      "",
      totals.pipelines,
      totals.planned,
      totals.completed,
      totals.pending,
      completedPercentage.toFixed(1),
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "GeoInfra_Project_Progress_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const MetricCard = ({ icon: Icon, label, value, unit, color }) => (
    <div className="metric-card">
      <div className={`metric-icon ${color}`}>
        <Icon size={21} />
      </div>

      <div className="metric-arrow">↗</div>

      <p className="metric-label">{label}</p>
      <h2>{value}</h2>
      <span className="metric-unit">{unit}</span>
    </div>
  );

  if (loading && projects.length === 0) {
    return (
      <div className="loading-screen">
        <Waves size={42} />
        <h2>Loading Water Pipeline Dashboard...</h2>
        <p>Connecting to GeoInfra reporting system</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Droplets size={25} />
          </div>

          <div>
            <h1>GeoInfra</h1>
            <span>PROJECT MANAGEMENT</span>
          </div>
        </div>

        <div className="topbar-right">
          <div className="live-status">
            <span className="live-dot"></span>
            Live Reporting
          </div>

          <button
            className="refresh-button"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh Data
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">GEOGRAPHICAL INFRASTRUCTURE REPORTING</p>
            <h1>Water Pipeline Dashboard</h1>
            <p className="page-subtitle">
              Project progress, pipeline execution and pending work overview.
            </p>
          </div>

          <div className="updated-time">
            <Activity size={15} />
            Updated {lastUpdated || "—"}
          </div>
        </div>

        {error && (
          <div className="error-message">
            <AlertTriangle size={19} />
            {error}
            <button onClick={loadReports}>Retry</button>
          </div>
        )}

        {/* KPI CARDS */}

        <section className="metrics-grid">
          <MetricCard
            icon={MapPin}
            label="Total Projects"
            value={projects.length}
            unit="Projects"
            color="blue"
          />

          <MetricCard
            icon={Construction}
            label="Total Pipelines"
            value={formatNumber(totals.pipelines)}
            unit="Pipelines"
            color="purple"
          />

          <MetricCard
            icon={Waves}
            label="Planned Length"
            value={formatNumber(totals.planned)}
            unit="Metres"
            color="cyan"
          />

          <MetricCard
            icon={CheckCircle2}
            label="Completed Length"
            value={formatNumber(totals.completed)}
            unit="Metres"
            color="green"
          />

          <MetricCard
            icon={Clock3}
            label="Pending Length"
            value={formatNumber(totals.pending)}
            unit="Metres"
            color="orange"
          />
        </section>

        {/* PROGRESS ANALYTICS */}

        <section className="analytics-section">
          <div className="section-title">
            <h2>Progress Analytics</h2>
            <ChartNoAxesCombined size={21} />
          </div>

          <div className="analytics-grid">
            {/* DONUT CHART */}

            <div className="analytics-card donut-card">
              <h3>Completed vs Pending</h3>

              <div className="chart-container donut-container">
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="45%"
                      innerRadius={65}
                      outerRadius={105}
                      paddingAngle={4}
                      dataKey="value"
                      nameKey="name"
                      labelLine={false}
                      label={({ cx, cy, midAngle, innerRadius, outerRadius, name }) => {
                        const RADIAN = Math.PI / 180;
                        const radius =
                          innerRadius + (outerRadius - innerRadius) * 0.5;

                        const x =
                          cx + radius * Math.cos(-midAngle * RADIAN);

                        const y =
                          cy + radius * Math.sin(-midAngle * RADIAN);

                        const percentage =
                          name === "Completed"
                            ? completedPercentage
                            : pendingPercentage;

                        return (
                          <text
                            x={x}
                            y={y}
                            fill="#ffffff"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={12}
                            fontWeight={800}
                          >
                            {percentage.toFixed(1)}%
                          </text>
                        );
                      }}
                    >
                      <Cell fill={COLORS.completed} />
                      <Cell fill={COLORS.pending} />
                    </Pie>

                    <Tooltip
                      formatter={(value) => `${formatNumber(value)} m`}
                    />

                    <Legend
                      verticalAlign="bottom"
                      align="center"
                      iconType="circle"
                      formatter={(value) => {
                        const percentage =
                          value === "Completed"
                            ? completedPercentage
                            : pendingPercentage;

                        return (
                          <span className="chart-legend-label">
                            {value} ({percentage.toFixed(1)}%)
                          </span>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* PROJECT-WISE BAR CHART */}

            <div className="analytics-card bar-card">
              <h3>Project-wise Completed and Pending Length</h3>

              <div className="chart-container">
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart
                    data={chartData}
                    margin={{
                      top: 25,
                      right: 15,
                      left: 5,
                      bottom: 5,
                    }}
                    barGap={5}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#718096", fontSize: 12 }}
                    />

                    <YAxis
                      tick={{ fill: "#718096", fontSize: 11 }}
                      label={{
                        value: "Length (m)",
                        angle: -90,
                        position: "insideLeft",
                        fill: "#718096",
                      }}
                    />

                    <Tooltip
                      formatter={(value) => `${formatNumber(value)} m`}
                    />

                    <Legend />

                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill={COLORS.completed}
                      radius={[5, 5, 0, 0]}
                    >
                      <LabelList
                        dataKey="completed"
                        position="top"
                        formatter={formatNumber}
                        fill="#167f74"
                        fontSize={11}
                        fontWeight={600}
                      />
                    </Bar>

                    <Bar
                      dataKey="pending"
                      name="Pending"
                      fill={COLORS.pending}
                      radius={[5, 5, 0, 0]}
                    >
                      <LabelList
                        dataKey="pending"
                        position="top"
                        formatter={formatNumber}
                        fill="#b78236"
                        fontSize={11}
                        fontWeight={600}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>

        {/* PROJECT REPORT TABLE */}

        <section className="report-card">
          <div className="report-heading">
            <div>
              <h2>Project Progress Report</h2>
              <p>Detailed pipeline execution report for every project</p>
            </div>

            <button className="export-button" onClick={exportCSV}>
              <Download size={16} />
              Export CSV
            </button>
          </div>

          <div className="table-toolbar">
            <div className="search-box">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search project or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-control">
              <Filter size={16} />

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Projects</option>
                <option value="below50">Below 50%</option>
                <option value="above50">50% and Above</option>
              </select>
            </div>

            <button
              className="reset-button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
            >
              <RotateCcw size={15} />
              Reset
            </button>
          </div>

          <div className="table-wrapper">
            <table className="project-table">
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
                {filteredProjects.map((project, index) => {
                  const progress = getProgress(project);
                  const isCritical = progress < 50;

                  return (
                    <tr
                      key={getProjectId(project) || index}
                      className={isCritical ? "critical-row" : ""}
                    >
                      <td>
                        <div className="project-name-cell">
                          <span className="project-id">
                            {getProjectId(project)}
                          </span>

                          <strong>{getProjectName(project)}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="location-cell">
                          <MapPin size={14} />
                          {getLocation(project)}
                        </span>
                      </td>

                      <td>{getPipelineCount(project)}</td>
                      <td>{formatNumber(getPlanned(project))}</td>

                      <td className="completed-value">
                        {formatNumber(getCompleted(project))}
                      </td>

                      <td className="pending-value">
                        {formatNumber(getPending(project))}
                      </td>

                      <td>
                        <div className="table-progress">
                          <div className="table-progress-track">
                            <div
                              className={`table-progress-fill ${
                                isCritical ? "red-progress" : ""
                              }`}
                              style={{
                                width: `${Math.min(progress, 100)}%`,
                              }}
                            ></div>
                          </div>

                          <strong className={isCritical ? "red-text" : ""}>
                            {progress.toFixed(1)}%
                          </strong>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredProjects.length === 0 && (
                  <tr>
                    <td colSpan="7" className="empty-row">
                      No projects found.
                    </td>
                  </tr>
                )}
              </tbody>

              <tfoot>
                <tr>
                  <td colSpan="2">Total (All Projects)</td>
                  <td>{formatNumber(totals.pipelines)}</td>
                  <td>{formatNumber(totals.planned)}</td>
                  <td>{formatNumber(totals.completed)}</td>
                  <td>{formatNumber(totals.pending)}</td>
                  <td>{completedPercentage.toFixed(1)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* PROJECT ALERTS */}

        <section className="alerts-card">
          <div className="report-heading">
            <div>
              <h2>
                <AlertTriangle size={20} />
                Projects Below 50% Progress
              </h2>
              <p>Projects that require management attention</p>
            </div>

            <span className="alert-count">
              {below50.length} Critical
            </span>
          </div>

          {below50.length > 0 ? (
            <div className="alert-list">
              {below50.map((project, index) => (
                <div
                  className="alert-item"
                  key={getProjectId(project) || index}
                >
                  <div className="alert-icon">
                    <AlertTriangle size={19} />
                  </div>

                  <div className="alert-info">
                    <strong>{getProjectName(project)}</strong>

                    <span>
                      {getLocation(project)} · {getProjectId(project)}
                    </span>
                  </div>

                  <strong className="alert-progress">
                    {getProgress(project).toFixed(1)}%
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-alerts">
              <CheckCircle2 size={23} />
              No projects are currently below 50% progress.
            </div>
          )}
        </section>

        {/* FOOTER */}

        <footer className="footer">
          <div className="footer-brand">
            <Droplets size={18} />
            <strong>GeoInfra Systems</strong>
          </div>

          <span>
            <Database size={14} />
            PostgreSQL · FastAPI · React
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;
