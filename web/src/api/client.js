import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

if (!apiBaseUrl && import.meta.env.DEV) {
  console.warn(
    '[Smart-Payroll] VITE_API_BASE_URL is empty in web/.env. Set it before making API requests.'
  );
}

export const apiClient = axios.create({
  baseURL: apiBaseUrl || undefined,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function checkApiHealth() {
  const response = await apiClient.get('/api/v1/health');
  return response.data;
}
