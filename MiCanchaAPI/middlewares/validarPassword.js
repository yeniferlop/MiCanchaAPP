
function validarPassword(password) {
  if (typeof password !== "string") {
    return "La contraseña no es válida.";
  }

  if (password.length < 12) {
    return "La contraseña debe tener al menos 12 caracteres.";
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return "La contraseña supera la longitud permitida.";
  }

  if (!/[A-Z]/.test(password)) {
    return "La contraseña debe incluir una letra mayúscula.";
  }

  if (!/[a-z]/.test(password)) {
    return "La contraseña debe incluir una letra minúscula.";
  }

  if (!/[0-9]/.test(password)) {
    return "La contraseña debe incluir un número.";
  }

  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "La contraseña debe incluir un carácter especial.";
  }

  return null;
}

module.exports = validarPassword;
