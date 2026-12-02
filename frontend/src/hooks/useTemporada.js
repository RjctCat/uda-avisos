import { useEffect, useState } from "react";
import {
  ETIQUETAS_TEMPORADA,
  obtenerCambiosAstronomicos,
  obtenerCelebracion,
  obtenerTemporada,
} from "../lib/temporada.js";

function mostrarFecha(fecha) {
  return new Intl.DateTimeFormat("es-BO", {
    day: "numeric",
    month: "short",
    timeZone: "America/La_Paz",
  }).format(fecha);
}

export default function useTemporada() {
  const [estado, setEstado] = useState(() => ({
    temporada: obtenerTemporada(),
    celebracion: obtenerCelebracion(),
    siguiente: null,
    error: "",
  }));

  useEffect(() => {
    const ahora = new Date();
    const controlador = new AbortController();
    const anios = [ahora.getFullYear() - 1, ahora.getFullYear(), ahora.getFullYear() + 1];

    obtenerCambiosAstronomicos(anios, controlador.signal)
      .then((eventos) => {
        const ordenados = eventos.sort((a, b) => a.fecha - b.fecha);
        const actual = ordenados.filter((evento) => evento.fecha <= ahora).slice(-1)[0];
        const siguiente = ordenados.find((evento) => evento.fecha > ahora);
        if (!actual || !siguiente) throw new Error("No se encontraron fechas astronómicas próximas.");
        setEstado({
          temporada: actual.temporada,
          celebracion: obtenerCelebracion(),
          siguiente: {
            etiqueta: ETIQUETAS_TEMPORADA[siguiente.temporada],
            fecha: mostrarFecha(siguiente.fecha),
            hora: siguiente.horaLocal,
          },
          error: "",
        });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setEstado((actual) => ({
          ...actual,
          temporada: obtenerTemporada(),
          celebracion: obtenerCelebracion(),
          error: "No se pudieron cargar las fechas astronómicas oficiales.",
        }));
      });

    return () => controlador.abort();
  }, []);

  return estado;
}
