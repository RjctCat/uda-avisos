/** Texto del destino: «Ingeniería de Sistemas · La Paz», «La Paz» o «Toda la universidad». */
export const destinoDe = (a) => [a.carrera || a.facultad, a.sede].filter(Boolean).join(" · ") || "Toda la universidad";

export const fechaCorta = (a) =>
  new Date(a.fecha_publicacion || a.creado_en).toLocaleDateString("es-BO", { day: "numeric", month: "short" });

export function MiniTabla({ columnas = [], filas = [], max }) {
  const visibles = max ? filas.slice(0, max) : filas;
  return (
    <div className="tabla-scroll">
      <table className="tabla">
        {columnas.length > 0 && <thead><tr>{columnas.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>}
        <tbody>{visibles.map((fila, i) => <tr key={i}>{fila.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
      {max && filas.length > max && <p className="mas">+ {filas.length - max} filas más</p>}
    </div>
  );
}

export function Sello({ importancia }) {
  if (importancia === "urgente") return <span className="sello urg">Urgente</span>;
  if (importancia === "importante") return <span className="sello">Importante</span>;
  return null;
}

function SellosVigencia({ anuncio }) {
  const ahora = Date.now();
  const publicacion = Date.parse(anuncio.fecha_publicacion || anuncio.creado_en);
  const vencimiento = Date.parse(anuncio.fecha_vencimiento);
  const esNuevo = Number.isFinite(publicacion) && ahora >= publicacion && ahora - publicacion < 48 * 60 * 60 * 1000;
  const vencePronto = Number.isFinite(vencimiento) && vencimiento >= ahora && vencimiento - ahora < 3 * 24 * 60 * 60 * 1000;
  return (
    <>
      {esNuevo && <span className="sello vigencia nuevo">Nuevo</span>}
      {vencePronto && <span className="sello vigencia por-vencer">Vence pronto</span>}
    </>
  );
}

/** tipo del backend → diseño: default=comunicado, note=nota, table=tabla, poster=afiche, image=foto */
export default function Tarjeta({ a, onAbrir, onFav }) {
  const destino = destinoDe(a);
  const texto = a.resumen || a.contenido;
  const fav = (
    <button
      className={`fav ${a.es_favorito ? "on" : ""}`} aria-pressed={a.es_favorito}
      aria-label={a.es_favorito ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => { e.stopPropagation(); onFav(a); }}
    >{a.es_favorito ? "★" : "☆"}</button>
  );
  const pie = (
    <div className="meta"><span>{destino}</span><span>{a.categoria?.nombre} · {fechaCorta(a)}</span></div>
  );
  const imagenAdjunta = a.imagen_url && !["image", "poster"].includes(a.tipo)
    ? <img className="card-adjunto-img" src={a.imagen_url} alt="" loading="lazy" />
    : null;
  const abrir = {
    role: "button",
    tabIndex: 0,
    onClick: () => onAbrir(a),
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onAbrir(a);
      }
    },
    title: a.titulo,
  };
  const filas = a.extra?.filas;

  if (a.tipo === "poster")
    return (
      <article className="card t-poster" {...abrir}>
        <div className="art" style={a.imagen_url ? { backgroundImage: `url(${a.imagen_url})` } : undefined} />
        <div className="body">{fav}<div className="fila-sellos"><SellosVigencia anuncio={a} /><Sello importancia={a.importancia} /></div><h3>{a.titulo}</h3><p>{texto}</p>{pie}</div>
      </article>
    );
  if (a.tipo === "image")
    return (
      <article className="card t-image" {...abrir}>
        {a.imagen_url ? <img src={a.imagen_url} alt="" loading="lazy" /> : <div className="sin-foto" />}
        <div className="body">{fav}<div className="fila-sellos"><SellosVigencia anuncio={a} /><Sello importancia={a.importancia} /></div><h3>{a.titulo}</h3><p>{texto}</p>{pie}</div>
      </article>
    );
  if (a.tipo === "table" && filas?.length)
    return (
      <article className="card t-table" {...abrir}>
        {imagenAdjunta}
        <div className="body">{fav}<div className="fila-sellos"><SellosVigencia anuncio={a} /><Sello importancia={a.importancia} /><span className="etiqueta">Tabla</span></div><h3>{a.titulo}</h3>
          <MiniTabla columnas={a.extra.columnas} filas={filas} max={4} />{pie}</div>
      </article>
    );
  if (a.tipo === "note")
    return (
      <article className="card t-note" {...abrir}>
        {imagenAdjunta}
        <div className="body">{fav}<div className="fila-sellos"><SellosVigencia anuncio={a} /><Sello importancia={a.importancia} /></div><h3>{a.titulo}</h3><p className="cita">{texto}</p>{pie}</div>
      </article>
    );
  return (
    <article className="card t-default" {...abrir}>
      {imagenAdjunta}
      <div className="body">{fav}<div className="fila-sellos"><SellosVigencia anuncio={a} /><Sello importancia={a.importancia} /><span className="etiqueta">Comunicado</span></div><h3>{a.titulo}</h3><p>{texto}</p>{pie}</div>
    </article>
  );
}
