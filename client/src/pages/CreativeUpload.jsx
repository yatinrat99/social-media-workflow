import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../api/axios";
import "./CreativeUpload.css";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "application/pdf"
]);

const allowedExtensions = new Set(["jpg", "jpeg", "png", "webp", "mp4", "pdf"]);
const submissionStatuses = ["Reference Approved", "SME Rejected", "Admin Rejected"];
const maxFiles = 5;
const maxFileSize = 10 * 1024 * 1024;

const isAllowedFile = (file) => {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return file.type
    ? allowedMimeTypes.has(file.type)
    : allowedExtensions.has(extension);
};

export default function CreativeUpload() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [hasApprovedReference, setHasApprovedReference] = useState(false);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
          setHasApprovedReference(
            Array.isArray(referencesResponse.data.references) &&
              referencesResponse.data.references.some(
                (reference) => reference.status === "Approved"
              )
          );
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load task."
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

  const canSubmit =
    Boolean(task) &&
    hasApprovedReference &&
    submissionStatuses.includes(task.status);

  const handleFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length > maxFiles) {
      setError(`You can upload a maximum of ${maxFiles} files.`);
      setFiles([]);
      event.target.value = "";
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) => !isAllowedFile(file) || file.size === 0 || file.size > maxFileSize
    );

    if (invalidFile) {
      setError(
        !isAllowedFile(invalidFile)
          ? "Only JPG, JPEG, PNG, WEBP, MP4 and PDF files are allowed."
          : "Each file must be greater than 0 bytes and no larger than 10 MB."
      );
      setFiles([]);
      event.target.value = "";
      return;
    }

    setError("");
    setSuccess("");
    setFiles(selectedFiles);
  };

  const submitCreative = async (event) => {
    event.preventDefault();

    if (!canSubmit) {
      setError("This task needs an approved reference before creative submission.");
      return;
    }

    if (files.length === 0) {
      setError("Select at least one creative file to upload.");
      return;
    }

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    setUploading(true);
    setProgress(0);
    setError("");
    setSuccess("");

    try {
      const response = await API.post(`/creatives/${taskId}`, formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            );
          }
        }
      });

      setProgress(100);
      setSuccess(response.data.message || "Creative submitted successfully.");
      setTask((currentTask) => ({
        ...currentTask,
        status: "Creative Submitted"
      }));
      setFiles([]);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Creative upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <p className="creative-upload-message" role="status">Loading task...</p>;
  }

  return (
    <main className="creative-upload-page">
      <section className="creative-upload-card">
        <button
          type="button"
          className="creative-upload-back"
          onClick={() => navigate("/designer")}
        >
          ← Back to Dashboard
        </button>

        <p className="creative-upload-eyebrow">DESIGNER WORKSPACE</p>
        <h1>Create Creative</h1>

        {error && <div className="creative-upload-alert error" role="alert">{error}</div>}
        {success && <div className="creative-upload-alert success" role="status">{success}</div>}

        {task && (
          <div className="creative-upload-task">
            <h2>{task.title}</h2>
            <p>{task.description}</p>
            <div>
              <span>{task.platform}</span>
              <span>{task.status}</span>
            </div>
          </div>
        )}

        {!canSubmit && !error && !success && (
          <div className="creative-upload-alert notice" role="status">
            Creative submission is available only after a reference is approved.
          </div>
        )}

        <form onSubmit={submitCreative}>
          <label htmlFor="creativeFiles">Upload creative files</label>
          <input
            id="creativeFiles"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.mp4,.pdf"
            onChange={handleFileChange}
            disabled={!canSubmit || uploading || Boolean(success)}
          />
          <p className="creative-upload-hint">
            Up to 5 files. JPG, JPEG, PNG, WEBP, MP4 or PDF. Maximum 10 MB per file.
          </p>

          {files.length > 0 && (
            <ul className="creative-upload-file-list">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  <span>{file.name}</span>
                  <small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small>
                </li>
              ))}
            </ul>
          )}

          {uploading && (
            <div className="creative-upload-progress">
              <div
                className="creative-upload-progress-bar"
                role="progressbar"
                aria-label="Creative upload progress"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={progress}
                style={{ width: `${progress}%` }}
              />
              <span>{progress}% uploaded</span>
            </div>
          )}

          <button
            className="creative-upload-submit"
            type="submit"
            disabled={!canSubmit || uploading || Boolean(success)}
          >
            {uploading ? "Uploading..." : "Upload Creative"}
          </button>
        </form>
      </section>
    </main>
  );
}
