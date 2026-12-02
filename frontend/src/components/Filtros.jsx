import { useState } from "react";
import { useAuth } from "../context/Auth.jsx";
import { carrerasEn, facultadesEn, useCatalogo } from "../lib/catalogo.js";

const ALCANCE = ["sede_id", "facultad_id", "carrera_id"];

export default function Filtros({
  filtros,
  setFiltros,
  disabled = false,
  mostrarAlcance = true,
  modo = "inline",
  onLimpiar,
}) {
  const { usuario } = useAuth();
  const cat = useCatalogo();
  const [panelAbierto, setPanelAbierto] = useState(() =>
    typeof window === "undefined" || window.innerWidth > 760
  );
  const facultades = facultadesEn(cat, filtros.sede_id);
  const carreras = carrerasEn(cat, filtros.sede_id, filtros.facultad_id);
  const set = (c) => (e) =>
    setFiltros({
      ...filtros, [c]: e.target.value,
      ...(c === "sede_id" && { facultad_id: "", carrera_id: "" }),
      ...(c === "facultad_id" && { carrera_id: "" }),
    });

  // Accesos rápidos a los "tableros" del usuario, según su perfil
  const rapidos = [];
  if (usuario?.carrera_id)
    rapidos.push(["Mi carrera", { sede_id: usuario.sede_id || "", facultad_id: usuario.facultad_id || "", carrera_id: usuario.carrera_id }]);
  if (usuario?.facultad_id)
    rapidos.push(["Mi facultad", { sede_id: usuario.sede_id || "", facultad_id: usuario.facultad_id, carrera_id: "" }]);
  if (usuario?.sede_id) rapidos.push(["Mi sede", { sede_id: usuario.sede_id, facultad_id: "", carrera_id: "" }]);
  rapidos.push(["Todo", { sede_id: "", facultad_id: "", carrera_id: "" }]);
  const activo = (v) => ALCANCE.every((k) => String(filtros[k] || "") === String(v[k] || ""));

  if (modo === "sidebar") {
    const limpiar = onLimpiar || (() => setFiltros({
      q: "",
      sede_id: "",
      facultad_id: "",
      carrera_id: "",
      categoria_id: "",
    }));

    return (
      <aside className="avisos-filtros" aria-label="Filtros de avisos">
        <details
          className="avisos-filtros-panel"
          open={panelAbierto}
          onToggle={(evento) => setPanelAbierto(evento.currentTarget.open)}
        >
          <summary className="avisos-filtros-titulo">
            <span><small>PERSONALIZA TU BÚSQUEDA</small><strong>Filtrar avisos</strong></span>
            <span className="avisos-filtros-chevron" aria-hidden="true">⌄</span>
          </summary>
          <div className="avisos-filtros-cuerpo">
            <label className="avisos-filtro-label">
              Buscar
              <input
                type="search"
                placeholder="Título, facultad o carrera"
                value={filtros.q}
                onChange={set("q")}
                aria-label="Buscar avisos"
                disabled={disabled}
              />
            </label>

            <details className="avisos-filtros-grupo" open>
              <summary>Ubicación académica</summary>
              <div className="avisos-filtros-campos">
                <label className="avisos-filtro-label">
                  Sede
                  <select value={filtros.sede_id} onChange={set("sede_id")} aria-label="Sede" disabled={disabled}>
                    <option value="">Todas las sedes</option>
                    {cat.sedes.map((sede) => <option key={sede.id} value={sede.id}>{sede.nombre}</option>)}
                  </select>
                </label>
                <label className="avisos-filtro-label">
                  Facultad
                  <select value={filtros.facultad_id} onChange={set("facultad_id")} aria-label="Facultad" disabled={disabled}>
                    <option value="">Todas las facultades</option>
                    {facultades.map((facultad) => <option key={facultad.id} value={facultad.id}>{facultad.nombre}</option>)}
                  </select>
                </label>
                <label className="avisos-filtro-label">
                  Carrera
                  <select
                    value={filtros.carrera_id}
                    onChange={set("carrera_id")}
                    aria-label="Carrera"
                    disabled={disabled || !filtros.facultad_id}
                  >
                    <option value="">Todas las carreras</option>
                    {carreras.map((carrera) => <option key={carrera.id} value={carrera.id}>{carrera.nombre}</option>)}
                  </select>
                </label>
              </div>
            </details>

            <details className="avisos-filtros-grupo" open>
              <summary>Categoría</summary>
              <label className="avisos-filtro-label">
                Tipo de aviso
                <select
                  value={filtros.categoria_id}
                  onChange={set("categoria_id")}
                  aria-label="Categoría"
                  disabled={disabled}
                >
                  <option value="">Todas las categorías</option>
                  {cat.categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                  ))}
                </select>
              </label>
            </details>

            {mostrarAlcance && rapidos.length > 1 && (
              <details className="avisos-filtros-grupo">
                <summary>Ver alcance</summary>
                <div className="avisos-alcances" role="group" aria-label="Alcance de avisos">
                  {rapidos.map(([nombre, valores]) => (
                    <button
                      key={nombre}
                      type="button"
                      className={`avisos-alcance ${activo(valores) ? "on" : ""}`}
                      aria-pressed={activo(valores)}
                      disabled={disabled}
                      onClick={() => setFiltros({ ...filtros, ...valores })}
                    >{nombre}</button>
                  ))}
                </div>
              </details>
            )}

            {cat.error && <p className="avisos-filtros-error" role="alert">No se pudo cargar el catálogo: {cat.error}</p>}
            <button type="button" className="avisos-filtros-limpiar" onClick={limpiar} disabled={disabled}>
              Limpiar filtros
            </button>
          </div>
        </details>
      </aside>
    );
  }

  return (
    <>
      {mostrarAlcance && rapidos.length > 1 && (
        <div className="chips alcance" role="group" aria-label="Alcance">
          {rapidos.map(([nombre, v]) => (
            <button key={nombre} className={`chip ${activo(v) ? "on" : ""}`} disabled={disabled} onClick={() => setFiltros({ ...filtros, ...v })}>{nombre}</button>
          ))}
        </div>
      )}
      <div className={`filtros ${mostrarAlcance ? "" : "filtros-solo-busqueda"}`}>
        <input type="search" placeholder="Buscar avisos" value={filtros.q} onChange={set("q")} aria-label="Buscar" disabled={disabled} />
        {mostrarAlcance && (
          <>
            <select value={filtros.sede_id} onChange={set("sede_id")} aria-label="Sede" disabled={disabled}>
              <option value="">Todas las sedes</option>
              {cat.sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
            <select value={filtros.facultad_id} onChange={set("facultad_id")} aria-label="Facultad" disabled={disabled}>
              <option value="">Todas las facultades</option>
              {facultades.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
            </select>
            <select value={filtros.carrera_id} onChange={set("carrera_id")} disabled={disabled || !filtros.facultad_id} aria-label="Carrera">
              <option value="">Todas las carreras</option>
              {carreras.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </>
        )}
      </div>
      <div className="chips">
        {[{ id: "", nombre: "Todos" }, ...cat.categorias].map((c) => (
          <button key={c.id} className={`chip ${String(filtros.categoria_id) === String(c.id) ? "on" : ""}`}
            disabled={disabled} onClick={() => setFiltros({ ...filtros, categoria_id: c.id })}>{c.nombre}</button>
        ))}
      </div>
    </>
  );
}
