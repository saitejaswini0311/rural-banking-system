const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const getStoredSession = () => {
  const raw = localStorage.getItem("rural-banking-session");
  return raw ? JSON.parse(raw) : null;
};

export const saveSession = (session) => {
  localStorage.setItem("rural-banking-session", JSON.stringify(session));
};

export const clearSession = () => {
  localStorage.removeItem("rural-banking-session");
};

export const apiRequest = async (path, options = {}) => {
  const session = getStoredSession();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type");
  const data = contentType?.includes("application/json") ? await response.json() : {};

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

export default API_BASE;
