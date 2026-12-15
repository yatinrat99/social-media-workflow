
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ padding: "40px" }}>
      <h1>Welcome to Workflow</h1>
      <h2>{user?.name}</h2>
      <p>Your Role: {user?.role}</p>
      <button onClick={() => navigate(`/${user.role}`)}>
        Open Dashboard
      </button>
    </div>
  );
}
