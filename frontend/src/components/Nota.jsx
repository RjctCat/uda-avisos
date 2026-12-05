import { useRef, useState } from "react";
import Tarjeta from "./Tarjeta.jsx";
import { ALTO_TABLERO, ANCHO_TABLERO, NOTA_ALTO, NOTA_ANCHO, rotacionDe } from "../lib/layout.js";
import { colorFacultad } from "../lib/colores.js";

const limitar = (v, min, max) => Math.min(max, Math.max(min, Math.round(v)));

/** Tarjeta fijada al tablero con un pin. Si puedeMover, se arrastra con el dedo o el ratón. */
export default function Nota({ a, pos, escala, puedeMover, onAbrir, onFav, onSoltar }) {
  const [vuelo, setVuelo] = useState(null);
  const inicio = useRef(null);
  const ultima = useRef(null);
  const movido = useRef(false);
  const p = vuelo || pos;
  const color = colorFacultad(a.facultad_id);

  const alPresionar = (e) => {
    movido.current = false;
    if (!puedeMover || e.button !== 0 || e.target.closest("button, a")) return;
    inicio.current = { sx: e.clientX, sy: e.clientY, x: pos.x, y: pos.y, mov: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const alMover = (e) => {
    const i = inicio.current;
    if (!i) return;
    const dx = e.clientX - i.sx, dy = e.clientY - i.sy;
    if (!i.mov && Math.hypot(dx, dy) < 5) return; // un toque no es un arrastre
    i.mov = true;
    ultima.current = {
      x: limitar(i.x + dx / escala, 0, ANCHO_TABLERO - NOTA_ANCHO),
      y: limitar(i.y + dy / escala, 0, ALTO_TABLERO - NOTA_ALTO),
    };
    setVuelo(ultima.current);
  };
  const alSoltar = () => {
    const i = inicio.current;
    inicio.current = null;
    if (!i?.mov) {
      if (i) onAbrir(a);
      return;
    }
    movido.current = true; // evita que el clic de soltar abra el detalle
    const fin = ultima.current;
    setVuelo(null);
    onSoltar(a, fin);
  };

  return (
    <div
      className={`board-item ${puedeMover ? "movible" : ""} ${vuelo ? "en-vuelo" : ""} ${escala < 0.45 ? "compacto" : ""}`}
      style={{
        left: p.x,
        top: p.y,
        width: NOTA_ANCHO,
        zIndex: vuelo ? 100001 : a.z_index || 1,
        transform: `rotate(${rotacionDe(a)}deg)`,
        "--facultad-clara": color.claro,
        "--facultad-oscura": color.oscuro,
      }}
      onPointerDown={alPresionar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar}
      onClickCapture={(e) => { if (movido.current) { e.stopPropagation(); movido.current = false; } }}
    >
      <span className="board-ribbon" aria-hidden="true" />
      <span className={`pin ${a.pin || "pin-red"}`} />
      <Tarjeta a={a} onAbrir={onAbrir} onFav={onFav} />
    </div>
  );
}
