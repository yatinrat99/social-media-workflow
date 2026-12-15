
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import RoleDashboard from "./pages/RoleDashboard";
import ReferenceUpload from "./pages/ReferenceUpload";
import AdminReferences from "./pages/AdminReferences";
import { getRoleDashboard } from "./utils/auth";
import DesignerTask from "./pages/DesignerTask";
import CreativeUpload from "./pages/CreativeUpload";

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={getRoleDashboard(user.role)} replace /> : <Login />}
      />

      <Route element={<ProtectedRoute allowedRoles={["admin", "sme", "designer"]} />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<RoleDashboard />} />
        <Route path="/admin/tasks" element={<RoleDashboard />} />
        <Route path="/admin/references" element={<AdminReferences />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["sme"]} />}>
        <Route path="/sme" element={<RoleDashboard />} />
        <Route path="/sme/tasks" element={<RoleDashboard />} />
        <Route path="/sme/references/:taskId" element={<ReferenceUpload />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["designer"]} />}>
        <Route path="/designer" element={<RoleDashboard />} />
        <Route path="/designer/tasks" element={<RoleDashboard />} />
        <Route path="/designer/tasks/:taskId" element={<DesignerTask />} />
        <Route path="/designer/upload/:taskId" element={<CreativeUpload />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to={user ? getRoleDashboard(user.role) : "/login"} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
