
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const uploadsRoot =
  process.env.UPLOADS_DIR ||
  path.join(__dirname, "../uploads");

const carpeta = path.join(uploadsRoot, "comprobantes");


if (!fs.existsSync(carpeta)) {
  fs.mkdirSync(carpeta, { recursive: true });
}

// Se reciben los archivos temporalmente en memoria
// para comprobar su contenido antes de guardarlos.
const storage = multer.memoryStorage();

const uploadMulter = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
  },
});

// Comprobar la firma real del archivo.
function identificarArchivo(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return null;
  }

  // PDF: %PDF-
  if (
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  ) {
    return ".pdf";
  }

  // JPEG
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  // PNG
  if (
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a
      ])
    )
  ) {
    return ".png";
  }

  return null;
}

function uploadComprobante(req, res, next) {
  uploadMulter.single("comprobante")(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            mensaje: "El comprobante no puede superar los 5 MB."
          });
        }

        return res.status(400).json({
          mensaje: "No fue posible recibir el archivo."
        });
      }

      return res.status(400).json({
        mensaje: "Error al cargar el comprobante."
      });
    }

    if (!req.file) {
      return next();
    }

    const extension = identificarArchivo(req.file.buffer);

    if (!extension) {
      return res.status(400).json({
        mensaje: "El archivo debe ser un PDF, JPG o PNG válido."
      });
    }

    const extensionesPermitidas = {
      "application/pdf": ".pdf",
      "image/jpeg": ".jpg",
      "image/jpg": ".jpg",
      "image/png": ".png",
    };

    const extensionDeclarada =
      extensionesPermitidas[req.file.mimetype];

    if (!extensionDeclarada || extensionDeclarada !== extension) {
      return res.status(400).json({
        mensaje: "El formato declarado no coincide con el contenido del archivo."
      });
    }

    const nombreUnico =
      crypto.randomBytes(24).toString("hex") + extension;

    const destino = path.join(carpeta, nombreUnico);

    fs.writeFile(destino, req.file.buffer, (errorEscritura) => {
      if (errorEscritura) {
        console.error("Error guardando comprobante:", errorEscritura);

        return res.status(500).json({
          mensaje: "No fue posible guardar el comprobante."
        });
      }

      // Conservamos filename para que el controlador
      // de reservas siga funcionando.
      req.file.filename = nombreUnico;
      req.file.path = destino;
      req.file.destination = carpeta;

      delete req.file.buffer;

      next();
    });
  });
}

module.exports = uploadComprobante;
