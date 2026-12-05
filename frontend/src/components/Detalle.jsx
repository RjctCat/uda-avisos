import { useState } from "react";
import Modal from "./Modal.jsx";
import { destinoDe, MiniTabla, Sello } from "./Tarjeta.jsx";

export default function Detalle({ a, onClose, onFav, onEdit }) {
  const [imagenCompleta, setImagenCompleta] = useState(false);
  const f = (d) => d && new Date(d).toLocaleDateString("es-BO", { day: "numeric", month: "long", year: "numeric" });

  if (imagenCompleta && a.imagen_url) {
    return (
      <Modal onClose={() => setImagenCompleta(false)} titulo="Imagen completa" ancho={1200}>
        <div className="detalle-imagen-completa">
          <img src={a.imagen_url} alt={`Imagen completa del aviso: ${a.titulo}`} />
          <button type="button" className="btn ghost" onClick={() => setImagenCompleta(false)}>Volver al aviso</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} titulo={a.titulo} ancho={720}>
      {a.imagen_url && (
        <div className="detalle-imagen">
          <img className="detalle-img" src={a.imagen_url} alt={`Vista previa del aviso: ${a.titulo}`} />
          <button type="button" className="btn ghost" onClick={() => setImagenCompleta(true)}>Ver imagen completa</button>
        </div>
      )}
      <div className="pad">
        <div className="fila-sellos"><Sello importancia={a.importancia} /><span className="etiqueta">{a.categoria?.nombre}</span></div>
        <h2>{a.titulo}</h2>
        <p className="suave">
          {destinoDe(a)} · Publicado {f(a.fecha_publicacion || a.creado_en)}
          {a.autor ? ` por ${a.autor}` : ""}
          {a.fecha_vencimiento ? ` · Vigente hasta ${f(a.fecha_vencimiento)}` : ""}
        </p>
        {a.extra?.filas?.length > 0 && <MiniTabla columnas={a.extra.columnas} filas={a.extra.filas} />}
        <div className="texto">{a.contenido.split("\n").map((p, i) => (p.trim() ? <p key={i}>{p}</p> : null))}</div>
        <div className="acciones-detalle">
          {a.archivo_url && <a className="btn" href={a.archivo_url} target="_blank" rel="noreferrer">Abrir documento PDF</a>}
          {onEdit && <button className="btn" onClick={onEdit}>Editar aviso</button>}
          <button className="btn ghost" onClick={() => onFav(a)}>{a.es_favorito ? "★ Guardado" : "☆ Guardar en favoritos"}</button>
        </div>
      </div>
    </Modal>
  );
}
