
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import RoleDashboard from "./pages/RoleDashboard";

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" /> : <Login />}
      />

      <Route element={<ProtectedRoute allowedRoles={["admin", "sme", "designer"]} />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<RoleDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["sme"]} />}>
        <Route path="/sme" element={<RoleDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["designer"]} />}>
        <Route path="/designer" element={<RoleDashboard />} />
      </Route>

      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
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
