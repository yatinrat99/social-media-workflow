import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../api/axios";
import "./DesignerTask.css";

const creativeSubmissionStatuses = ["Reference Approved", "SME Rejected", "Admin Rejected"];

const formatDate = (date) => {
  if (!date) return "—";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "—"
    : parsedDate.toLocaleDateString();
};

function ReferencePreview({ material }) {
  if (!material?.url) return null;

  if (material.type === "image") {
    return (
      <a href={material.url} target="_blank" rel="noreferrer">
        <img src={material.url} alt="Approved task reference" />
      </a>
    );
  }

  if (material.type === "video") {
    return <video src={material.url} controls preload="metadata" />;
  }

  if (material.type === "pdf") {
    return (
      <div className="designer-reference-pdf">
        <iframe src={material.url} title="Approved PDF reference" />
        <a href={material.url} target="_blank" rel="noreferrer">Open PDF</a>
      </div>
    );
  }

  return (
    <a className="designer-reference-link" href={material.url} target="_blank" rel="noreferrer">
      Open reference link
    </a>
  );
}

export default function DesignerTask() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadTask = async () => {
      setLoading(true);
      setError("");

      try {
        const [tasksResponse, referencesResponse] = await Promise.all([
          API.get("/tasks"),
          API.get("/references", { params: { taskId } })
        ]);
        const assignedTask = (tasksResponse.data.tasks || []).find(
          (item) => item._id === taskId
        );

        if (!assignedTask) {
          throw new Error("Task not found or not assigned to you.");
        }

        if (active) {
          setTask(assignedTask);
          setReferences(
            Array.isArray(referencesResponse.data.references)
              ? referencesResponse.data.references.filter(
                  (reference) => reference.status === "Approved"
                )
              : []
          );
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load task references."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTask();
    return () => {
      active = false;
    };
  }, [taskId]);

  if (loading) {
    return <p className="designer-task-message" role="status">Loading task and references...</p>;
  }

  return (
    <main className="designer-task-page">
      <div className="designer-task-container">
        <button
          type="button"
          className="designer-task-back"
          onClick={() => navigate("/designer")}
        >
          ← Back to Dashboard
        </button>

        {error ? (
          <div className="designer-task-state error" role="alert">{error}</div>
        ) : (
          <>
            <header className="designer-task-header" id="requirements">
              <div>
                <p className="designer-task-eyebrow">DESIGNER TASK BRIEF</p>
                <h1>{task?.title}</h1>
                <p>{task?.description}</p>
              </div>
              <span className="designer-task-status">{task?.status}</span>
            </header>

            <section className="designer-task-details" aria-label="Task details">
              <div><span>Platform</span><strong>{task?.platform || "—"}</strong></div>
              <div><span>Deadline</span><strong>{formatDate(task?.deadline)}</strong></div>
              <div><span>SME</span><strong>{task?.assignedSME?.name || "—"}</strong></div>
            </section>

            <section className="designer-task-references" id="references">
              <div className="designer-task-section-heading">
                <div>
                  <h2>Approved references</h2>
                  <p>Use these approved materials to guide the creative.</p>
                </div>
                {task &&
                  references.length > 0 &&
                  creativeSubmissionStatuses.includes(task.status) && (
                  <button
                    type="button"
                    onClick={() => navigate(`/designer/upload/${task._id}`)}
                  >
                    Create Creative
                  </button>
                )}
              </div>

              {references.length === 0 ? (
                <div className="designer-task-state">
                  <h3>No approved reference files found</h3>
                  <p>Contact the Admin if this task should already have approved references.</p>
                </div>
              ) : (
                <div className="designer-reference-list">
                  {references.map((reference) => (
                    <article className="designer-reference-card" key={reference._id}>
                      <p className="designer-reference-date">
                        Approved submission · {formatDate(reference.reviewedAt || reference.createdAt)}
                      </p>
                      <div className="designer-reference-grid">
                        {(reference.materials || []).map((material, index) => (
                          <div className="designer-reference-material" key={`${material.url}-${index}`}>
                            <ReferencePreview material={material} />
                            <span>{material.type || "Reference"}</span>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
