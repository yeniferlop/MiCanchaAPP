
const multer = require("multer");
const crypto = require("crypto");
const supabase = require("../config/supabase");

const BUCKET = "comprobantes";

const uploadMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
  },
});

function identificarArchivo(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return null;
  }

  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { extension: ".pdf", mime: "application/pdf" };
  }

  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: ".jpg", mime: "image/jpeg" };
  }

  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ])
    )
  ) {
    return { extension: ".png", mime: "image/png" };
  }

  return null;
}

function uploadComprobante(req, res, next) {
  uploadMulter.single("comprobante")(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            mensaje: "El comprobante no puede superar los 5 MB.",
          });
        }

        return res.status(400).json({
          mensaje: "No fue posible recibir el archivo.",
        });
      }

      return res.status(400).json({
        mensaje: "Error al cargar el comprobante.",
      });
    }

    if (!req.file) {
      return next();
    }

    try {
      const tipo = identificarArchivo(req.file.buffer);

      if (!tipo) {
        return res.status(400).json({
          mensaje: "El archivo debe ser un PDF, JPG o PNG válido.",
        });
      }

      if (req.file.mimetype !== tipo.mime) {
        return res.status(400).json({
          mensaje: "El formato declarado no coincide con el contenido.",
        });
      }

      const filename =
        crypto.randomBytes(24).toString("hex") + tipo.extension;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filename, req.file.buffer, {
          contentType: tipo.mime,
          cacheControl: "0",
          upsert: false,
        });

      if (uploadError) {
        console.error("Error subiendo comprobante a Supabase:", uploadError);

        return res.status(500).json({
          mensaje: "No fue posible guardar el comprobante.",
        });
      }

      // Conservamos el formato que espera reservaController.
      req.file.filename = filename;
      req.file.path = filename;
      req.file.storagePath = filename;
      req.file.mimetype = tipo.mime;

      delete req.file.buffer;

      return next();
    } catch (uploadError) {
      console.error("Error procesando comprobante:", uploadError);

      return res.status(500).json({
        mensaje: "Error al procesar el comprobante.",
      });
    }
  });
}

module.exports = uploadComprobante;
