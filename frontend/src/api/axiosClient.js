// Trigger deployment update
import axios from "axios";
import toast from "react-hot-toast";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:2222/api/v1",
  timeout: 60000,
  withCredentials: true,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise = null;

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = axiosClient
      .post("/auth/refresh", null, { skipAuthRefresh: true })
      .then((res) => {
        const token = res?.data?.accessToken;
        if (token) {
          localStorage.setItem("token", token);
        }
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const status = error.response?.status;
    const originalRequest = error.config || {};

    if (
      status === 401 &&
      !originalRequest._retry &&
      !originalRequest.skipAuthRefresh &&
      localStorage.getItem("token")
    ) {
      originalRequest._retry = true;

      try {
        const newToken = await refreshAccessToken();
        if (newToken) {
          originalRequest.headers = {
            ...(originalRequest.headers || {}),
            Authorization: `Bearer ${newToken}`,
          };
          return axiosClient(originalRequest);
        }
      } catch (_) {
        // Fall through to the normal session-expired handling below.
      }
    }

    const payload = error.response?.data || {
      success: false,
      message: error.message || "Something went wrong",
    };
    const message = payload.message || "Something went wrong";

    if (status === 401) {
      window.dispatchEvent(new CustomEvent("SESSION_EXPIRED"));
      toast.error("Session expired. Please log in again.", { id: "session_expired" });
    } else if (status === 403) {
      toast.error(message || "Access Denied: Insufficient permissions");
    } else if (status === 429 && error.config?.url?.includes("/ai/")) {
      toast.error("AI requests thodi fast ho rahi hain, 1 minute baad try karein.", { id: "ai_429" });
    } else if (status === 400 || status === 409 || status >= 500 || status === 429) {
      if (
        !error.config?.url?.includes("/users/profile") &&
        !(status === 429 && error.config?.url?.includes("/ai/"))
      ) {
        toast.error(message);
      }
    }

    return Promise.reject({
      ...payload,
      response: {
        status,
        data: payload,
      },
    });
  }
);

export default axiosClient;
