import axios from "axios";

export const TOKEN_KEY = "quiz_token";

const api = axios.create({ baseURL: "/api" });

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use(function attachToken(config) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  function passResponse(response) {
    return response;
  },
  function handleAuthError(error) {
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && sentToken && unauthorizedHandler) {
      unauthorizedHandler(error.response.data?.code);
    }
    return Promise.reject(error);
  }
);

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
