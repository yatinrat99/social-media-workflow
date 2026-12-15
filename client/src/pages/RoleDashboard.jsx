
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";
import "./RoleDashboard.css";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

function CreativeFilePreview({ file }) {
  if (!file?.url) return null;

  if (file.type === "image") {
    return (
      <a href={file.url} target="_blank" rel="noreferrer">
        <img src={file.url} alt="Submitted creative" />
      </a>
    );
  }

  if (file.type === "video") {
    return <video src={file.url} controls preload="metadata" />;
  }

  return (
    <a className="creative-file-pdf" href={file.url} target="_blank" rel="noreferrer">
      Open PDF
    </a>
  );
}

function ReferenceMaterialPreview({ material }) {
  if (!material?.url) return null;

  if (material.type === "image") {
    return (
      <a href={material.url} target="_blank" rel="noreferrer">
        <img src={material.url} alt="Task reference" />
      </a>
    );
  }

  if (material.type === "video") {
    return <video src={material.url} controls preload="metadata" />;
  }

  if (material.type === "pdf") {
    return <a className="creative-file-pdf" href={material.url} target="_blank" rel="noreferrer">Open PDF</a>;
  }

  return <a href={material.url} target="_blank" rel="noreferrer">Open reference link</a>;
}

export default function RoleDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const roleBasePath = {
    admin: "/admin",
    sme: "/sme",
    designer: "/designer"
  }[user?.role] || "/dashboard";
  const tasksPath = `${roleBasePath}/tasks`;
  const isTasksPage =
    location.pathname === tasksPath ||
    location.pathname.startsWith(`${tasksPath}/`);

  const [tasks, setTasks] = useState([]);
  const [smes, setSmes] = useState([]);
  const [designers, setDesigners] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [smesLoading, setSmesLoading] = useState(false);
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [error, setError] = useState("");
  const [referenceError, setReferenceError] = useState("");
  const [referenceNotice, setReferenceNotice] = useState("");
  const [designerError, setDesignerError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [creatives, setCreatives] = useState([]);
  const [creativesLoading, setCreativesLoading] = useState(false);
  const [creativeError, setCreativeError] = useState("");
  const [creativeNotice, setCreativeNotice] = useState("");
  const [reviewingCreativeId, setReviewingCreativeId] = useState("");
  const [rejectingCreative, setRejectingCreative] = useState(null);
  const [rejectingReference, setRejectingReference] = useState(null);
  const [viewingCreative, setViewingCreative] = useState(null);
  const [viewingReference, setViewingReference] = useState(null);
  const [viewingTask, setViewingTask] = useState(null);
  const [creativeFeedback, setCreativeFeedback] = useState("");
  const [referenceRejectionReason, setReferenceRejectionReason] = useState("");
  const [selectedDesigners, setSelectedDesigners] = useState({});
  const [assigningDesignerTaskId, setAssigningDesignerTaskId] = useState("");
  const [reviewingReferenceId, setReviewingReferenceId] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    platform: "Instagram",
    deadline: "",
    assignedSME: ""
  });

  const loadTasks = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");

    try {
      const response = await API.get("/tasks");

      setTasks(
        Array.isArray(response.data.tasks)
          ? response.data.tasks
          : []
      );

      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tasks");
      setTasks([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadSMEs = useCallback(async () => {
    setSmesLoading(true);

    try {
      const response = await API.get("/tasks/smes");

      setSmes(
        Array.isArray(response.data.smes)
          ? response.data.smes
          : []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load SMEs");
      setSmes([]);
    } finally {
      setSmesLoading(false);
    }
  }, []);

  const loadCreatives = useCallback(async () => {
    setCreativesLoading(true);
    setCreativeError("");

    try {
      const response = await API.get("/creatives");
      const list = Array.isArray(response.data)
        ? response.data
        : response.data.creatives;
      setCreatives(Array.isArray(list) ? list : []);
    } catch (err) {
      setCreativeError(
        err.response?.data?.message || "Unable to load submitted creatives."
      );
      setCreatives([]);
    } finally {
      setCreativesLoading(false);
    }
  }, []);

  const loadReferences = useCallback(async () => {
    setReferenceError("");

    try {
      const response = await API.get("/references");
      setReferences(
        Array.isArray(response.data.references)
          ? response.data.references
          : []
      );
    } catch (err) {
      setReferenceError(
        err.response?.data?.message || "Unable to load task references."
      );
      setReferences([]);
    }
  }, []);

  const loadDesigners = useCallback(async () => {
    setDesignerError("");

    try {
      const response = await API.get("/references/designers");
      setDesigners(
        Array.isArray(response.data.designers)
          ? response.data.designers
          : []
      );
    } catch (err) {
      setDesignerError(
        err.response?.data?.message || "Unable to load designers."
      );
      setDesigners([]);
    }
  }, []);

  const loadWorkflowData = useCallback(async () => {
    setWorkflowLoading(true);
    const requests = [loadCreatives(), loadReferences()];
    if (user?.role === "sme") requests.push(loadDesigners());
    await Promise.all(requests);
    setWorkflowLoading(false);
  }, [loadCreatives, loadDesigners, loadReferences, user?.role]);

  useEffect(() => {
    if (!user?.id) return;

    loadTasks();

    if (user?.role === "admin") {
      loadSMEs();
    }
    loadWorkflowData();
  }, [user?.id, user?.role, loadSMEs, loadTasks, loadWorkflowData]);

  useEffect(() => {
    const refreshTasks = () => {
      if (document.visibilityState === "visible") {
        loadTasks();
        loadWorkflowData();
      }
    };

    window.addEventListener("focus", refreshTasks);
    document.addEventListener("visibilitychange", refreshTasks);

    return () => {
      window.removeEventListener("focus", refreshTasks);
      document.removeEventListener("visibilitychange", refreshTasks);
    };
  }, [loadTasks, loadWorkflowData]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (creatingTask) return;

    setCreatingTask(true);
    try {
      await API.post("/tasks", form);

      setForm({
        title: "",
        description: "",
        platform: "Instagram",
        deadline: "",
        assignedSME: ""
      });

      setShowForm(false);
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Task creation failed");
    } finally {
      setCreatingTask(false);
    }
  };

  const reviewReference = async (reference, status, rejectionReason = "") => {
    if (!reference?._id) return;
    if (status === "Rejected" && !rejectionReason.trim()) {
      setReferenceError("A rejection reason is required.");
      return;
    }
    if (
      status === "Approved" &&
      !window.confirm("Approve this reference and allow designer assignment?")
    ) {
      return;
    }

    setReviewingReferenceId(reference._id);
    setReferenceError("");
    setReferenceNotice("");

    try {
      const response = await API.patch(`/references/${reference._id}/review`, {
        status,
        ...(status === "Rejected"
          ? { rejectionReason: rejectionReason.trim() }
          : {})
      });

      setReferenceNotice(response.data.message || `Reference ${status.toLowerCase()}.`);
      setRejectingReference(null);
      setReferenceRejectionReason("");
      await Promise.all([
        loadTasks({ silent: true }),
        loadWorkflowData()
      ]);
    } catch (err) {
      setReferenceError(
        err.response?.data?.message || "Unable to review this reference."
      );
    } finally {
      setReviewingReferenceId("");
    }
  };

  const assignDesigner = async (task) => {
    const designerId =
      selectedDesigners[task._id] || task.assignedDesigner?._id;

    if (!designerId) {
      setReferenceError("Select a designer before assigning this task.");
      return;
    }

    setAssigningDesignerTaskId(task._id);
    setReferenceError("");
    setReferenceNotice("");

    try {
      const response = await API.patch(`/references/assign/${task._id}`, {
        designerId
      });
      setReferenceNotice(response.data.message || "Designer assigned successfully.");
      setTasks((currentTasks) =>
        currentTasks.map((item) =>
          item._id === task._id
            ? { ...item, assignedDesigner: response.data.task.assignedDesigner }
            : item
        )
      );
      await Promise.all([
        loadTasks({ silent: true }),
        loadWorkflowData()
      ]);
    } catch (err) {
      setReferenceError(
        err.response?.data?.message || "Unable to assign this designer."
      );
    } finally {
      setAssigningDesignerTaskId("");
    }
  };

  const reviewCreative = async (creative, status, feedback = "") => {
    if (!creative?._id) return;
    if (status === "Rejected" && !feedback.trim()) {
      setCreativeError("Rejection feedback is required.");
      return;
    }
    if (
      status === "Approved" &&
      !window.confirm(
        user?.role === "admin"
          ? "Approve this creative as final and complete the task?"
          : "Approve this creative and send it to Admin Review?"
      )
    ) {
      return;
    }

    setReviewingCreativeId(creative._id);
    setCreativeError("");
    setCreativeNotice("");

    try {
      const reviewPath = user?.role === "admin"
        ? `/creatives/${creative._id}/admin-review`
        : `/creatives/${creative._id}/review`;
      const response = await API.patch(reviewPath, {
        status,
        ...(status === "Rejected" ? { feedback: feedback.trim() } : {})
      });

      setCreativeNotice(response.data.message || `Creative ${status.toLowerCase()}.`);
      setRejectingCreative(null);
      setCreativeFeedback("");
      const nextTaskStatus = user?.role === "admin"
        ? status === "Approved" ? "Completed" : "Admin Rejected"
        : status === "Approved" ? "Admin Review" : "SME Rejected";
      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          String(task._id) === String(creative.task?._id)
            ? { ...task, status: nextTaskStatus }
            : task
        )
      );
      setCreatives((currentCreatives) =>
        currentCreatives.map((item) =>
          item._id === creative._id
            ? {
                ...item,
                ...(response.data.creative || {}),
                ...(user?.role === "admin"
                  ? {
                      adminStatus: status,
                      adminFeedback: status === "Rejected" ? feedback.trim() : ""
                    }
                  : {
                      status,
                      feedback: status === "Rejected" ? feedback.trim() : ""
                    }),
                task: {
                  ...item.task,
                  status: nextTaskStatus
                }
              }
            : item
        )
      );
      await Promise.all([
        loadTasks({ silent: true }),
        loadWorkflowData()
      ]);
    } catch (err) {
      setCreativeError(
        err.response?.data?.message || "Unable to review this creative."
      );
    } finally {
      setReviewingCreativeId("");
    }
  };

  const statusClass = (status) => {
    return status.toLowerCase().replaceAll(" ", "-");
  };

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status !== "Completed"
  ).length;

  const taskReferences = (taskId) =>
    references.filter(
      (reference) => String(reference.task?._id || reference.task) === String(taskId)
    );
  const taskCreatives = (taskId) =>
    creatives.filter(
      (creative) => String(creative.task?._id || creative.task) === String(taskId)
    );
  const renderTaskActions = (task) => {
    const taskRefList = taskReferences(task._id);
    const taskCreativeList = taskCreatives(task._id);
    const referenceWithStatus = (status) =>
      taskRefList.find((reference) => reference.status === status);
    const creativeMatching = (predicate) =>
      taskCreativeList.find(predicate);
    const pendingReference = referenceWithStatus("Pending");
    const approvedReference = referenceWithStatus("Approved");
    const rejectedReference = referenceWithStatus("Rejected");
    const pendingCreative = creativeMatching(
      (creative) => creative.status === "Pending"
    );
    const smeRejectedCreative = creativeMatching(
      (creative) => creative.status === "Rejected"
    );
    const adminRejectedCreative = creativeMatching(
      (creative) =>
        creative.status === "Approved" && creative.adminStatus === "Rejected"
    );
    const finalCreative = creativeMatching(
      (creative) =>
        creative.status === "Approved" && creative.adminStatus === "Approved"
    );
    const reviewableCreative = creativeMatching(
      (creative) =>
        creative.status === "Approved" && creative.adminStatus === "Pending"
    );
    const actionButton = (label, onClick, disabled = false, className = "") => (
      <button
        key={label}
        type="button"
        className={className}
        disabled={disabled}
        onClick={onClick}
      >
        {label}
      </button>
    );
    const viewTaskButton = actionButton("View Task", () => setViewingTask(task));
    const viewReferenceButton = (reference, label = "View Reference") =>
      actionButton(
        label,
        () => setViewingReference(reference),
        !reference || workflowLoading
      );
    const viewCreativeButton = (creative, label = "View Creative") =>
      actionButton(
        label,
        () => setViewingCreative(creative),
        !creative || workflowLoading
      );

    if (user?.role === "admin") {
      if (task.status === "Reference Submitted") {
        return (
          <div className="dashboard-task-actions">
            {viewReferenceButton(pendingReference)}
            {actionButton(
              "Approve Reference",
              () => reviewReference(pendingReference, "Approved"),
              !pendingReference || workflowLoading || reviewingReferenceId === pendingReference?._id,
              "action-approve-button"
            )}
            {actionButton(
              "Reject Reference",
              () => {
                setRejectingReference(pendingReference);
                setReferenceRejectionReason("");
                setReferenceError("");
              },
              !pendingReference || workflowLoading || reviewingReferenceId === pendingReference?._id,
              "action-reject-button"
            )}
          </div>
        );
      }

      if (task.status === "Reference Approved") {
        return (
          <div className="dashboard-task-actions">
            {viewReferenceButton(approvedReference)}
          </div>
        );
      }

      if (task.status === "Admin Review") {
        return (
          <div className="dashboard-task-actions admin-final-actions">
            {viewCreativeButton(reviewableCreative)}
            {actionButton(
              "Final Approve",
              () => reviewCreative(reviewableCreative, "Approved"),
              !reviewableCreative || workflowLoading || reviewingCreativeId === reviewableCreative?._id,
              "creative-approve-button"
            )}
            {actionButton(
              "Final Reject",
              () => {
                setRejectingCreative(reviewableCreative);
                setCreativeFeedback("");
                setCreativeError("");
              },
              !reviewableCreative || workflowLoading || reviewingCreativeId === reviewableCreative?._id,
              "creative-reject-button"
            )}
          </div>
        );
      }

      if (task.status === "Completed") {
        return (
          <div className="dashboard-task-actions">
            {viewTaskButton}
            {viewCreativeButton(finalCreative, "View Final Creative")}
          </div>
        );
      }

      if (task.status === "Admin Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View Rejection Feedback",
              () => setViewingCreative(adminRejectedCreative),
              !adminRejectedCreative || workflowLoading
            )}
          </div>
        );
      }

      if (task.status === "Reference Rejected") {
        return (
          <div className="dashboard-task-actions">
            {viewReferenceButton(rejectedReference)}
            {actionButton(
              "View Rejection Feedback",
              () => setViewingReference(rejectedReference),
              !rejectedReference || workflowLoading
            )}
          </div>
        );
      }

      if (task.status === "Creative Submitted") {
        return <div className="dashboard-task-actions">{viewCreativeButton(pendingCreative)}</div>;
      }

      if (task.status === "SME Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View SME Feedback",
              () => setViewingCreative(smeRejectedCreative),
              !smeRejectedCreative || workflowLoading
            )}
          </div>
        );
      }

      return <div className="dashboard-task-actions">{viewTaskButton}</div>;
    }

    if (user?.role === "sme") {
      if (task.status === "Pending") {
        return (
          <div className="dashboard-task-actions">
            {viewTaskButton}
            {actionButton("Upload Reference", () => navigate(`/sme/references/${task._id}`))}
          </div>
        );
      }

      if (task.status === "Reference Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View Rejection Feedback",
              () => setViewingReference(rejectedReference),
              !rejectedReference || workflowLoading
            )}
            {actionButton("Resubmit Reference", () => navigate(`/sme/references/${task._id}`))}
          </div>
        );
      }

      if (task.status === "Reference Submitted") {
        return <div className="dashboard-task-actions">{viewReferenceButton(pendingReference)}</div>;
      }

      if (task.status === "Reference Approved") {
        return (
          <div className="dashboard-task-actions">
            {viewReferenceButton(approvedReference, "View Approved Reference")}
            <label className="dashboard-action-label" htmlFor={`assign-${task._id}`}>
              Designer
            </label>
            <select
              id={`assign-${task._id}`}
              value={
                selectedDesigners[task._id] ||
                task.assignedDesigner?._id ||
                ""
              }
              onChange={(event) =>
                setSelectedDesigners((current) => ({
                  ...current,
                  [task._id]: event.target.value
                }))
              }
              disabled={workflowLoading || assigningDesignerTaskId === task._id || designers.length === 0}
            >
              <option value="">
                {workflowLoading ? "Loading designers..." : "Select a designer"}
              </option>
              {designers.map((designer) => (
                <option key={designer._id} value={designer._id}>
                  {designer.name} ({designer.email})
                </option>
              ))}
            </select>
            {actionButton(
              assigningDesignerTaskId === task._id
                ? "Saving assignment..."
                : "Assign / Change Designer",
              () => assignDesigner(task),
              workflowLoading || assigningDesignerTaskId === task._id || designers.length === 0,
              "action-assign-button"
            )}
          </div>
        );
      }

      if (task.status === "Creative Submitted") {
        return (
          <div className="dashboard-task-actions">
            {viewCreativeButton(pendingCreative)}
            {actionButton(
              reviewingCreativeId === pendingCreative?._id ? "Saving..." : "Approve Creative",
              () => reviewCreative(pendingCreative, "Approved"),
              !pendingCreative || workflowLoading || reviewingCreativeId === pendingCreative?._id,
              "creative-approve-button"
            )}
            {actionButton(
              "Reject Creative",
              () => {
                setRejectingCreative(pendingCreative);
                setCreativeFeedback("");
                setCreativeError("");
              },
              !pendingCreative || workflowLoading || reviewingCreativeId === pendingCreative?._id,
              "creative-reject-button"
            )}
          </div>
        );
      }

      if (task.status === "SME Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View SME Feedback",
              () => setViewingCreative(smeRejectedCreative),
              !smeRejectedCreative || workflowLoading
            )}
          </div>
        );
      }

      if (task.status === "Admin Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View Admin Feedback",
              () => setViewingCreative(adminRejectedCreative),
              !adminRejectedCreative || workflowLoading
            )}
          </div>
        );
      }

      if (task.status === "Completed") {
        return <div className="dashboard-task-actions">{viewCreativeButton(finalCreative, "View Final Creative")}</div>;
      }

      if (task.status === "Admin Review") {
        return <div className="dashboard-task-actions">{viewCreativeButton(reviewableCreative)}</div>;
      }

      return <div className="dashboard-task-actions">{viewTaskButton}</div>;
    }

    if (user?.role === "designer") {
      if (task.status === "Reference Approved") {
        return (
          <div className="dashboard-task-actions">
            {viewTaskButton}
            {viewReferenceButton(approvedReference)}
            {actionButton("Create Creative", () => navigate(`/designer/tasks/${task._id}`))}
            {actionButton("Upload Creative", () => navigate(`/designer/upload/${task._id}`))}
          </div>
        );
      }

      if (task.status === "SME Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View SME Feedback",
              () => setViewingCreative(smeRejectedCreative),
              !smeRejectedCreative || workflowLoading
            )}
            {actionButton("Edit and Resubmit Creative", () => navigate(`/designer/upload/${task._id}`))}
          </div>
        );
      }

      if (task.status === "Admin Rejected") {
        return (
          <div className="dashboard-task-actions">
            {actionButton(
              "View Admin Feedback",
              () => setViewingCreative(adminRejectedCreative),
              !adminRejectedCreative || workflowLoading
            )}
            {actionButton("Edit and Resubmit Creative", () => navigate(`/designer/upload/${task._id}`))}
          </div>
        );
      }

      if (task.status === "Completed") {
        return <div className="dashboard-task-actions">{viewCreativeButton(finalCreative, "View Final Creative")}</div>;
      }

      if (task.status === "Creative Submitted") {
        return <div className="dashboard-task-actions">{viewCreativeButton(pendingCreative)}</div>;
      }

      if (task.status === "Admin Review") {
        return <div className="dashboard-task-actions">{viewCreativeButton(reviewableCreative)}</div>;
      }

      return <div className="dashboard-task-actions">{viewTaskButton}</div>;
    }

    return null;
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2 className="brand">CreativeFlow</h2>

        <div className="sidebar-user">
          <div className="avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h4>{user?.name}</h4>
            <span>{user?.role}</span>
          </div>
        </div>

        <nav aria-label="Dashboard navigation">
          <NavLink
            to={roleBasePath}
            end
            className={({ isActive }) => isActive ? "active" : ""}
          >
            Dashboard
          </NavLink>
          <NavLink
            to={tasksPath}
            className={({ isActive }) => isActive ? "active" : ""}
          >
            Tasks
          </NavLink>
          {user?.role === "admin" && (
            <NavLink
              to="/admin/references"
              className={({ isActive }) => isActive ? "active" : ""}
            >
              Reference Management
            </NavLink>
          )}
        </nav>

        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <h1>{user?.role?.toUpperCase()} {isTasksPage ? "Tasks" : "Dashboard"}</h1>
            <p>
              {isTasksPage
                ? "Review and manage tasks in your workflow."
                : "Manage your creative workflow"}
            </p>
          </div>
          <div className="top-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        </header>

        {!isTasksPage && <section className="welcome">
          <div>
            <h2>Welcome back, {user?.name}!</h2>
            <p>Here is your workflow overview.</p>
          </div>

          {user?.role === "admin" && (
            <button onClick={() => setShowForm(!showForm)}>
              {showForm ? "Close Form" : "+ Create New Task"}
            </button>
          )}
        </section>}

        {!isTasksPage && <section className="stats">
          <div className="stat-card">
            <span>Total Tasks</span>
            <h2>{tasks.length}</h2>
          </div>

          <div className="stat-card">
            <span>Pending Tasks</span>
            <h2>{pendingTasks}</h2>
          </div>

          <div className="stat-card">
            <span>Completed Tasks</span>
            <h2>{completedTasks}</h2>
          </div>
        </section>}

        {!isTasksPage && showForm && user?.role === "admin" && (
          <section className="task-form-card">
            <h2>Create New Task</h2>

            <form onSubmit={createTask}>
              <label>Task Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter task title"
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter task description"
                required
              />

              <label>Platform</label>
              <select
                name="platform"
                value={form.platform}
                onChange={handleChange}
              >
                <option>Instagram</option>
                <option>Facebook</option>
                <option>LinkedIn</option>
                <option>YouTube</option>
                <option>Other</option>
              </select>

              <label>Deadline</label>
              <input
                type="date"
                name="deadline"
                value={form.deadline}
                onChange={handleChange}
                required
              />

              <label>Assign SME</label>
              <select
                name="assignedSME"
                value={form.assignedSME}
                onChange={handleChange}
                required
                disabled={smesLoading || creatingTask}
              >
                <option value="">
                  {smesLoading ? "Loading SMEs..." : "Select SME"}
                </option>
                {smes.map((sme) => (
                  <option key={sme._id} value={sme._id}>
                    {sme.name} ({sme.email})
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={creatingTask || smesLoading || smes.length === 0}
              >
                {creatingTask ? "Creating..." : "Create Task"}
              </button>
            </form>
          </section>
        )}

        {error && <div className="dashboard-error">{error}</div>}
        {referenceError && !rejectingReference && (
          <div className="dashboard-error" role="alert">{referenceError}</div>
        )}
        {designerError && (
          <div className="dashboard-error" role="alert">{designerError}</div>
        )}
        {user?.role !== "sme" && creativeError && !rejectingCreative && (
          <div className="dashboard-error" role="alert">{creativeError}</div>
        )}
        {referenceNotice && (
          <div className="creative-review-notice" role="status">{referenceNotice}</div>
        )}
        {user?.role !== "sme" && creativeNotice && (
          <div className="creative-review-notice" role="status">{creativeNotice}</div>
        )}

        <section className="tasks-section" id="tasks">
          <div className="section-heading">
            <h2>{isTasksPage ? "Tasks" : "Recent Tasks"}</h2>
            <button
              type="button"
              onClick={() => {
                loadTasks();
                loadWorkflowData();
              }}
              disabled={loading || workflowLoading}
            >
              {loading || workflowLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p>Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <h3>
                {user?.role === "designer"
                  ? "No tasks assigned yet"
                  : "No tasks available"}
              </h3>
              <p>
                {user?.role === "designer"
                  ? "Approved tasks appear here after an Admin assigns you as the Designer."
                  : user?.role === "sme"
                    ? "Tasks assigned to you will appear here."
                    : "Create a task to get started."}
              </p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Task</th>
                    <th>Platform</th>
                    <th>Deadline</th>
                    <th>SME</th>
                    <th>Designer</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {tasks.map((task) => {
                    return (
                    <tr key={task._id}>
                      <td>
                        {renderTaskActions(task)}
                      </td>
                      <td>
                        <strong>{task.title}</strong>
                        <small>{task.description}</small>
                      </td>
                      <td>{task.platform}</td>
                      <td>
                        {new Date(task.deadline).toLocaleDateString()}
                      </td>
                      <td>{task.assignedSME?.name || "-"}</td>
                      <td>{task.assignedDesigner?.name || "-"}</td>
                      <td>
                        <span className={`status ${statusClass(task.status)}`}>
                          {task.status}
                        </span>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {user?.role === "sme" && (
          <section className="tasks-section creative-review-section">
            <div className="section-heading">
              <div>
                <h2>Submitted Creatives</h2>
                <p>Review creatives submitted for your assigned tasks.</p>
              </div>
              <button type="button" onClick={loadCreatives} disabled={creativesLoading}>
                {creativesLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {creativeError && (
              <div className="dashboard-error" role="alert">{creativeError}</div>
            )}
            {creativeNotice && (
              <div className="creative-review-notice" role="status">{creativeNotice}</div>
            )}

            {creativesLoading ? (
              <p role="status">Loading submitted creatives...</p>
            ) : creatives.length === 0 ? (
              <div className="empty-state">
                <h3>No creatives submitted yet</h3>
                <p>Designer submissions for your tasks will appear here.</p>
              </div>
            ) : (
              <div className="creative-review-list">
                {creatives.map((creative) => (
                  <article className="creative-review-card" key={creative._id}>
                    <div className="creative-review-heading">
                      <div>
                        <h3>{creative.task?.title || "Task unavailable"}</h3>
                        <p>
                          Submitted by {creative.submittedBy?.name || "Designer"}
                          {creative.submittedBy?.email ? ` (${creative.submittedBy.email})` : ""}
                        </p>
                      </div>
                      <span className={`status ${creative.status?.toLowerCase() || "pending"}`}>
                        {creative.status || "Pending"}
                      </span>
                    </div>

                    {creative.feedback && (
                      <p className="creative-review-feedback">
                        <strong>SME feedback:</strong> {creative.feedback}
                      </p>
                    )}

                    <div className="creative-review-files">
                      {(creative.files || []).map((file, index) => (
                        <div className="creative-review-file" key={`${file.url}-${index}`}>
                          <CreativeFilePreview file={file} />
                          <span>{file.type}</span>
                        </div>
                      ))}
                    </div>

                    {creative.status === "Pending" && (
                      <div className="creative-review-actions">
                        <button
                          type="button"
                          className="creative-approve-button"
                          disabled={reviewingCreativeId === creative._id}
                          onClick={() => reviewCreative(creative, "Approved")}
                        >
                          {reviewingCreativeId === creative._id ? "Saving..." : "Approve"}
                        </button>
                        <button
                          type="button"
                          className="creative-reject-button"
                          disabled={reviewingCreativeId === creative._id}
                          onClick={() => {
                            setRejectingCreative(creative);
                            setCreativeFeedback("");
                            setCreativeError("");
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {rejectingCreative && (
        <div className="creative-review-overlay">
          <section
            className="creative-review-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="creative-review-dialog-title"
          >
            <h2 id="creative-review-dialog-title">
              {user?.role === "admin" ? "Reject final creative" : "Reject creative"}
            </h2>
            <p>
              {user?.role === "admin"
                ? "Provide feedback so the Designer knows what to improve."
                : "Provide feedback so the Designer knows what to revise."}
            </p>
            {creativeError && (
              <div className="dashboard-error" role="alert">{creativeError}</div>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!creativeFeedback.trim()) {
                  setCreativeError("Rejection feedback is required.");
                  return;
                }
                reviewCreative(rejectingCreative, "Rejected", creativeFeedback);
              }}
            >
              <label htmlFor="creative-feedback">Feedback</label>
              <textarea
                id="creative-feedback"
                rows="4"
                value={creativeFeedback}
                onChange={(event) => setCreativeFeedback(event.target.value)}
                required
              />
              <div className="creative-review-dialog-actions">
                <button
                  type="button"
                  disabled={Boolean(reviewingCreativeId)}
                  onClick={() => setRejectingCreative(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="creative-reject-button"
                  disabled={Boolean(reviewingCreativeId) || !creativeFeedback.trim()}
                >
                  {reviewingCreativeId
                    ? "Submitting..."
                    : user?.role === "admin"
                      ? "Confirm Final Rejection"
                      : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {rejectingReference && (
        <div className="creative-review-overlay">
          <section
            className="creative-review-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reference-rejection-title"
          >
            <h2 id="reference-rejection-title">Reject reference</h2>
            <p>Provide a reason so the SME knows what to improve.</p>
            {referenceError && (
              <div className="dashboard-error" role="alert">{referenceError}</div>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                reviewReference(
                  rejectingReference,
                  "Rejected",
                  referenceRejectionReason
                );
              }}
            >
              <label htmlFor="reference-rejection-reason">Rejection reason</label>
              <textarea
                id="reference-rejection-reason"
                rows="4"
                value={referenceRejectionReason}
                onChange={(event) => setReferenceRejectionReason(event.target.value)}
                required
              />
              <div className="creative-review-dialog-actions">
                <button
                  type="button"
                  disabled={Boolean(reviewingReferenceId)}
                  onClick={() => setRejectingReference(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="creative-reject-button"
                  disabled={Boolean(reviewingReferenceId) || !referenceRejectionReason.trim()}
                >
                  {reviewingReferenceId ? "Submitting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {viewingTask && (
        <div className="creative-review-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewingTask(null);
        }}>
          <section
            className="creative-review-dialog workflow-details-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workflow-task-title"
          >
            <div className="admin-creative-dialog-heading">
              <div>
                <p>TASK DETAILS</p>
                <h2 id="workflow-task-title">{viewingTask.title}</h2>
              </div>
              <button type="button" onClick={() => setViewingTask(null)}>Close</button>
            </div>
            <p className="workflow-task-description">{viewingTask.description}</p>
            <div className="admin-creative-task-details">
              <p><strong>Platform:</strong> {viewingTask.platform || "—"}</p>
              <p>
                <strong>Deadline:</strong>{" "}
                {viewingTask.deadline
                  ? new Date(viewingTask.deadline).toLocaleDateString()
                  : "—"}
              </p>
              <p><strong>Status:</strong> {viewingTask.status}</p>
              <p><strong>SME:</strong> {viewingTask.assignedSME?.name || "—"}</p>
              <p><strong>Designer:</strong> {viewingTask.assignedDesigner?.name || "—"}</p>
            </div>
          </section>
        </div>
      )}

      {viewingReference && (
        <div className="creative-review-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewingReference(null);
        }}>
          <section
            className="creative-review-dialog admin-creative-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workflow-reference-title"
          >
            <div className="admin-creative-dialog-heading">
              <div>
                <p>REFERENCE DETAILS</p>
                <h2 id="workflow-reference-title">
                  {viewingReference.task?.title || "Task reference"}
                </h2>
              </div>
              <button type="button" onClick={() => setViewingReference(null)}>Close</button>
            </div>
            <div className="admin-creative-task-details">
              <p><strong>Task description:</strong> {viewingReference.task?.description || "—"}</p>
              <p><strong>Reference status:</strong> {viewingReference.status}</p>
              <p><strong>Submitted by:</strong> {viewingReference.submittedBy?.name || "—"}</p>
              {viewingReference.rejectionReason && (
                <p><strong>Rejection feedback:</strong> {viewingReference.rejectionReason}</p>
              )}
            </div>
            <div className="creative-review-files admin-creative-files">
              {(viewingReference.materials || []).map((material, index) => (
                <div className="creative-review-file" key={`${material.url}-${index}`}>
                  <ReferenceMaterialPreview material={material} />
                  <span>{material.type}</span>
                </div>
              ))}
            </div>
            {(!viewingReference.materials || viewingReference.materials.length === 0) && (
              <p>No reference files were attached.</p>
            )}
          </section>
        </div>
      )}

      {viewingCreative && (
        <div
          className="creative-review-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewingCreative(null);
          }}
        >
          <section
            className="creative-review-dialog admin-creative-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-creative-title"
          >
            <div className="admin-creative-dialog-heading">
              <div>
                <p>CREATIVE DETAILS</p>
                <h2 id="admin-creative-title">
                  {viewingCreative.task?.title || "Creative submission"}
                </h2>
              </div>
              <button type="button" onClick={() => setViewingCreative(null)}>
                Close
              </button>
            </div>

            <div className="admin-creative-task-details">
              <p><strong>Creative status:</strong> {viewingCreative.status}</p>
              <p><strong>Final review status:</strong> {viewingCreative.adminStatus || "Pending"}</p>
              <p><strong>Description:</strong> {viewingCreative.task?.description || "—"}</p>
              <p><strong>Platform:</strong> {viewingCreative.task?.platform || "—"}</p>
              <p>
                <strong>Deadline:</strong>{" "}
                {viewingCreative.task?.deadline
                  ? new Date(viewingCreative.task.deadline).toLocaleDateString()
                  : "—"}
              </p>
              <p>
                <strong>Designer:</strong>{" "}
                {viewingCreative.submittedBy?.name || "Unknown"}
                {viewingCreative.submittedBy?.email
                  ? ` (${viewingCreative.submittedBy.email})`
                  : ""}
              </p>
              <p>
                <strong>SME feedback:</strong>{" "}
                {viewingCreative.feedback || "No feedback provided."}
              </p>
              <p>
                <strong>Admin feedback:</strong>{" "}
                {viewingCreative.adminFeedback || "No final-review feedback provided."}
              </p>
            </div>

            <div className="creative-review-files admin-creative-files">
              {(viewingCreative.files || []).map((file, index) => (
                <div className="creative-review-file" key={`${file.url}-${index}`}>
                  <CreativeFilePreview file={file} />
                  <span>{file.type}</span>
                </div>
              ))}
            </div>
            {(!viewingCreative.files || viewingCreative.files.length === 0) && (
              <p>No creative files were attached.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
