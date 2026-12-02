import { useCallback, useEffect, useRef, useState } from "react";
import { ALTO_TABLERO, ANCHO_TABLERO } from "../lib/layout.js";

const ESCALA_MAX = 2;

function leerCamara(alcance) {
  const clave = `uniavisos-camara:${alcance}`;
  const guardada = localStorage.getItem(clave);
  if (!guardada) return null;
  try {
    const vista = JSON.parse(guardada);
    if (
      vista && typeof vista === "object" &&
      Number.isFinite(vista.escala) && Number.isFinite(vista.x) && Number.isFinite(vista.y) &&
      vista.escala > 0 && vista.escala <= ESCALA_MAX
    ) return vista;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  localStorage.removeItem(clave);
  return null;
}

function escalaMinima(rect) {
  return Math.max(
    0.08,
    Math.min(0.5, (rect.width / ANCHO_TABLERO) * 0.95, (rect.height / ALTO_TABLERO) * 0.95)
  );
}

// Zoom y desplazamiento del tablero (reemplaza a ui-common.js del diseño)
export default function useBoard(alcance = "todo") {
  const viewportRef = useRef(null);
  const arrastre = useRef(null);
  const puntosTactiles = useRef(new Map());
  const pellizco = useRef(null);
  const [vista, setVista] = useState(() => leerCamara(alcance) || { escala: 1, x: 0, y: 0 });
  const [alcanceCargado, setAlcanceCargado] = useState(null);
  const [moviendo, setMoviendo] = useState(false);
  const alcanceRef = useRef(alcance);
  const vistaRef = useRef(vista);
  const temporizadorCamara = useRef(null);
  vistaRef.current = vista;

  const encajar = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const escala = escalaMinima(rect);
    const centrada = {
      escala,
      x: (rect.width - ANCHO_TABLERO * escala) / 2,
      y: (rect.height - ALTO_TABLERO * escala) / 2,
    };
    vistaRef.current = centrada;
    setVista(centrada);
  }, []);

  useEffect(() => {
    if (alcanceRef.current === alcance) return;
    localStorage.setItem(`uniavisos-camara:${alcanceRef.current}`, JSON.stringify(vistaRef.current));
    alcanceRef.current = alcance;
  }, [alcance]);

  useEffect(() => {
    const guardada = leerCamara(alcance);
    if (guardada) setVista(guardada);
    else encajar();
    setAlcanceCargado(alcance);
  }, [alcance, encajar]);

  useEffect(() => {
    if (alcanceCargado !== alcance) return;
    clearTimeout(temporizadorCamara.current);
    temporizadorCamara.current = setTimeout(
      () => localStorage.setItem(`uniavisos-camara:${alcance}`, JSON.stringify(vista)),
      180
    );
    return () => clearTimeout(temporizadorCamara.current);
  }, [alcance, alcanceCargado, vista]);

  useEffect(() => () => {
    clearTimeout(temporizadorCamara.current);
    localStorage.setItem(`uniavisos-camara:${alcanceRef.current}`, JSON.stringify(vistaRef.current));
  }, []);

  // Acerca o aleja manteniendo fijo el punto bajo el cursor (o el centro)
  const zoom = useCallback((delta, clientX, clientY) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX ?? rect.left + rect.width / 2) - rect.left;
    const py = (clientY ?? rect.top + rect.height / 2) - rect.top;

    setVista((v) => {
      const escala = Math.max(
        escalaMinima(rect),
        Math.min(ESCALA_MAX, +(v.escala + delta).toFixed(2))
      );
      const mundoX = (px - v.x) / v.escala;
      const mundoY = (py - v.y) / v.escala;
      return { escala, x: px - mundoX * escala, y: py - mundoY * escala };
    });
  }, []);

  // Rueda del ratón: zoom (dentro de una nota solo con Ctrl)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const alRodar = (evento) => {
      if (evento.target instanceof Element && evento.target.closest(".board-item") && !evento.ctrlKey) return;
      evento.preventDefault();
      zoom(evento.deltaY < 0 ? 0.1 : -0.1, evento.clientX, evento.clientY);
    };

    el.addEventListener("wheel", alRodar, { passive: false });
    return () => el.removeEventListener("wheel", alRodar);
  }, [zoom]);

  const reiniciar = useCallback(() => setVista({ escala: 1, x: 0, y: 0 }), []);

  const moverCamara = useCallback((mundoX, mundoY) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setVista((actual) => ({
      ...actual,
      x: rect.width / 2 - mundoX * actual.escala,
      y: rect.height / 2 - mundoY * actual.escala,
    }));
  }, []);

  const alPresionar = (evento) => {
    if (evento.target.closest(".board-tools, .board-minimapa")) return;
    const sobreNota = evento.target.closest(".board-item");

    if (evento.pointerType === "touch") {
      const puntos = puntosTactiles.current;
      puntos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

      if (puntos.size >= 2) {
        const ids = pellizco.current?.ids ?? Array.from(puntos.keys()).slice(0, 2);
        const [primero, segundo] = ids.map((id) => puntos.get(id));
        if (primero && segundo) {
          const rect = viewportRef.current.getBoundingClientRect();
          const centroX = (primero.x + segundo.x) / 2;
          const centroY = (primero.y + segundo.y) / 2;
          pellizco.current = {
            ids,
            distancia: Math.max(1, Math.hypot(segundo.x - primero.x, segundo.y - primero.y)),
            escala: vista.escala,
            x: vista.x,
            y: vista.y,
            mundoX: (centroX - rect.left - vista.x) / vista.escala,
            mundoY: (centroY - rect.top - vista.y) / vista.escala,
          };
          arrastre.current = null;
          setMoviendo(true);
          evento.currentTarget.setPointerCapture(evento.pointerId);
        }
        return;
      }

      if (!sobreNota) {
        arrastre.current = { dx: evento.clientX - vista.x, dy: evento.clientY - vista.y };
        setMoviendo(true);
        evento.currentTarget.setPointerCapture(evento.pointerId);
      }
      return;
    }

    // Sobre una nota solo se desplaza con botón central o derecho
    const permitido = sobreNota ? evento.button === 1 || evento.button === 2 : true;
    if (!permitido) return;

    arrastre.current = { dx: evento.clientX - vista.x, dy: evento.clientY - vista.y };
    setMoviendo(true);
    evento.currentTarget.setPointerCapture(evento.pointerId);
  };

  const alMover = (evento) => {
    const puntos = puntosTactiles.current;
    if (evento.pointerType === "touch" && puntos.has(evento.pointerId)) {
      puntos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
      const gesto = pellizco.current;
      if (gesto) {
        const [primero, segundo] = gesto.ids.map((id) => puntos.get(id));
        if (primero && segundo) {
          const rect = viewportRef.current.getBoundingClientRect();
          const centroX = (primero.x + segundo.x) / 2 - rect.left;
          const centroY = (primero.y + segundo.y) / 2 - rect.top;
          const distancia = Math.max(1, Math.hypot(segundo.x - primero.x, segundo.y - primero.y));
          const escala = Math.max(
            escalaMinima(rect),
            Math.min(ESCALA_MAX, +(gesto.escala * (distancia / gesto.distancia)).toFixed(2))
          );
          setVista({
            escala,
            x: centroX - gesto.mundoX * escala,
            y: centroY - gesto.mundoY * escala,
          });
        }
        return;
      }
    }

    const inicio = arrastre.current;
    if (!inicio) return;
    setVista((v) => ({ ...v, x: evento.clientX - inicio.dx, y: evento.clientY - inicio.dy }));
  };

  const alSoltar = (evento) => {
    if (evento.pointerType === "touch") {
      const puntos = puntosTactiles.current;
      puntos.delete(evento.pointerId);
      if (pellizco.current) {
        pellizco.current = null;
        const restante = puntos.entries().next().value;
        if (restante) {
          const [id, punto] = restante;
          puntos.set(id, punto);
          arrastre.current = { dx: punto.x - vista.x, dy: punto.y - vista.y };
          setMoviendo(true);
        } else {
          arrastre.current = null;
          setMoviendo(false);
        }
        return;
      }
      if (puntos.size === 0) {
        arrastre.current = null;
        setMoviendo(false);
      }
      return;
    }

    arrastre.current = null;
    if (puntosTactiles.current.size === 0) setMoviendo(false);
  };

  return {
    viewportRef,
    vista,
    moviendo,
    zoom,
    encajar,
    moverCamara,
    reiniciar,
    propsViewport: {
      onPointerDown: alPresionar,
      onPointerMove: alMover,
      onPointerUp: alSoltar,
      onPointerCancel: alSoltar,
      onContextMenu: (evento) => evento.preventDefault(),
    },
  };
}
