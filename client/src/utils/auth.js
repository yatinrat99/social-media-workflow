const roles = new Set(["admin", "sme", "designer"]);

export const isValidRole = (role) => roles.has(role);

export const getRoleDashboard = (role) =>
  isValidRole(role) ? `/${role}` : "/login";

export const clearStoredAuth = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
};

export const getStoredToken = () => {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
};

const isValidSession = (token, user) => {
  if (
    typeof token !== "string" ||
    typeof user !== "object" ||
    user === null ||
    typeof user.id !== "string" ||
    !isValidRole(user.role)
  ) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) {
    return false;
  }

  try {
    const base64Payload = parts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(parts[1].length / 4) * 4, "=");
    const payload = JSON.parse(atob(base64Payload));

    return (
      String(payload.id) === user.id &&
      payload.role === user.role &&
      Number.isFinite(payload.exp) &&
      payload.exp * 1000 > Date.now()
    );
  } catch {
    return false;
  }
};

export const readStoredUser = () => {
  try {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      clearStoredAuth();
      return null;
    }

    const user = JSON.parse(storedUser);
    if (!isValidSession(token, user)) {
      clearStoredAuth();
      return null;
    }

    return user;
  } catch {
    clearStoredAuth();
    return null;
  }
};

export const isValidLoginResponse = (token, user) =>
  isValidSession(token, user);
