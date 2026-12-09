import axios from "axios";

export const TOKEN_KEY = "quiz_token";
export const USER_KEY = "quiz_user";

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use(function attachToken(config) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error) {
  const data = error.response?.data;
  if (data?.errors) {
    return Object.values(data.errors).join(". ");
  }
  if (data?.message) {
    return data.message;
  }
  if (!error.response) {
    return "Cannot reach the server. Please make sure the backend is running.";
  }
  return "Something went wrong. Please try again.";
}

export default api;
