

const express = require("express");
const router = express.Router();
const { rateLimit } = require("express-rate-limit");

const authController = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");

// Limitar intentos de inicio de sesión.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    mensaje:
      "Demasiados intentos de inicio de sesión. Intenta nuevamente en 15 minutos.",
  },
});

// Limitar solicitudes de recuperación y verificación.
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    mensaje:
      "Demasiadas solicitudes. Intenta nuevamente en 15 minutos.",
  },
});

router.post("/register", recoveryLimiter, authController.register);

router.post("/login", loginLimiter, authController.login);

router.post(
  "/verificar-correo",
  recoveryLimiter,
  authController.verificarCorreo
);

router.post(
  "/reenviar-verificacion",
  recoveryLimiter,
  authController.reenviarVerificacion
);

router.post(
  "/forgot-password",
  recoveryLimiter,
  authController.forgotPassword
);

router.post(
  "/reset-password-token",
  recoveryLimiter,
  authController.resetPasswordWithToken
);

// La ruta antigua también exige un token válido.
router.post(
  "/reset-password",
  recoveryLimiter,
  authController.resetPasswordWithToken
);

// Renovación de sesión.
router.post(
  "/renovar-sesion",
  authMiddleware,
  authController.renovarSesion
);

module.exports = router;
