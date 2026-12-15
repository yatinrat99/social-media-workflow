
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../api/axios";
import "./ReferenceUpload.css";

export default function ReferenceUpload() {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadTask = async () => {
      try {
        const response = await API.get("/tasks");
        const taskList = response.data.tasks || [];
        const currentTask = taskList.find(
          (item) => item._id === taskId
        );

        if (!currentTask) {
          setError("Task not found or not assigned to you.");
        } else {
          setTask(currentTask);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load task.");
      } finally {
        setLoading(false);
      }
    };

    loadTask();
  }, [taskId]);

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    if (selectedFiles.length > 5) {
      setError("You can upload a maximum of 5 files.");
      setFiles([]);
      e.target.value = "";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "application/pdf"
    ];

    const invalidFile = selectedFiles.find(
      (file) => !allowedTypes.includes(file.type)
    );

    if (invalidFile) {
      setError("Only JPG, PNG, WEBP, MP4 and PDF files are allowed.");
      setFiles([]);
      e.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > 10 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each file must be smaller than 10 MB.");
      setFiles([]);
      e.target.value = "";
      return;
    }

    setError("");
    setFiles(selectedFiles);
  };

  const submitReference = async (e) => {
    e.preventDefault();

    if (files.length === 0) {
      setError("Please select at least one reference file.");
      return;
    }

    const formData = new FormData();

    files.forEach((file) => {
      formData.append("files", file);
    });

    try {
      setSubmitting(true);
      setError("");

      await API.post(`/references/${taskId}`, formData);

      setSuccess("Reference submitted successfully.");

      setTimeout(() => {
        navigate("/sme");
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message || "Reference submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="reference-message">Loading task...</p>;

  return (
    <div className="reference-page">
      <div className="reference-card">
        <button
          className="back-btn"
          type="button"
          onClick={() => navigate("/sme")}
        >
          ← Back to Dashboard
        </button>

        <h1>Submit References</h1>

        {task && (
          <div className="reference-task">
            <h3>{task.title}</h3>
            <p>{task.description}</p>
            <span>{task.platform}</span>
          </div>
        )}

        <form onSubmit={submitReference}>
          <label htmlFor="referenceFiles">Upload Reference Files</label>

          <input
            id="referenceFiles"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.mp4,.pdf"
            onChange={handleFileChange}
          />

          <p className="file-hint">
            Maximum 5 files. JPG, PNG, WEBP, MP4 or PDF. Maximum 10 MB per file.
          </p>

          {files.length > 0 && (
            <ul className="selected-files">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  {file.name}
                </li>
              ))}
            </ul>
          )}

          {error && <p className="reference-error">{error}</p>}
          {success && <p className="reference-success">{success}</p>}

          <button type="submit" disabled={submitting || !task}>
            {submitting ? "Submitting..." : "Submit References"}
          </button>
        </form>
      </div>
    </div>
  );
}
