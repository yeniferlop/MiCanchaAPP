const db = require("../db");
const bcrypt = require("bcrypt");
const validarPassword = require("../middlewares/validarPassword");
const registrarAuditoria = require("../utils/registrarAuditoria");

const SALT_ROUNDS = 10;

// Actualizar perfil
exports.actualizarPerfil = (req, res) => {
    const idSolicitado = Number(req.params.id_usuario);
  const idAutenticado = Number(req.user?.id_usuario || req.user?.id);

  if (
    !Number.isSafeInteger(idAutenticado) ||
    idAutenticado <= 0 ||
    idSolicitado !== idAutenticado
  ) {
    return res.status(403).json({
      mensaje: "No tienes permiso para modificar esta cuenta.",
    });
  }

  const id_usuario = idAutenticado;
  const { nombre, correo, telefono } = req.body;

  if (!nombre || !correo || !telefono) {
    return res.status(400).json({
      mensaje: "Completa todos los campos"
    });
  }

  const verificarSql = `
    SELECT * FROM usuario
    WHERE (correo = ? OR telefono = ?) AND id_usuario != ?
    LIMIT 1
  `;

  db.query(verificarSql, [correo, telefono, id_usuario], (errorVerificar, resultVerificar) => {
    if (errorVerificar) {
      return res.status(500).json({
        mensaje: "Error al verificar datos",
        error: errorVerificar
      });
    }

    if (resultVerificar.length > 0) {
      return res.status(400).json({
        mensaje: "Ya existe otro usuario con ese correo o teléfono"
      });
    }

    const sql = `
      UPDATE usuario
      SET nombre = ?, correo = ?, telefono = ?
      WHERE id_usuario = ?
    `;

    db.query(sql, [nombre, correo, telefono, id_usuario], async (error, result) => {
      if (error) {
        return res.status(500).json({
          mensaje: "Error al actualizar perfil",
          error
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          mensaje: "Usuario no encontrado"
        });
      }


      await registrarAuditoria(req, {
        idUsuario: Number(id_usuario),
        evento: "ACTUALIZAR_PERFIL_PROPIO",
        resultado: "EXITOSO",
        detalle: `Usuario ${id_usuario} actualizó su perfil. Campos: nombre, correo y telefono`,
      });

      return res.json({
        mensaje: "Perfil actualizado correctamente"
      });

    });
  });
};

// Cambiar contraseña desde perfil
exports.cambiarPassword = (req, res) => {
    const idSolicitado = Number(req.params.id_usuario);
  const idAutenticado = Number(req.user?.id_usuario || req.user?.id);

  if (
    !Number.isSafeInteger(idAutenticado) ||
    idAutenticado <= 0 ||
    idSolicitado !== idAutenticado
  ) {
    return res.status(403).json({
      mensaje: "No tienes permiso para modificar esta cuenta.",
    });
  }

  const id_usuario = idAutenticado;
  const { actual, nueva } = req.body;

  if (!actual || !nueva) {
    return res.status(400).json({
      mensaje: "Debes enviar contraseña actual y nueva"
    });
  }

  const errorPassword = validarPassword(nueva);

  if (errorPassword) {
    return res.status(400).json({
      mensaje: errorPassword,
    });
  }

  const sqlBuscar = `
    SELECT * FROM usuario
    WHERE id_usuario = ?
    LIMIT 1
  `;

  db.query(sqlBuscar, [id_usuario], async (error, result) => {
    if (error) {
      return res.status(500).json({
        mensaje: "Error al buscar usuario",
        error
      });
    }

    if (result.length === 0) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado"
      });
    }

    const usuario = result[0];

    try {
      const passwordCorrecta = await bcrypt.compare(
        actual,
        usuario.password
      );

      if (!passwordCorrecta) {
        return res.status(401).json({
          mensaje: "La contraseña actual es incorrecta"
        });
      }

      const nuevaHash = await bcrypt.hash(nueva, SALT_ROUNDS);

      const sqlUpdate = `
        UPDATE usuario
        SET password = ?
        WHERE id_usuario = ?
      `;
      db.query(sqlUpdate, [nuevaHash, id_usuario], async (updateError) => {
        if (updateError) {
          return res.status(500).json({
            mensaje: "Error al actualizar contraseña",
            error: updateError
          });
        }


        await registrarAuditoria(req, {
          idUsuario: Number(id_usuario),
          evento: "CAMBIAR_PASSWORD",
          resultado: "EXITOSO",
          detalle: `Usuario ${id_usuario} cambió su contraseña`,
        });

        return res.json({
          mensaje: "Contraseña actualizada correctamente"
        });

      });
    } catch (err) {
      return res.status(500).json({
        mensaje: "Error al validar contraseña",
        error: err
      });
    }
  });
};