
import axios from "axios";

// Dirección del backend según el entorno.
const servidor =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000";

// Evitar barras finales y duplicar /api.
const url = servidor.replace(/\/+$/, "");

const baseURL = url.endsWith("/api")
  ? url
  : `${url}/api`;

// Configuración central de Axios.
const API = axios.create({
  baseURL,
});

// Agregar el token cuando exista una sesión.
API.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

// Detectar sesiones vencidas o tokens inválidos.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined") {
      const status = error.response?.status;
      const codigo = error.response?.data?.codigo;

      if (
        status === 401 &&
        (codigo === "TOKEN_EXPIRADO" ||
          codigo === "TOKEN_INVALIDO")
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("user_email");

        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login?sesion=expirada";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default API;
