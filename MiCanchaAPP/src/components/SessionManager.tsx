"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const TIEMPO_AVISO = 15 * 60;

function obtenerExpiracion(token: string): number | null {
  try {
    const partes = token.split(".");
    if (partes.length !== 3) return null;

    const payloadBase64 = partes[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const payload = JSON.parse(atob(payloadBase64));

    return typeof payload.exp === "number"
      ? payload.exp
      : null;
  } catch {
    return null;
  }
}

export default function SessionManager() {
  const router = useRouter();
  const pathname = usePathname();

  const [visible, setVisible] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [renovando, setRenovando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let tokenAnterior = "";

    const revisarSesion = () => {
      const token = localStorage.getItem("token");

      if (!token) {
        tokenAnterior = "";
        setVisible(false);
        return;
      }

      const expiracion = obtenerExpiracion(token);

      if (!expiracion) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("user_email");
        setVisible(false);
        router.replace("/login");
        return;
      }

      const ahora = Math.floor(Date.now() / 1000);
      const restante = expiracion - ahora;

      if (restante <= 0) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("user_email");

        setVisible(false);

        if (!pathname.startsWith("/login")) {
          router.replace("/login?sesion=expirada");
        }

        return;
      }

      if (token !== tokenAnterior) {
        tokenAnterior = token;
        setError("");
        setVisible(false);
      }

      setSegundos(restante);

      if (restante <= TIEMPO_AVISO) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    revisarSesion();

    const intervalo = window.setInterval(
      revisarSesion,
      1000
    );

    window.addEventListener("storage", revisarSesion);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener("storage", revisarSesion);
    };
  }, [pathname, router]);

  const extenderSesion = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setRenovando(true);
    setError("");

    try {
      const API_URL = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
      )
        .replace(/\/api\/?$/, "")
        .replace(/\/+$/, "");

      const respuesta = await fetch(
        `${API_URL}/api/auth/renovar-sesion`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        if (
          respuesta.status === 401 ||
          respuesta.status === 403
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("usuario");
          localStorage.removeItem("user_email");

          router.replace("/login?sesion=expirada");
          return;
        }

        throw new Error(
          datos.mensaje || "No fue posible extender la sesión."
        );
      }

      if (!datos.token || !obtenerExpiracion(datos.token)) {
        throw new Error("El servidor no entregó un token válido.");
      }

      localStorage.setItem("token", datos.token);

      setVisible(false);
      setError("");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al extender la sesión."
      );
    } finally {
      setRenovando(false);
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    localStorage.removeItem("user_email");

    router.replace("/login");
  };

  const minutos = Math.floor(segundos / 60);
  const segundosRestantes = segundos % 60;

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-title"
        aria-describedby="session-description"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-2xl"
            aria-hidden="true"
          >
            !
          </div>

          <h2
            id="session-title"
            className="text-xl font-bold text-gray-900"
          >
            Tu sesión está por expirar
          </h2>
        </div>

        <p
          id="session-description"
          className="mb-4 text-gray-700"
        >
          Por seguridad, tu sesión finalizará pronto.
          Si deseas continuar trabajando, puedes extenderla.
        </p>

        <div
          className="mb-5 rounded-xl bg-amber-50 p-4 text-center"
          aria-live="off"
        >
          <p className="text-sm text-gray-700">
            Tiempo restante
          </p>

          <p className="text-3xl font-bold tabular-nums text-amber-800">
            {String(minutos).padStart(2, "0")}:
            {String(segundosRestantes).padStart(2, "0")}
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={extenderSesion}
            disabled={renovando}
            className="min-h-12 rounded-lg bg-green-700 px-4 py-3 font-bold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {renovando
              ? "Extendiendo sesión..."
              : "Extender mi sesión"}
          </button>

          <button
            type="button"
            onClick={cerrarSesion}
            disabled={renovando}
            className="min-h-12 rounded-lg border border-gray-300 px-4 py-3 font-semibold text-gray-800 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          >
            Cerrar sesión
          </button>
        </div>
      </section>
    </div>
  );
}