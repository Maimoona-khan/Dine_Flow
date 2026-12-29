export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000";

export const getAuthToken = (role = "admin") => {
  const tokenKey = `dineflow${role[0].toUpperCase()}${role.slice(1)}Token`;
  const token =
    localStorage.getItem(tokenKey) ||
    sessionStorage.getItem(tokenKey);

  if (token || role !== "admin") return token;

  return (
    localStorage.getItem("dineflowManagerToken") ||
    sessionStorage.getItem("dineflowManagerToken") ||
    localStorage.getItem("dineflowStaffToken") ||
    sessionStorage.getItem("dineflowStaffToken")
  );
};

export const authHeaders = (role = "admin") => ({
  Authorization: `Bearer ${getAuthToken(role)}`,
});

export const apiRequest = async (endpoint, options = {}) => {
  const url = /^https?:\/\//i.test(endpoint)
    ? endpoint
    : `${API_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data =
    response.status === 204 ? null : await response.json();

  if (!response.ok) {
    const error = new Error(data?.message || "Request failed");
    error.status = response.status;
    throw error;
  }

  return data;
};
