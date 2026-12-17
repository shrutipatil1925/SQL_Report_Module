import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  Ruler,
  UserRound,
  FolderKanban,
  MapPin,
  Construction
} from "lucide-react";
import "./DailyProgress.css";

const API_URL = "http://127.0.0.1:8000";

function getToday() {
  const today = new Date();
  const offset = today.getTimezoneOffset();

  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
}

function formatPercentage(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function DailyProgress({ onProgressSaved }) {
  const [projects, setProjects] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    project_id: "",
    pipeline_id: "",
    progress_date: getToday(),
    length_laid_m: "",
    recorded_by: ""
  });

  const [message, setMessage] = useState({
    type: "",
    text: ""
  });

  const fetchData = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
      const [projectResponse, pipelineResponse] = await Promise.all([
        fetch(`${API_URL}/api/reports/project-progress`),
        fetch(`${API_URL}/api/pipelines`)
      ]);

      if (!projectResponse.ok || !pipelineResponse.ok) {
        throw new Error("Unable to load project and pipeline information.");
      }

      const [projectResult, pipelineResult] = await Promise.all([
        projectResponse.json(),
        pipelineResponse.json()
      ]);

      const projectData = normalizeList(projectResult);
      const pipelineData = normalizeList(pipelineResult);

      if (!projectData.length || !pipelineData.length) {
        throw new Error("No project or pipeline data received from the server.");
      }

      const sortedProjects = [...projectData].sort((a, b) =>
        String(a.project_id).localeCompare(
          String(b.project_id),
          undefined,
          { numeric: true }
        )
      );

      setProjects(sortedProjects);
      setPipelines(pipelineData);

      return true;
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Unable to connect to the server."
      });

      return false;
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectedProject = useMemo(
    () =>
      projects.find(
        project =>
          String(project.project_id) === String(formData.project_id)
      ),
    [projects, formData.project_id]
  );

  const projectPipelines = useMemo(() => {
    if (!selectedProject || !formData.project_id) return [];

    return pipelines.filter(pipeline => {
      const matchesProjectId =
        pipeline.project_id != null &&
        String(pipeline.project_id) === String(selectedProject.project_id);

      const matchesProjectName =
        pipeline.project_name != null &&
        String(pipeline.project_name).trim().toLowerCase() ===
          String(selectedProject.project_name).trim().toLowerCase();

      return matchesProjectId || matchesProjectName;
    });
  }, [pipelines, selectedProject, formData.project_id]);

  const selectedPipeline = useMemo(
    () =>
      projectPipelines.find(
        pipeline =>
          String(pipeline.pipeline_id) === String(formData.pipeline_id)
      ),
    [projectPipelines, formData.pipeline_id]
  );

  const projectProgress = Number(
    selectedProject?.progress_percent ??
    selectedProject?.progress_percentage ??
    0
  );

  const plannedLength = Number(
    selectedPipeline?.planned_length_m || 0
  );

  const completedLength = Number(
    selectedPipeline?.completed_length_m || 0
  );

  const pendingLength = Number(
    selectedPipeline?.pending_length_m ??
    selectedPipeline?.remaining_length_m ??
    0
  );

  const noPendingWork = Boolean(
    selectedPipeline && pendingLength <= 0
  );

  const handleProjectChange = event => {
    setFormData(previous => ({
      ...previous,
      project_id: event.target.value,
      pipeline_id: "",
      length_laid_m: ""
    }));

    setMessage({ type: "", text: "" });
  };

  const handlePipelineChange = event => {
    setFormData(previous => ({
      ...previous,
      pipeline_id: event.target.value,
      length_laid_m: ""
    }));

    setMessage({ type: "", text: "" });
  };

  const handleChange = event => {
    const { name, value } = event.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));

    setMessage({ type: "", text: "" });
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    if (!formData.project_id || !formData.pipeline_id) {
      setMessage({
        type: "error",
        text: "Please select a project and pipeline."
      });
      return;
    }

    if (!formData.progress_date || formData.progress_date > getToday()) {
      setMessage({
        type: "error",
        text: "Please select a valid progress date."
      });
      return;
    }

    if (noPendingWork) {
      setMessage({
        type: "error",
        text: "No pending work is available for this pipeline."
      });
      return;
    }

    const enteredLength = Number(formData.length_laid_m);

    if (!Number.isFinite(enteredLength) || enteredLength <= 0) {
      setMessage({
        type: "error",
        text: "Please enter a length greater than zero."
      });
      return;
    }

    if (enteredLength > pendingLength) {
      setMessage({
        type: "error",
        text: `Maximum remaining work is ${formatNumber(pendingLength)} m.`
      });
      return;
    }

    if (!formData.recorded_by.trim()) {
      setMessage({
        type: "error",
        text: "Please enter the employee ID."
      });
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          pipeline_id: formData.pipeline_id,
          progress_date: formData.progress_date,
          length_laid_m: enteredLength,
          recorded_by: formData.recorded_by.trim()
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to save daily progress."
        );
      }

      // Refresh the Daily Progress component's own data.
      const localRefresh = await fetchData(false);

      // Refresh the parent App's Dashboard and Alert report data.
      let dashboardRefresh = true;

      if (typeof onProgressSaved === "function") {
        dashboardRefresh = await onProgressSaved();
      }

      setFormData(previous => ({
        ...previous,
        length_laid_m: ""
      }));

      if (!localRefresh || dashboardRefresh === false) {
        setMessage({
          type: "success",
          text: "Progress saved successfully, but report refresh failed. Please refresh the page."
        });
      } else {
        setMessage({
          type: "success",
          text: "Daily progress saved successfully! Dashboard, project reports and alerts have been updated."
        });
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Something went wrong."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = async () => {
    setMessage({ type: "", text: "" });
    await fetchData();

    if (typeof onProgressSaved === "function") {
      await onProgressSaved();
    }
  };

  return (
    <div className="daily-progress-page">
      <div className="dp-top-heading">
        <div>
          <h2>
            <ClipboardList size={23} />
            Daily Progress
          </h2>
        </div>

        <button
          type="button"
          className="dp-refresh-button"
          onClick={handleRefresh}
          disabled={loading || saving}
        >
          <RefreshCw
            size={16}
            className={loading ? "dp-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      {loading && projects.length === 0 ? (
        <div className="dp-loading-state">
          <RefreshCw size={25} className="dp-spinning" />
          <p>Loading project information...</p>
        </div>
      ) : (
        <section className="dp-card">
          <div className="dp-section-heading">
            <FolderKanban size={19} />
            <h3>Enter Daily Progress</h3>
          </div>

          <form className="daily-progress-form" onSubmit={handleSubmit}>
            <div className="dp-form-grid">
              <div className="dp-form-field">
                <label htmlFor="project_id">
                  <FolderKanban size={15} />
                  Select Project
                </label>

                <select
                  id="project_id"
                  name="project_id"
                  value={formData.project_id}
                  onChange={handleProjectChange}
                  required
                >
                  <option value="">Choose a project</option>

                  {projects.map(project => (
                    <option
                      key={project.project_id}
                      value={project.project_id}
                    >
                      {project.project_id} - {project.project_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dp-form-field">
                <label htmlFor="pipeline_id">
                  <Construction size={15} />
                  Select Pipeline
                </label>

                <select
                  id="pipeline_id"
                  name="pipeline_id"
                  value={formData.pipeline_id}
                  onChange={handlePipelineChange}
                  disabled={!formData.project_id}
                  required
                >
                  <option value="">Choose a pipeline</option>

                  {projectPipelines.map(pipeline => (
                    <option
                      key={pipeline.pipeline_id}
                      value={pipeline.pipeline_id}
                      disabled={
                        Number(
                          pipeline.pending_length_m ??
                          pipeline.remaining_length_m ??
                          0
                        ) <= 0
                      }
                    >
                      {pipeline.pipeline_id} - {pipeline.pipeline_name}
                    </option>
                  ))}
                </select>

                {formData.project_id && projectPipelines.length === 0 && (
                  <small className="dp-field-hint">
                    No pipelines available for this project.
                  </small>
                )}
              </div>

              <div className="dp-form-field">
                <label htmlFor="progress_date">
                  <CalendarDays size={15} />
                  Progress Date
                </label>

                <input
                  id="progress_date"
                  type="date"
                  name="progress_date"
                  value={formData.progress_date}
                  onChange={handleChange}
                  max={getToday()}
                  required
                />
              </div>

              <div className="dp-form-field">
                <label htmlFor="length_laid_m">
                  <Ruler size={15} />
                  Length Laid (metres)
                </label>

                <div className="dp-input-with-unit">
                  <input
                    id="length_laid_m"
                    type="number"
                    name="length_laid_m"
                    placeholder="Enter length"
                    value={formData.length_laid_m}
                    onChange={handleChange}
                    min="0.01"
                    max={pendingLength}
                    step="0.01"
                    disabled={!selectedPipeline || noPendingWork}
                    required
                  />
                  <span>m</span>
                </div>

                {selectedPipeline && !noPendingWork && (
                  <small className="dp-field-hint">
                    Maximum allowed: {formatNumber(pendingLength)} m
                  </small>
                )}
              </div>

              <div className="dp-form-field">
                <label htmlFor="recorded_by">
                  <UserRound size={15} />
                  Recorded By (Employee ID)
                </label>

                <input
                  id="recorded_by"
                  type="text"
                  name="recorded_by"
                  placeholder="Example: E01"
                  value={formData.recorded_by}
                  onChange={handleChange}
                  maxLength={20}
                  required
                />
              </div>
            </div>

            {selectedProject && (
              <div className="dp-info-panel">
                <div className="dp-info-heading">
                  <div>
                    <h4>Selected Project Information</h4>
                    <p>
                      {selectedProject.project_id} - {selectedProject.project_name}
                    </p>
                  </div>

                  <span className="dp-progress-badge">
                    {formatPercentage(projectProgress)} Complete
                  </span>
                </div>

                <div className="dp-location">
                  <MapPin size={14} />
                  {selectedProject.location || "Location not available"}
                </div>

                <div className="dp-metrics">
                  <div>
                    <span>Planned Length</span>
                    <strong>{formatNumber(selectedProject.planned_length_m)} m</strong>
                  </div>

                  <div>
                    <span>Completed Length</span>
                    <strong>{formatNumber(selectedProject.completed_length_m)} m</strong>
                  </div>

                  <div>
                    <span>Pending Length</span>
                    <strong>{formatNumber(selectedProject.pending_length_m)} m</strong>
                  </div>
                </div>
              </div>
            )}

            {selectedPipeline && (
              <div className="dp-info-panel dp-pipeline-panel">
                <h4>Selected Pipeline Information</h4>

                <p className="dp-pipeline-name">
                  {selectedPipeline.pipeline_id} - {selectedPipeline.pipeline_name}
                </p>

                <div className="dp-metrics">
                  <div>
                    <span>Planned</span>
                    <strong>{formatNumber(plannedLength)} m</strong>
                  </div>

                  <div>
                    <span>Completed</span>
                    <strong>{formatNumber(completedLength)} m</strong>
                  </div>

                  <div>
                    <span>Pending</span>
                    <strong>{formatNumber(pendingLength)} m</strong>
                  </div>
                </div>
              </div>
            )}

            {selectedPipeline && noPendingWork && (
              <div className="dp-no-pending-alert" role="alert">
                <AlertCircle size={20} />

                <div>
                  <strong>No Pending Work Available</strong>
                  <p>
                    This pipeline is already completed. You cannot submit
                    any more progress for this pipeline.
                  </p>
                </div>
              </div>
            )}

            {message.text && (
              <div className={`dp-message ${message.type}`} role="status">
                {message.type === "success" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <AlertCircle size={18} />
                )}

                <span>{message.text}</span>
              </div>
            )}

            <div className="dp-form-footer">
              <p>
                <span>*</span> All fields are required.
              </p>

              <button
                type="submit"
                className="dp-save-button"
                disabled={
                  saving ||
                  loading ||
                  !selectedPipeline ||
                  noPendingWork
                }>
                {saving ? (
                  <>
                    <RefreshCw size={17} className="dp-spinning" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Progress
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

export default DailyProgress;