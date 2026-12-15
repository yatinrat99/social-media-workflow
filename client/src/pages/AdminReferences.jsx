import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import "./AdminReferences.css";

const filters = ["Pending", "Approved", "Rejected"];

const formatDate = (date) => {
  if (!date) return "—";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "—"
    : parsedDate.toLocaleString();
};

function MaterialPreview({ material }) {
  const { type, url } = material;

  if (!url) return null;

  if (type === "image") {
    return (
      <a className="admin-reference-image-link" href={url} target="_blank" rel="noreferrer">
        <img className="admin-reference-image" src={url} alt="Submitted reference" />
      </a>
    );
  }

  if (type === "video") {
    return <video className="admin-reference-video" src={url} controls preload="metadata" />;
  }

  if (type === "pdf") {
    return (
      <div className="admin-reference-pdf">
        <iframe title="PDF reference preview" src={url} />
        <a href={url} target="_blank" rel="noreferrer">Open PDF in a new tab</a>
      </div>
    );
  }

  return (
    <a className="admin-reference-link" href={url} target="_blank" rel="noreferrer">
      Open reference link
    </a>
  );
}

export default function AdminReferences() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [references, setReferences] = useState([]);
  const [designers, setDesigners] = useState([]);
  const [selectedDesigners, setSelectedDesigners] = useState({});
  const [activeFilter, setActiveFilter] = useState("Pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reviewingId, setReviewingId] = useState("");
  const [assigningTaskId, setAssigningTaskId] = useState("");
  const [rejectingReference, setRejectingReference] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [referencesResponse, designersResponse] = await Promise.all([
        API.get("/references"),
        API.get("/references/designers")
      ]);

      setReferences(
        Array.isArray(referencesResponse.data.references)
          ? referencesResponse.data.references
          : []
      );
      setDesigners(
        Array.isArray(designersResponse.data.designers)
          ? designersResponse.data.designers
          : []
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to load references and designers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshData = () => {
    setLoading(true);
    setError("");
    setSuccess("");
    loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateReferenceReview = async (reference, status, reason = "") => {
    setReviewingId(reference._id);
    setError("");
    setSuccess("");

    try {
      const response = await API.patch(`/references/${reference._id}/review`, {
        status,
        ...(status === "Rejected" ? { rejectionReason: reason.trim() } : {})
      });

      setReferences((currentReferences) =>
        currentReferences.map((item) =>
          item._id === reference._id
            ? {
                ...item,
                status: response.data.reference.status,
                rejectionReason: response.data.reference.rejectionReason,
                reviewedAt: response.data.reference.reviewedAt,
                task: {
                  ...item.task,
                  status:
                    status === "Approved"
                      ? "Reference Approved"
                      : "Reference Rejected"
                }
              }
            : item
        )
      );
      setSuccess(response.data.message || `Reference ${status.toLowerCase()}.`);
      setActiveFilter(status);
      setRejectingReference(null);
      setRejectionReason("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to review this reference."
      );
    } finally {
      setReviewingId("");
    }
  };

  const assignDesigner = async (reference) => {
    const taskId = reference.task?._id;
    const designerId =
      selectedDesigners[taskId] || reference.task?.assignedDesigner?._id;

    if (!taskId || !designerId) {
      setError("Select a designer before assigning this task.");
      return;
    }

    setAssigningTaskId(taskId);
    setError("");
    setSuccess("");

    try {
      const response = await API.patch(`/references/assign/${taskId}`, {
        designerId
      });
      const designer =
        designers.find((item) => item._id === designerId) ||
        response.data.task?.assignedDesigner;

      setReferences((currentReferences) =>
        currentReferences.map((item) =>
          item.task?._id === taskId
            ? {
                ...item,
                task: {
                  ...item.task,
                  assignedDesigner: designer
                }
              }
            : item
        )
      );
      setSuccess(response.data.message || "Designer assigned successfully.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to assign this designer."
      );
    } finally {
      setAssigningTaskId("");
    }
  };

  const visibleReferences = references.filter(
    (reference) => reference.status === activeFilter
  );

  return (
    <div className="admin-references-page">
      <aside className="admin-references-sidebar">
        <h2 className="admin-references-brand">CreativeFlow</h2>
        <div className="admin-references-user">
          <div className="admin-references-avatar">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{user?.name}</strong>
            <span>Administrator</span>
          </div>
        </div>
        <nav aria-label="Admin navigation">
          <button type="button" onClick={() => navigate("/admin")}>
            Dashboard
          </button>
          <button type="button" className="active" onClick={() => navigate("/admin/references")}>
            Reference Management
          </button>
        </nav>
        <button className="admin-references-logout" type="button" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="admin-references-main">
        <header className="admin-references-header">
          <div>
            <p className="admin-references-eyebrow">ADMIN WORKSPACE</p>
            <h1>Reference Management</h1>
            <p>Review SME submissions and assign approved work to a designer.</p>
          </div>
          <button type="button" className="admin-refresh-button" onClick={refreshData} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </header>

        <section className="admin-reference-panel">
          <div className="admin-reference-toolbar">
            <div>
              <h2>Submitted references</h2>
              <p>{references.length} submission{references.length === 1 ? "" : "s"} in total</p>
            </div>
            <div className="admin-reference-filters" aria-label="Filter references by status">
              {filters.map((filter) => (
                <button
                  type="button"
                  key={filter}
                  className={activeFilter === filter ? "selected" : ""}
                  aria-pressed={activeFilter === filter}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                  <span>
                    {references.filter((reference) => reference.status === filter).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && !rejectingReference && <div className="admin-reference-alert error" role="alert">{error}</div>}
          {success && <div className="admin-reference-alert success" role="status">{success}</div>}

          {loading ? (
            <div className="admin-reference-state" role="status">Loading references…</div>
          ) : visibleReferences.length === 0 ? (
            <div className="admin-reference-state">
              <h3>No {activeFilter.toLowerCase()} references</h3>
              <p>Submissions with this status will appear here.</p>
            </div>
          ) : (
            <div className="admin-reference-list">
              {visibleReferences.map((reference) => {
                const task = reference.task || {};
                const taskId = task._id;
                const assignedDesigner = task.assignedDesigner;
                const isReviewing = reviewingId === reference._id;
                const isAssigning = assigningTaskId === taskId;

                return (
                  <article className="admin-reference-card" key={reference._id}>
                    <div className="admin-reference-card-heading">
                      <div>
                        <div className="admin-reference-title-row">
                          <h3>{task.title || "Task unavailable"}</h3>
                          <span className={`admin-reference-status ${reference.status.toLowerCase()}`}>
                            {reference.status}
                          </span>
                        </div>
                        <p>{task.description || "No task description available."}</p>
                      </div>
                    </div>

                    <div className="admin-reference-meta">
                      <div>
                        <span>Submitted by</span>
                        <strong>{reference.submittedBy?.name || "Unknown SME"}</strong>
                        {reference.submittedBy?.email && <small>{reference.submittedBy.email}</small>}
                      </div>
                      <div>
                        <span>Submitted</span>
                        <strong>{formatDate(reference.createdAt)}</strong>
                      </div>
                      <div>
                        <span>Task status</span>
                        <strong>{task.status || "—"}</strong>
                      </div>
                      <div>
                        <span>Assigned designer</span>
                        <strong>{assignedDesigner?.name || "Not assigned"}</strong>
                        {assignedDesigner?.email && <small>{assignedDesigner.email}</small>}
                      </div>
                    </div>

                    <div className="admin-reference-materials">
                      <h4>Reference files</h4>
                      {reference.materials?.length ? (
                        <div className="admin-reference-material-grid">
                          {reference.materials.map((material, index) => (
                            <div className="admin-reference-material" key={`${material.url}-${index}`}>
                              <MaterialPreview material={material} />
                              <span>{material.type || "File"}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="admin-reference-no-files">No files attached.</p>
                      )}
                    </div>

                    {reference.rejectionReason && (
                      <p className="admin-reference-reason">
                        <strong>Rejection reason:</strong> {reference.rejectionReason}
                      </p>
                    )}

                    <div className="admin-reference-actions">
                      {reference.status === "Pending" ? (
                        <>
                          <button
                            type="button"
                            className="admin-approve-button"
                            disabled={isReviewing}
                            onClick={() => updateReferenceReview(reference, "Approved")}
                          >
                            {isReviewing ? "Saving…" : "Approve Reference"}
                          </button>
                          <button
                            type="button"
                            className="admin-reject-button"
                            disabled={isReviewing}
                            onClick={() => {
                              setRejectingReference(reference);
                              setRejectionReason("");
                              setError("");
                            }}
                          >
                            Reject Reference
                          </button>
                        </>
                      ) : null}

                      {reference.status === "Approved" && (
                        <div className="admin-designer-assignment">
                          <label htmlFor={`designer-${taskId}`}>Assign designer</label>
                          <select
                            id={`designer-${taskId}`}
                            value={
                              selectedDesigners[taskId] ||
                              assignedDesigner?._id ||
                              ""
                            }
                            onChange={(event) =>
                              setSelectedDesigners((current) => ({
                                ...current,
                                [taskId]: event.target.value
                              }))
                            }
                            disabled={!taskId || isAssigning}
                          >
                            <option value="">Select a designer</option>
                            {designers.map((designer) => (
                              <option key={designer._id} value={designer._id}>
                                {designer.name} ({designer.email})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="admin-assign-button"
                            disabled={!taskId || isAssigning || designers.length === 0}
                            onClick={() => assignDesigner(reference)}
                          >
                            {isAssigning ? "Assigning…" : assignedDesigner ? "Update Assignment" : "Assign Designer"}
                          </button>
                          {designers.length === 0 && <small>No designers are available.</small>}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {rejectingReference && (
        <div className="admin-reject-overlay">
          <section
            className="admin-reject-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reject-title"
          >
            <h2 id="admin-reject-title">Reject reference</h2>
            <p>Provide a reason so the SME knows what to improve.</p>
            {error && <div className="admin-reference-alert error" role="alert">{error}</div>}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!rejectionReason.trim()) {
                  setError("A rejection reason is required.");
                  return;
                }
                updateReferenceReview(rejectingReference, "Rejected", rejectionReason);
              }}
            >
              <label htmlFor="rejection-reason">Rejection reason</label>
              <textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                rows="4"
                required
                autoFocus
              />
              <div className="admin-reject-dialog-actions">
                <button
                  type="button"
                  className="admin-cancel-button"
                  disabled={Boolean(reviewingId)}
                  onClick={() => setRejectingReference(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-reject-button"
                  disabled={Boolean(reviewingId) || !rejectionReason.trim()}
                >
                  {reviewingId ? "Submitting…" : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
