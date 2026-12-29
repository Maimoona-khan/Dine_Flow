import { API_URL, apiRequest, authHeaders } from "./api";

export const fetchDashboardStats = async () => {
  const result = await apiRequest(`${API_URL}/api/admin/dashboard`, {
    headers: authHeaders(),
  });

  return result.data;
};