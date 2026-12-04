import { useEffect, useRef, useState } from "react";
import Modal from "./Modal.jsx";
import { api } from "../lib/api.js";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import { carrerasEn, facultadesEn, useCatalogo } from "../lib/catalogo.js";

const TIPOS = [
  ["default", "Comunicado"], ["note", "Nota"], ["table", "Tabla"], ["poster", "Afiche"], ["image", "Foto"],
];

const aTextoTabla = (x) =>
  x?.filas?.length ? [x.columnas || [], ...x.filas].map((r) => r.join(" | ")).join("\n") : "";

function leerTabla(texto) {
  const filas = texto.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split("|").map((c) => c.trim()));
  return { columnas: filas[0] || [], filas: filas.slice(1) };
}

const dia = (iso) => (iso ? new Date(iso).toLocaleDateString("sv-SE") : ""); // yyyy-mm-dd en hora local

export default function PublicarModal({ aviso, onClose, onGuardado }) {
  const { usuario } = useAuth();
  const toast = useToast();
  const cat = useCatalogo();
  const { sedes, categorias } = cat;
  const [f, setF] = useState(() => ({
    titulo: aviso?.titulo || "", tipo: aviso?.tipo || "default", importancia: aviso?.importancia || "normal",
    categoria_id: aviso?.categoria_id || "", sede_id: aviso?.sede_id || "", facultad_id: aviso?.facultad_id || "", carrera_id: aviso?.carrera_id || "",
    resumen: aviso?.resumen || "", contenido: aviso?.contenido || "", imagen_url: aviso?.imagen_url || "",
    archivo_url: aviso?.archivo_url || "", pin: aviso?.pin || "pin-red", vence: dia(aviso?.fecha_vencimiento), destacado: !!aviso?.destacado,
    tabla: aTextoTabla(aviso?.extra),
  }));
  const [error, setError] = useState("");
  const [subiendo, setSubiendo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [archivos, setArchivos] = useState({ imagen_url: null, archivo_url: null });
  const previews = useRef(new Set());
  const facultades = facultadesEn(cat, f.sede_id);
  const carreras = carrerasEn(cat, f.sede_id, f.facultad_id);
  const set = (c) => (e) => setF((v) => ({ ...v, [c]: e.target.type === "checkbox" ? e.target.checked : e.target.value, ...(c === "sede_id" && { facultad_id: "", carrera_id: "" }), ...(c === "facultad_id" && { carrera_id: "" }) }));

  useEffect(() => () => previews.current.forEach((preview) => URL.revokeObjectURL(preview)), []);

  function seleccionarArchivo(clave, file) {
    if (!file) return;
    const esImg = clave === "imagen_url", max = esImg ? 5 : 10;
    if (file.size > max * 1048576) {
      setError(`El archivo supera ${max} MB`);
      return;
    }
    const tipoValido = esImg
      ? ["image/jpeg", "image/png", "image/webp"].includes(file.type)
      : file.type === "application/pdf";
    if (!tipoValido) {
      setError(esImg ? "Elige una imagen JPG, PNG o WebP." : "Elige un archivo PDF.");
      return;
    }
    setError("");
    if (archivos[clave]) {
      URL.revokeObjectURL(archivos[clave].preview);
      previews.current.delete(archivos[clave].preview);
    }
    const preview = URL.createObjectURL(file);
    previews.current.add(preview);
    setArchivos((actuales) => ({ ...actuales, [clave]: { file, preview } }));
    setF((actual) => ({ ...actual, [clave]: preview }));
  }

  function quitarArchivo(clave) {
    if (archivos[clave]) {
      URL.revokeObjectURL(archivos[clave].preview);
      previews.current.delete(archivos[clave].preview);
    }
    setArchivos((actuales) => ({ ...actuales, [clave]: null }));
    setF((actual) => ({ ...actual, [clave]: "" }));
  }

  async function guardar(e) {
    e.preventDefault();
    setError("");
    const tabla = leerTabla(f.tabla);
    if (f.tipo === "table" && (tabla.columnas.length === 0 || tabla.filas.length === 0))
      return setError("La tabla necesita una línea de encabezados y al menos una fila.");
    if (f.tipo === "image" && !f.imagen_url) return setError("Una foto necesita una imagen.");

    setGuardando(true);
    try {
      let imagenUrl = f.imagen_url;
      let archivoUrl = f.archivo_url;
      if (archivos.imagen_url) {
        setSubiendo("imagen_url");
        imagenUrl = (await api.subirImagen(archivos.imagen_url.file)).url;
        URL.revokeObjectURL(archivos.imagen_url.preview);
        previews.current.delete(archivos.imagen_url.preview);
        setF((actual) => ({ ...actual, imagen_url: imagenUrl }));
        setArchivos((actuales) => ({ ...actuales, imagen_url: null }));
      }
      if (archivos.archivo_url) {
        setSubiendo("archivo_url");
        archivoUrl = (await api.subirPdf(archivos.archivo_url.file)).url;
        URL.revokeObjectURL(archivos.archivo_url.preview);
        previews.current.delete(archivos.archivo_url.preview);
        setF((actual) => ({ ...actual, archivo_url: archivoUrl }));
        setArchivos((actuales) => ({ ...actuales, archivo_url: null }));
      }
      const { columnas, filas, ...otros } = aviso?.extra || {};
      const body = {
        titulo: f.titulo.trim(), tipo: f.tipo, importancia: f.importancia, pin: f.pin, categoria_id: f.categoria_id,
        sede_id: f.sede_id || null, facultad_id: f.facultad_id || null, carrera_id: f.carrera_id || null,
        resumen: f.tipo === "note" ? null : f.resumen.trim() || (f.tipo === "image" ? f.contenido.trim() : "") || null,
        contenido: f.tipo === "image"
          ? f.resumen.trim() || f.contenido.trim() || f.titulo.trim()
          : f.contenido.trim() || f.resumen.trim() || f.titulo.trim(),
        imagen_url: imagenUrl || null, archivo_url: archivoUrl || null,
        fecha_vencimiento: f.vence ? new Date(`${f.vence}T23:59:59`).toISOString() : null,
        extra: f.tipo === "table" ? { ...otros, ...tabla } : otros,
        ...(usuario.rol === "administrador" && { destacado: f.destacado }),
      };
      const res = aviso ? await api.actualizarAnuncio(aviso.id, body) : await api.crearAnuncio(body);
      toast.exito(aviso ? "El aviso se actualizó." : "El aviso se publicó.");
      onGuardado(res);
    } catch (err) { setError(err.message); toast.error(err.message); } finally { setSubiendo(""); setGuardando(false); }
  }

  return (
    <Modal onClose={onClose} titulo="Aviso" ancho={1160}>
      <form className={`pad form form-publicar tipo-${f.tipo}`} onSubmit={guardar}>
        <div className="publicar-cabecera">
          <div>
            <h2>{aviso ? "Editar aviso" : "Nuevo aviso"}</h2>
            <p>{f.tipo === "image" ? "La imagen es el elemento principal del aviso." : "Completa lo esencial; las opciones adicionales son opcionales."}</p>
          </div>
          <label>Diseño
            <select value={f.tipo} onChange={set("tipo")}>{TIPOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
          </label>
          <label>Importancia
            <select value={f.importancia} onChange={set("importancia")}>
              <option value="normal">Normal</option><option value="importante">Importante</option><option value="urgente">Urgente</option>
            </select>
          </label>
        </div>
        <div className="publicar-identidad">
          <label>Título
            <input value={f.titulo} onChange={set("titulo")} required minLength={3} maxLength={200} />
          </label>
          <label>Categoría
            <select value={f.categoria_id} onChange={set("categoria_id")} required>
              <option value="">Elige una</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
        </div>
        <div className="publicar-destino">
          <label>Sede
            <select value={f.sede_id} onChange={set("sede_id")}>
              <option value="">Todas las sedes</option>{sedes.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </label>
          <label>Facultad
            <select value={f.facultad_id} onChange={set("facultad_id")}>
              <option value="">Toda la universidad</option>{facultades.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </label>
          <label>Carrera
            <select value={f.carrera_id} onChange={set("carrera_id")} disabled={!f.facultad_id}>
              <option value="">Toda la facultad</option>{carreras.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </label>
        </div>
        <div className={`publicar-principal ${["image", "poster"].includes(f.tipo) ? "con-imagen" : ""}`}>
          {["image", "poster"].includes(f.tipo) && (
            <div className={`publicar-imagen-destacada ${f.imagen_url ? "con-vista-previa" : ""}`}>
              {f.imagen_url
                ? <img src={f.imagen_url} alt="Vista previa de la imagen del aviso" />
                : <div className="publicar-imagen-vacia"><span aria-hidden="true">▧</span><strong>Vista previa de la imagen</strong><small>JPG, PNG o WebP · máximo 5 MB</small></div>}
              <label className="publicar-cargar-imagen">Imagen{f.tipo === "image" ? " *" : ""}
                <input type="file" accept="image/jpeg,image/png,image/webp" required={f.tipo === "image" && !f.imagen_url} disabled={guardando} onChange={(e) => { seleccionarArchivo("imagen_url", e.target.files[0]); e.target.value = ""; }} />
              </label>
              {archivos.imagen_url && <small className="suave">Se subirá al publicar el aviso.</small>}
              {f.imagen_url && <button type="button" className="enlace" disabled={guardando} onClick={() => quitarArchivo("imagen_url")}>Quitar imagen</button>}
            </div>
          )}
          <div className="publicar-textos">
            {f.tipo === "image" ? (
              <label>Descripción breve
                <textarea rows={3} value={f.resumen || f.contenido} onChange={(e) => setF((actual) => ({ ...actual, resumen: e.target.value, contenido: e.target.value }))} required placeholder="Texto breve que acompañará a la imagen" />
              </label>
            ) : f.tipo === "note" ? (
              <label>Texto de la nota
                <textarea rows={5} value={f.contenido} onChange={set("contenido")} required placeholder="Escribe el aviso" />
              </label>
            ) : f.tipo === "table" ? (
              <>
                <label>Texto de apoyo (opcional)
                  <textarea rows={2} value={f.resumen} onChange={set("resumen")} placeholder="Breve explicación de la tabla" />
                </label>
                <label>Datos de la tabla: encabezados y filas separados por |
                  <textarea rows={5} value={f.tabla} onChange={set("tabla")} required placeholder={"Materia | Aula | Hora\nCálculo I | A-12 | 08:00"} />
                </label>
              </>
            ) : (
              <>
                <label>Resumen (opcional)
                  <textarea rows={2} value={f.resumen} onChange={set("resumen")} placeholder="Texto breve que se ve en la tarjeta" />
                </label>
                <label>{f.tipo === "poster" ? "Descripción del afiche" : "Contenido"}
                  <textarea rows={f.tipo === "poster" ? 3 : 4} value={f.contenido} onChange={set("contenido")} required placeholder="Escribe el aviso" />
                </label>
              </>
            )}
          </div>
        </div>
        <details className="publicar-opciones">
          <summary>Opciones adicionales: vigencia, pin y archivos</summary>
          <div className="publicar-opciones-campos">
            <label>Vigente hasta (opcional)<input type="date" value={f.vence} onChange={set("vence")} /></label>
            <label>Color del pin
              <select value={f.pin} onChange={set("pin")}>
                <option value="pin-red">Rojo</option><option value="pin-blue">Azul</option><option value="pin-yellow">Amarillo</option>
                <option value="pin-green">Verde</option><option value="pin-silver">Plata</option>
              </select>
            </label>
            {!["image", "poster"].includes(f.tipo) && (
              <div className="archivo">
                <span>Imagen opcional (máx. 5 MB)</span>
                {f.imagen_url && <img src={f.imagen_url} alt="Vista previa de la imagen adjunta" />}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={guardando} onChange={(e) => { seleccionarArchivo("imagen_url", e.target.files[0]); e.target.value = ""; }} />
                {archivos.imagen_url && <small className="suave">Se subirá al publicar el aviso.</small>}
                {f.imagen_url && <button type="button" className="enlace" disabled={guardando} onClick={() => quitarArchivo("imagen_url")}>Quitar imagen</button>}
              </div>
            )}
            <div className="archivo">
              <span>Documento PDF (opcional · máx. 10 MB)</span>
              {f.archivo_url && <a href={f.archivo_url} target="_blank" rel="noreferrer">{archivos.archivo_url ? "PDF seleccionado" : "Ver PDF adjunto"}</a>}
              <input type="file" accept="application/pdf" disabled={guardando} onChange={(e) => { seleccionarArchivo("archivo_url", e.target.files[0]); e.target.value = ""; }} />
              {archivos.archivo_url && <small className="suave">Se subirá al publicar el aviso.</small>}
              {f.archivo_url && <button type="button" className="enlace" disabled={guardando} onClick={() => quitarArchivo("archivo_url")}>Quitar PDF</button>}
            </div>
            {usuario.rol === "administrador" && (
              <label className="check"><input type="checkbox" checked={f.destacado} onChange={set("destacado")} /> Destacar (aparece primero)</label>
            )}
          </div>
        </details>
        {subiendo && <p className="suave">Subiendo {subiendo === "imagen_url" ? "imagen" : "PDF"}…</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="acciones-detalle">
          <button className="btn" disabled={guardando || !!subiendo}>{subiendo ? "Subiendo archivo…" : guardando ? "Guardando…" : aviso ? "Guardar cambios" : "Publicar"}</button>
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}
