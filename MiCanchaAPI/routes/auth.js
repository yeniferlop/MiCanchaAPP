

const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/verificar-correo", authController.verificarCorreo);
router.post("/reenviar-verificacion", authController.reenviarVerificacion);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password-token", authController.resetPasswordWithToken);
router.post("/reset-password", authController.resetPassword);

// Renovar sesión con un token vigente
router.post(
  "/renovar-sesion",
  authMiddleware,
  authController.renovarSesion
);

module.exports = router;
