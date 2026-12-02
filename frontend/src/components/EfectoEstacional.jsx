import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import { COLORES_TEMPORADA, SIMBOLOS_TEMPORADA } from "../lib/temporada.js";

export default function EfectoEstacional({ temporada, celebracion, animada = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const contexto = canvas?.getContext("2d");
    if (!canvas || !contexto) return undefined;

    let ancho = window.innerWidth;
    let alto = window.innerHeight;
    const mover = animada;
    let cuadro;

    const ajustar = () => {
      const escala = Math.min(window.devicePixelRatio || 1, 2);
      ancho = window.innerWidth;
      alto = window.innerHeight;
      canvas.width = Math.round(ancho * escala);
      canvas.height = Math.round(alto * escala);
      contexto.setTransform(escala, 0, 0, escala, 0, 0);
    };

    const particulas = Array.from({ length: 28 }, () => ({
      x: Math.random() * ancho,
      y: Math.random() * alto,
      tamano: Math.random() * 3 + 4,
      velocidad: Math.random() * 0.7 + 0.7,
      deriva: (Math.random() - 0.5) * 0.6,
      giro: Math.random() * Math.PI * 2,
      velocidadGiro: (Math.random() - 0.5) * 0.012,
    }));

    const dibujar = () => {
      contexto.clearRect(0, 0, ancho, alto);
      contexto.fillStyle = celebracion?.color || COLORES_TEMPORADA[temporada];
      particulas.forEach((particula) => {
        if (mover) {
          particula.y += particula.velocidad;
          particula.x += particula.deriva;
          particula.giro += particula.velocidadGiro;
          if (particula.y > alto) {
            particula.y = -particula.tamano;
            particula.x = Math.random() * ancho;
          }
        }
        contexto.save();
        contexto.translate(particula.x, particula.y);
        contexto.rotate(particula.giro);
        contexto.font = `${particula.tamano * 3}px serif`;
        contexto.fillText(celebracion?.simbolo || SIMBOLOS_TEMPORADA[temporada], 0, 0);
        contexto.restore();
      });
      if (mover) cuadro = requestAnimationFrame(dibujar);
    };

    ajustar();
    dibujar();
    const redimensionar = () => {
      ajustar();
      if (!mover) dibujar();
    };
    window.addEventListener("resize", redimensionar);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("resize", redimensionar);
    };
  }, [temporada, celebracion, animada]);

  return createPortal(<canvas id="seasonal-canvas" ref={canvasRef} aria-hidden="true" />, document.body);
}
