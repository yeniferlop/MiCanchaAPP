const express = require("express");
const router = express.Router();

const reservaController = require("../controllers/reservaController");
const uploadComprobante = require("../middlewares/uploadComprobante");
const authMiddleware = require("../middlewares/authMiddleware");


router.post(
  "/",
  authMiddleware,
  reservaController.crearReserva
);


// IMPORTANTE: antes de "/:id_usuario"
router.get(
  "/activas/todas",
  authMiddleware,
  reservaController.obtenerReservasActivas
);



// Consultar comprobante propio mediante autenticación.
router.get(
  "/:id_reserva/comprobante",
  authMiddleware,
  reservaController.verMiComprobante
);


// SOLICITAR DEVOLUCIÓN
router.post(
  "/:id_reserva/devolucion",
  authMiddleware,
  reservaController.solicitarDevolucion
);


router.get(
  "/:id_usuario",
  authMiddleware,
  reservaController.obtenerMisReservas
);



router.put(
  "/:id_reserva/pago",
  authMiddleware,
  uploadComprobante,
  reservaController.actualizarMetodoPago
);

router.put(
  "/:id_reserva/cancelar",
  authMiddleware,
  reservaController.cancelarReserva
);


module.exports = router;