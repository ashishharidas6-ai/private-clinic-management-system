import axios from "axios";

// withCredentials: true is essential — it's what makes the browser
// send the session cookie with every request, so the backend knows who you are
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
});

// CSRF token is stored in the session on the server. Fetch it once and send it
// in the X-CSRF-Token header on every request that changes data.
const MUTATING_METHODS = ["post", "put", "patch", "delete"];
let csrfToken = null;

async function getCsrfToken() {
  if (!csrfToken) {
    const res = await api.get("/csrf-token");
    csrfToken = res.data.csrfToken;
  }
  return csrfToken;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  const url = config.url || "";
  // Auth and public routes do not use CSRF on the server.
  const skipCsrf = url.startsWith("/auth/") || url.startsWith("/public/");
  if (MUTATING_METHODS.includes(method) && !skipCsrf) {
    config.headers["X-CSRF-Token"] = await getCsrfToken();
  }
  return config;
});

// Response interceptor to handle 401 Unauthorized errors gracefully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 403) {
      // The session may have changed (new login). Drop the cached token so
      // the next request fetches a fresh one.
      if (error.response.data?.message?.includes("CSRF")) {
        csrfToken = null;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
