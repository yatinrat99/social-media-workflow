
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoleDashboard, isValidRole } from "../utils/auth";

const ProtectedRoute = ({ allowedRoles }) => {
  const { user } = useAuth();

  if (!user || !isValidRole(user.role)) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleDashboard(user.role)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
