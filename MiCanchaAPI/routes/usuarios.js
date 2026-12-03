
const express = require("express");
const router = express.Router();

const usuariosController = require("../controllers/usuariosController");
const authMiddleware = require("../middlewares/authMiddleware");

// Verificar que el usuario modifica únicamente su cuenta.
function verificarTitularidad(req, res, next) {
  const idSolicitado = Number(req.params.id_usuario);
  const idAutenticado = Number(req.user.id_usuario || req.user.id);

  if (!Number.isSafeInteger(idSolicitado) || idSolicitado <= 0) {
    return res.status(400).json({
      mensaje: "Identificador de usuario inválido.",
    });
  }

  if (idSolicitado !== idAutenticado) {
    return res.status(403).json({
      mensaje: "No tienes permiso para modificar esta cuenta.",
    });
  }

  next();
}

router.put(
  "/:id_usuario",
  authMiddleware,
  verificarTitularidad,
  usuariosController.actualizarPerfil
);

router.put(
  "/:id_usuario/password",
  authMiddleware,
  verificarTitularidad,
  usuariosController.cambiarPassword
);

module.exports = router;
