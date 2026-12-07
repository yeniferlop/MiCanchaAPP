
const db = require("../db");

async function registrarAuditoria(
  req,
  {
    idUsuario = null,
    evento,
    resultado,
    detalle = null,
  }
) {
  try {
    const usuarioId =
      idUsuario ||
      req?.user?.id_usuario ||
      req?.user?.id ||
      null;

    const direccionIP = req?.ip || null;

    const agenteUsuario = String(
      req?.get?.("user-agent") ||
      req?.headers?.["user-agent"] ||
      ""
    ).slice(0, 500) || null;

    await new Promise((resolve, reject) => {
      db.query(
        `INSERT INTO registro_auditoria (
          id_usuario,
          evento,
          resultado,
          detalle,
          direccion_ip,
          agente_usuario
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          usuarioId,
          evento,
          resultado,
          detalle ? String(detalle).slice(0, 255) : null,
          direccionIP,
          agenteUsuario,
        ],
        (error) => {
          if (error) return reject(error);
          resolve();
        }
      );
    });

  } catch (error) {
    console.error(
      "No fue posible registrar la auditoría:",
      error.message
    );
  }
}

module.exports = registrarAuditoria;
