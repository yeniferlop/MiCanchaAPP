
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const app = express();

// Configuración para el alojamiento detrás de un proxy.
app.set("trust proxy", 1);

// Cabeceras de seguridad HTTP.
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// Direcciones autorizadas para acceder al backend.
const allowedOrigins = [
  "http://localhost:9002",
  "http://127.0.0.1:9002",
  process.env.FRONTEND_URL,
]
  .filter(Boolean)
  .map((origin) => origin.replace(/\/+$/, ""));

// Despliegues Preview de Vercel.
const vercelPreviewRegex =
  /^https:\/\/mi-cancha(?:-app)?(?:-[a-z0-9-]+)?-yeniferlop4-3883\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        vercelPreviewRegex.test(origin)
      ) {
        return callback(null, true);
      }

      return callback(new Error("Origen no autorizado por CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Límites para solicitudes de datos.
app.use(express.json({ limit: "1mb" }));
app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
    parameterLimit: 100,
  })
);

// Rutas de la aplicación.
const authRoutes = require("./routes/auth");
const reservasRoutes = require("./routes/reservas");
const usuariosRoutes = require("./routes/usuarios");
const adminRoutes = require("./routes/admin");
const educativoRoutes = require("./routes/educativo");

app.use("/api/auth", authRoutes);
app.use("/api/reservas", reservasRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/educativo", educativoRoutes);

// Comprobación del estado del servidor.
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Manejador general de errores.
app.use((err, req, res, next) => {
  console.error("Error en la solicitud:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  if (err.message === "Origen no autorizado por CORS") {
    return res.status(403).json({
      message: "Origen no autorizado.",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "La solicitud supera el tamaño permitido.",
    });
  }

  return res.status(500).json({
    message: "Ocurrió un error interno en el servidor.",
  });
});

// Puerto local o asignado por el alojamiento.
const PORT = process.env.PORT || 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
