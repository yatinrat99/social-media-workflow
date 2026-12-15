
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";
import "./RoleDashboard.css";
import { Link, useNavigate } from "react-router-dom";
export default function RoleDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [smes, setSmes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    platform: "Instagram",
    deadline: "",
    assignedSME: ""
  });

  const loadTasks = async () => {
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
      setLoading(false);
    }
  };

  const loadSMEs = async () => {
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
    }
  };

  useEffect(() => {
    loadTasks();

    if (user?.role === "admin") {
      loadSMEs();
    }
  }, [user?.role]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const createTask = async (e) => {
    e.preventDefault();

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
      setError("");
      setLoading(true);
      await loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Task creation failed");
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

        <nav>
          <a className="active">Dashboard</a>
          <a href="#tasks">Tasks</a>
          {user?.role === "admin" && (
            <Link to="/admin/references">Reference Management</Link>
          )}
        </nav>

        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <h1>{user?.role?.toUpperCase()} Dashboard</h1>
            <p>Manage your creative workflow</p>
          </div>
          <div className="top-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        </header>

        <section className="welcome">
          <div>
            <h2>Welcome back, {user?.name}!</h2>
            <p>Here is your workflow overview.</p>
          </div>

          {user?.role === "admin" && (
            <button onClick={() => setShowForm(!showForm)}>
              {showForm ? "Close Form" : "+ Create New Task"}
            </button>
          )}
        </section>

        <section className="stats">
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
        </section>

        {showForm && user?.role === "admin" && (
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
              >
                <option value="">Select SME</option>
                {smes.map((sme) => (
                  <option key={sme._id} value={sme._id}>
                    {sme.name} ({sme.email})
                  </option>
                ))}
              </select>

              <button type="submit">Create Task</button>
            </form>
          </section>
        )}

        {error && <div className="dashboard-error">{error}</div>}

        <section className="tasks-section" id="tasks">
          <div className="section-heading">
            <h2>Recent Tasks</h2>
            <button onClick={loadTasks}>Refresh</button>
          </div>

          {loading ? (
            <p>Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <h3>No tasks available</h3>
              <p>Tasks assigned to you will appear here.</p>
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
                  {tasks.map((task) => (
                    <tr key={task._id}>
                      <td>
                        {user?.role === "sme" &&
                          ["Pending", "Reference Rejected"].includes(task.status) && (
                            <button
                              onClick={() => navigate(`/sme/references/${task._id}`)}
                            >
                              Upload Reference
                            </button>
                          )}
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
