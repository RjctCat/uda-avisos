import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import Detalle from "../components/Detalle.jsx";
import PublicarModal from "../components/PublicarModal.jsx";
import useAvisos from "../hooks/useAvisos.js";
import { useCatalogo } from "../lib/catalogo.js";
import { avisoVisibleEnAlcance } from "../lib/alcance.js";
import "../styles/vista3d.css";

const Scene3D = lazy(() => import("../components/vista3d/Scene3D.jsx"));

const ALCANCE_VACIO = {
  q: "",
  sede_id: "",
  facultad_id: "",
  carrera_id: "",
  categoria_id: "",
};

const ETIQUETAS_NIVEL = {
  CAMPUS: "Nivel 1 · Campus Universitario",
  SEDE: "Nivel 2 · Sede Universitaria",
  FACULTAD: "Nivel 3 · Facultad",
  CARRERA: "Nivel 4 · Tablero de carrera",
};

const textoDeAviso = (aviso) => [
  aviso.titulo,
  aviso.resumen,
  aviso.contenido,
  aviso.sede,
  aviso.facultad,
  aviso.carrera,
  aviso.categoria?.nombre,
].filter(Boolean).join(" ").toLocaleLowerCase("es");
const contarComoTexto = (cantidad) => `${cantidad} ${cantidad === 1 ? "aviso" : "avisos"}`;

function avisosEnAlcance(items, sedeId = "", facultadId = "", carreraId = "") {
  return items.filter((aviso) => avisoVisibleEnAlcance(aviso, { sedeId, facultadId, carreraId }));
}

export default function Vista3D() {
  const toast = useToast();
  const { usuario, tema, setTema } = useAuth();
  const temaOscuro = tema === "oscuro" || (
    tema === "auto" &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const etiquetaTema = `Cambiar a tema ${temaOscuro ? "claro" : "oscuro"}`;
  const catalogo = useCatalogo();
  const {
    filtros, setFiltros, items, setItems, cargando, error, alternarFav,
    hayMas, cargandoMas, cargarMas, recargar,
  } = useAvisos();

  const [nivel, setNivel] = useState("CAMPUS");
  const [sedeId, setSedeId] = useState("");
  const [facultadId, setFacultadId] = useState("");
  const [carreraId, setCarreraId] = useState("");
  const [panelAbierto, setPanelAbierto] = useState(true);
  const [soloUrgentes, setSoloUrgentes] = useState(false);
  const [avisoAbierto, setAvisoAbierto] = useState(null);
  const [publicarAbierto, setPublicarAbierto] = useState(false);
  const [tooltip, setTooltip] = useState(null);
  const [errorEscena, setErrorEscena] = useState("");

  useEffect(() => {
    setFiltros(ALCANCE_VACIO);
  }, [setFiltros]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error, toast]);

  const sede = catalogo.sedes.find((item) => item.id === sedeId) || null;
  const facultad = catalogo.facultades.find((item) => item.id === facultadId) || null;
  const carrera = facultad?.carreras.find((item) => item.id === carreraId) || null;
  const avisosVisibles = useMemo(
    () => items.filter((item) => !soloUrgentes || item.importancia === "urgente"),
    [items, soloUrgentes],
  );

  const carrerasPorId = useMemo(() => {
    const resultado = new Map();
    catalogo.facultades.forEach((itemFacultad) => {
      itemFacultad.carreras.forEach((itemCarrera) => {
        resultado.set(itemCarrera.id, {
          ...itemCarrera,
          facultadId: itemFacultad.id,
          facultadNombre: itemFacultad.nombre,
        });
      });
    });
    return resultado;
  }, [catalogo.facultades]);

  const carrerasSede = useMemo(
    () => new Set(sede?.carrera_ids || []),
    [sede],
  );
  const facultadesVisibles = useMemo(
    () => catalogo.facultades.filter((item) =>
      !sede || item.carreras.some((itemCarrera) => carrerasSede.has(itemCarrera.id))),
    [catalogo.facultades, carrerasSede, sede],
  );
  const carrerasVisibles = useMemo(
    () => (facultad?.carreras || []).filter((item) => !sede || carrerasSede.has(item.id)),
    [carrerasSede, facultad, sede],
  );

  const avisosDeSede = useMemo(
    () => avisosEnAlcance(avisosVisibles, sedeId),
    [avisosVisibles, sedeId],
  );
  const avisosDeFacultad = useMemo(
    () => avisosEnAlcance(avisosVisibles, sedeId, facultadId),
    [avisosVisibles, facultadId, sedeId],
  );
  const avisosDeCarrera = useMemo(
    () => carreraId ? avisosEnAlcance(avisosVisibles, sedeId, facultadId, carreraId) : [],
    [avisosVisibles, carreraId, facultadId, sedeId],
  );

  const tableros = useMemo(() => {
    if (nivel === "CAMPUS") {
      return catalogo.sedes.map((item, index) => {
        const total = avisosEnAlcance(avisosVisibles, item.id).length;
        const carreras = new Set(item.carrera_ids || []);
        const numeroFacultades = catalogo.facultades.filter((fac) =>
          fac.carreras.some((car) => carreras.has(car.id))).length;
        return {
          id: item.id,
          type: "SEDE",
          title: item.nombre,
          kicker: `CAMPUS-${String(index + 1).padStart(2, "0")} · SEDE UNIVERSITARIA`,
          subtitle: `${numeroFacultades} facultades disponibles`,
          countText: `${numeroFacultades} Facultades · ${contarComoTexto(total)}`,
          previewItems: catalogo.facultades
            .filter((fac) => fac.carreras.some((car) => carreras.has(car.id)))
            .slice(0, 3)
            .map((fac) => fac.nombre),
          accentColor: "#0e633d",
        };
      });
    }

    if (nivel === "SEDE" && sede) {
      return facultadesVisibles.map((item) => {
        const total = avisosEnAlcance(avisosVisibles, sedeId, item.id).length;
        const carreras = item.carreras.filter((car) => !sede || carrerasSede.has(car.id));
        return {
          id: item.id,
          type: "FACULTAD",
          title: item.nombre,
          kicker: `${sede.nombre} · FACULTAD`,
          subtitle: `${carreras.length} carreras disponibles`,
          countText: `${carreras.length} Carreras · ${contarComoTexto(total)}`,
          previewItems: carreras.slice(0, 3).map((car) => car.nombre),
          accentColor: "#80622b",
        };
      });
    }

    if (nivel === "FACULTAD" && facultad) {
      return carrerasVisibles.map((item) => {
        const total = avisosEnAlcance(avisosVisibles, sedeId, facultadId, item.id).length;
        return {
          id: item.id,
          type: "CARRERA",
          title: item.nombre,
          kicker: `${item.nombre} · CARRERA`,
          subtitle: "Haz clic para abrir los comunicados de esta carrera.",
          countText: `${contarComoTexto(total)} publicados`,
          previewItems: avisosVisibles
            .filter((aviso) => avisoVisibleEnAlcance(aviso, { sedeId, facultadId, carreraId: item.id }))
            .slice(0, 3)
            .map((aviso) => aviso.titulo),
          accentColor: "#0e633d",
        };
      });
    }

    return [];
  }, [
    carrerasSede, carrerasVisibles, catalogo.facultades, catalogo.sedes, facultadId, sedeId,
    avisosVisibles, facultad, facultadesVisibles, nivel, sede,
  ]);

  // Scene3D rebuilds its board when this prop changes, so keep it stable during hover updates.
  const carreraTablero = useMemo(
    () => carrera ? { ...carrera, facultadNombre: facultad?.nombre || "" } : null,
    [carrera, facultad?.nombre],
  );

  const nombreNivel = nivel === "CAMPUS"
    ? "Sedes Universitarias"
    : nivel === "SEDE"
      ? "Facultades de la Sede"
      : nivel === "FACULTAD"
        ? "Carreras Profesionales"
        : carrera?.nombre || "Tablero de avisos";
  const descripcionNivel = nivel === "CAMPUS"
    ? "Selecciona un tablero 3D en la plaza o elige una sede."
    : nivel === "SEDE"
      ? `Explora las facultades de ${sede?.nombre || "esta sede"}.`
      : nivel === "FACULTAD"
        ? `Elige una carrera de ${facultad?.nombre || "esta facultad"}.`
        : `Avisos oficiales de ${carrera?.nombre || "la carrera seleccionada"}.`;

  const actualizarAlcance = useCallback((nuevoNivel, nuevaSedeId = "", nuevaFacultadId = "", nuevaCarreraId = "") => {
    setNivel(nuevoNivel);
    setSedeId(nuevaSedeId);
    setFacultadId(nuevaFacultadId);
    setCarreraId(nuevaCarreraId);
    setFiltros((actuales) => ({
      ...actuales,
      sede_id: nuevaSedeId,
      facultad_id: nuevaFacultadId,
      carrera_id: nuevaCarreraId,
    }));
  }, [setFiltros]);

  function seleccionarTablero(datos) {
    if (datos.type === "SEDE") actualizarAlcance("SEDE", datos.id);
    else if (datos.type === "FACULTAD") actualizarAlcance("FACULTAD", sedeId, datos.id);
    else if (datos.type === "CARRERA") actualizarAlcance("CARRERA", sedeId, facultadId, datos.id);
  }

  function volverAlCampus() {
    actualizarAlcance("CAMPUS");
  }

  function navegarAtras() {
    if (nivel === "CARRERA") actualizarAlcance("FACULTAD", sedeId, facultadId);
    else if (nivel === "FACULTAD") actualizarAlcance("SEDE", sedeId);
    else if (nivel === "SEDE") volverAlCampus();
  }

  function cambiarBusqueda(evento) {
    const q = evento.target.value;
    setNivel("CAMPUS");
    setSedeId("");
    setFacultadId("");
    setCarreraId("");
    setFiltros((actuales) => ({
      ...actuales,
      q,
      sede_id: "",
      facultad_id: "",
      carrera_id: "",
    }));
  }

  function saltarAAviso(aviso) {
    setAvisoAbierto(aviso);
    const carreraRelacionada = carrerasPorId.get(aviso.carrera_id);
    const nuevaFacultadId = aviso.facultad_id || carreraRelacionada?.facultadId || "";
    if (aviso.carrera_id && nuevaFacultadId) {
      actualizarAlcance("CARRERA", aviso.sede_id || "", nuevaFacultadId, aviso.carrera_id);
    } else {
      actualizarAlcance("CAMPUS");
    }
    setFiltros((actuales) => ({ ...actuales, q: "" }));
  }

  function seleccionarCategoria(categoriaId) {
    setSoloUrgentes(false);
    setFiltros((actuales) => ({ ...actuales, categoria_id: categoriaId }));
  }

  function seleccionarUrgentes() {
    setSoloUrgentes(true);
    setFiltros((actuales) => ({ ...actuales, categoria_id: "" }));
  }

  async function alternarFavorito(aviso) {
    const nuevo = await alternarFav(aviso);
    if (nuevo !== null) {
      setAvisoAbierto((actual) => actual?.id === aviso.id ? { ...actual, es_favorito: nuevo } : actual);
    }
  }

  function recargarEscena() {
    setErrorEscena("");
    recargar();
  }

  const buscar = filtros.q.trim();
  const resultadosBusqueda = buscar
    ? avisosVisibles.filter((aviso) => textoDeAviso(aviso).includes(buscar.toLocaleLowerCase("es")))
    : [];
  const puedePublicar = usuario?.rol === "publicador" || usuario?.rol === "administrador";
  const contenidoLista = buscar && nivel !== "CARRERA"
    ? resultadosBusqueda
    : nivel === "CAMPUS"
      ? catalogo.sedes
      : nivel === "SEDE"
        ? facultadesVisibles
        : nivel === "FACULTAD"
          ? carrerasVisibles
          : avisosDeCarrera;

  const estadoLista = cargando || catalogo.cargando;
  const totalEstadisticas = nivel === "CAMPUS"
    ? `${catalogo.sedes.length} Sedes · ${contarComoTexto(avisosVisibles.length)} ${avisosVisibles.length === 1 ? "activo" : "activos"}`
    : nivel === "SEDE"
      ? `${facultadesVisibles.length} Facultades · ${contarComoTexto(avisosDeSede.length)}`
      : nivel === "FACULTAD"
        ? `${carrerasVisibles.length} Carreras · ${contarComoTexto(avisosDeFacultad.length)}`
        : `${contarComoTexto(avisosDeCarrera.length)} en este tablero`;

  return (
    <div className="campus3d-app">
      <Suspense fallback={<div className="campus3d-scene-loading" role="status">Preparando el campus 3D…</div>}>
        <Scene3D
          lightMode={!temaOscuro}
          level={nivel}
          boards={tableros}
          notices={avisosDeCarrera}
          career={carreraTablero}
          onSelect={seleccionarTablero}
          onOpenNotice={setAvisoAbierto}
          onHover={setTooltip}
          onError={(errorEscena) => setErrorEscena(errorEscena.message || "No se pudo iniciar la vista 3D.")}
        />
      </Suspense>

      <header className="campus3d-header">
        <div className="campus3d-glass campus3d-breadcrumbs">
          <button
            type="button"
            className="campus3d-icon-button"
            onClick={navegarAtras}
            disabled={nivel === "CAMPUS"}
            title="Volver al nivel anterior"
            aria-label="Volver al nivel anterior"
          >←</button>
          <div className="campus3d-breadcrumb-items">
            <button type="button" className={nivel === "CAMPUS" ? "activo" : ""} onClick={volverAlCampus}>
              Campus
            </button>
            {sede && <>
              <span aria-hidden="true">›</span>
              <button type="button" className={nivel === "SEDE" ? "activo" : ""} onClick={() => actualizarAlcance("SEDE", sede.id)}>
                {sede.nombre}
              </button>
            </>}
            {facultad && <>
              <span aria-hidden="true">›</span>
              <button type="button" className={nivel === "FACULTAD" ? "activo" : ""} onClick={() => actualizarAlcance("FACULTAD", sedeId, facultad.id)}>
                {facultad.nombre}
              </button>
            </>}
            {carrera && <>
              <span aria-hidden="true">›</span>
              <span className="activo">{carrera.nombre}</span>
            </>}
          </div>
        </div>

        <div className="campus3d-header-controls">
          <label className="campus3d-glass campus3d-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Buscar aviso o carrera…"
              aria-label="Buscar aviso o carrera"
              value={filtros.q}
              onChange={cambiarBusqueda}
            />
            {filtros.q && (
              <button type="button" onClick={() => setFiltros((actuales) => ({ ...actuales, q: "" }))} aria-label="Limpiar búsqueda">×</button>
            )}
          </label>
          <button type="button" className="campus3d-glass campus3d-action" onClick={() => window.dispatchEvent(new Event("campus3d-reset-camera"))}>
            <span aria-hidden="true">⟳</span>
            <span className="campus3d-action-label">Vista General</span>
          </button>
          <button
            type="button"
            className="campus3d-glass campus3d-action"
            onClick={() => setPanelAbierto((abierto) => !abierto)}
            aria-pressed={panelAbierto}
            aria-label={panelAbierto ? "Ocultar panel" : "Mostrar panel"}
          >
            <span aria-hidden="true">▤</span>
            <span className="campus3d-action-label">Panel</span>
          </button>
          <button
            type="button"
            className="campus3d-glass campus3d-action campus3d-theme-toggle"
            onClick={() => setTema(temaOscuro ? "claro" : "oscuro")}
            title={etiquetaTema}
            aria-label={etiquetaTema}
            aria-pressed={temaOscuro}
          >
            <span aria-hidden="true">{temaOscuro ? "☀" : "☾"}</span>
            <span className="campus3d-action-label">{etiquetaTema}</span>
          </button>
          <Link className="campus3d-glass campus3d-action campus3d-salir" to="/tablero">Salir de 3D</Link>
        </div>
      </header>

      {panelAbierto && (
        <aside className="campus3d-sidebar" aria-label="Navegación del campus y avisos">
          <div className="campus3d-sidebar-heading">
            <div>
              <span className="campus3d-level">{ETIQUETAS_NIVEL[nivel]}</span>
              <h1>{buscar && nivel !== "CARRERA" ? `Resultados para "${filtros.q}"` : nombreNivel}</h1>
              <p>{buscar && nivel !== "CARRERA" ? "Comunicados encontrados en todo el campus." : descripcionNivel}</p>
            </div>
            <button type="button" className="campus3d-cerrar-panel" onClick={() => setPanelAbierto(false)} aria-label="Cerrar panel">×</button>
          </div>

          <div className="campus3d-categorias" role="group" aria-label="Filtrar por categoría">
            <button type="button" className={!filtros.categoria_id && !soloUrgentes ? "activa" : ""} onClick={() => seleccionarCategoria("")}>Todos</button>
            {catalogo.categorias.filter((categoria) => categoria.nombre.toLocaleLowerCase("es") !== "urgente").map((categoria) => (
              <button
                type="button"
                key={categoria.id}
                className={!soloUrgentes && filtros.categoria_id === categoria.id ? "activa" : ""}
                onClick={() => seleccionarCategoria(categoria.id)}
              >{categoria.nombre}</button>
            ))}
            <button type="button" className={soloUrgentes ? "activa" : ""} onClick={seleccionarUrgentes}>Urgente</button>
          </div>

          {errorEscena && (
            <div className="campus3d-error" role="alert">
              <strong>Vista 3D no disponible</strong>
              <span>{errorEscena}</span>
              <Link to="/tablero">Abrir el tablero habitual</Link>
            </div>
          )}
          {catalogo.error && <p className="campus3d-inline-error" role="alert">{catalogo.error}</p>}
          {error && (
            <div className="campus3d-inline-error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={recargarEscena}>Reintentar</button>
            </div>
          )}

          <div className="campus3d-list">
            {estadoLista ? (
              <div className="campus3d-empty" role="status">Cargando campus y avisos…</div>
            ) : buscar && nivel !== "CARRERA" ? (
              resultadosBusqueda.length
                ? resultadosBusqueda.map((aviso) => {
                  const carreraAviso = carrerasPorId.get(aviso.carrera_id);
                  return (
                    <button className="campus3d-list-card campus3d-notice-row" type="button" key={aviso.id} onClick={() => saltarAAviso(aviso)}>
                      {aviso.imagen_url && <img className="campus3d-notice-thumb" src={aviso.imagen_url} alt="" loading="lazy" />}
                      <span className="campus3d-category-label">{aviso.categoria?.nombre || "Aviso"}</span>
                      <span className="campus3d-card-title">{aviso.titulo}</span>
                      <span className="campus3d-card-meta">{aviso.sede || "Toda la universidad"} · {carreraAviso?.nombre || aviso.carrera || aviso.facultad || "Aviso general"}</span>
                    </button>
                  );
                })
                : <div className="campus3d-empty">Sin coincidencias. Prueba con otro término.</div>
            ) : nivel === "CAMPUS" ? (
              catalogo.sedes.length
                ? catalogo.sedes.map((item, index) => {
                  const total = avisosEnAlcance(avisosVisibles, item.id).length;
                  const carreras = new Set(item.carrera_ids || []);
                  const facultadesCount = catalogo.facultades.filter((fac) =>
                    fac.carreras.some((car) => carreras.has(car.id))).length;
                  return (
                    <button className="campus3d-list-card" type="button" key={item.id} onClick={() => actualizarAlcance("SEDE", item.id)}>
                      <span className="campus3d-card-kicker">CAMPUS-{String(index + 1).padStart(2, "0")}</span>
                      <span className="campus3d-card-title">{item.nombre}</span>
                      <span className="campus3d-card-meta">{facultadesCount} Facultades · {contarComoTexto(total)}</span>
                    </button>
                  );
                })
                : <div className="campus3d-empty">No hay sedes disponibles.</div>
            ) : nivel === "SEDE" ? (
              facultadesVisibles.length
                ? facultadesVisibles.map((item) => (
                  <button className="campus3d-list-card" type="button" key={item.id} onClick={() => actualizarAlcance("FACULTAD", sedeId, item.id)}>
                    <span className="campus3d-card-kicker">FACULTAD</span>
                    <span className="campus3d-card-title">{item.nombre}</span>
                    <span className="campus3d-card-meta">{item.carreras.filter((car) => !sede || carrerasSede.has(car.id)).length} carreras · {contarComoTexto(avisosEnAlcance(avisosVisibles, sedeId, item.id).length)}</span>
                  </button>
                ))
                : <div className="campus3d-empty">Esta sede no tiene facultades para mostrar.</div>
            ) : nivel === "FACULTAD" ? (
              carrerasVisibles.length
                ? carrerasVisibles.map((item) => (
                  <button className="campus3d-list-card" type="button" key={item.id} onClick={() => actualizarAlcance("CARRERA", sedeId, facultadId, item.id)}>
                    <span className="campus3d-card-kicker">CARRERA</span>
                    <span className="campus3d-card-title">{item.nombre}</span>
                    <span className="campus3d-card-meta">{contarComoTexto(avisosEnAlcance(avisosVisibles, sedeId, facultadId, item.id).length)}</span>
                  </button>
                ))
                : <div className="campus3d-empty">Esta facultad no tiene carreras para mostrar.</div>
            ) : (
              avisosDeCarrera.length
                ? avisosDeCarrera.map((aviso) => (
                  <button className="campus3d-list-card campus3d-notice-row" type="button" key={aviso.id} onClick={() => setAvisoAbierto(aviso)}>
                    {aviso.imagen_url && <img className="campus3d-notice-thumb" src={aviso.imagen_url} alt="" loading="lazy" />}
                    <span className="campus3d-card-topline">
                      <span className="campus3d-category-label">{aviso.categoria?.nombre || "Aviso"}</span>
                      <span>{new Date(aviso.fecha_publicacion || aviso.creado_en).toLocaleDateString("es-BO", { day: "numeric", month: "short" })}</span>
                    </span>
                    <span className="campus3d-card-title">{aviso.titulo}</span>
                    <span className="campus3d-card-description">{aviso.resumen || aviso.contenido}</span>
                    <span className="campus3d-card-meta">{aviso.autor || "Comunicado oficial"} · Leer más →</span>
                  </button>
                ))
                : <div className="campus3d-empty">No hay avisos para esta categoría o búsqueda.</div>
            )}
          </div>

          {hayMas && (
            <div className="campus3d-pagination">
              <button type="button" onClick={cargarMas} disabled={cargandoMas}>
                {cargandoMas ? "Cargando avisos…" : "Cargar más avisos"}
              </button>
            </div>
          )}
          {nivel === "CARRERA" && puedePublicar && (
            <div className="campus3d-sidebar-footer">
              <button type="button" onClick={() => setPublicarAbierto(true)}>＋ Publicar aviso en este tablero</button>
            </div>
          )}
        </aside>
      )}

      <footer className="campus3d-footer">
        <div className="campus3d-glass campus3d-help">
          <span><b>↗</b> Clic en tablero o aviso 3D para explorar</span>
          <span className="campus3d-help-separator">|</span>
          <span><b>✥</b> Arrastra para orbitar · Rueda para zoom</span>
        </div>
        <div className="campus3d-glass campus3d-stats">
          <span className="campus3d-status-dot" />
          <span>{totalEstadisticas}</span>
        </div>
      </footer>

      {tooltip && (
        <div className="campus3d-tooltip" style={{ left: `${Math.min(window.innerWidth - 300, tooltip.x + 16)}px`, top: `${Math.min(window.innerHeight - 110, tooltip.y + 16)}px` }}>
          <span className="campus3d-tooltip-kicker" style={{ color: tooltip.data.color }}>{tooltip.data.kicker}</span>
          <strong>{tooltip.data.title}</strong>
          <span>{tooltip.data.subtitle}</span>
        </div>
      )}

      {avisoAbierto && (
        <Detalle
          a={avisoAbierto}
          onClose={() => setAvisoAbierto(null)}
          onFav={alternarFavorito}
        />
      )}
      {publicarAbierto && (
        <PublicarModal
          onClose={() => setPublicarAbierto(false)}
          onGuardado={(aviso) => {
            setItems((actuales) => [aviso, ...actuales.filter((item) => item.id !== aviso.id)]);
            setPublicarAbierto(false);
            recargar();
          }}
        />
      )}
      {!cargando && !catalogo.cargando && contenidoLista.length === 0 && items.length === 0 && !error && !errorEscena && (
        <div className="campus3d-escena-vacia" role="status">No hay datos para representar en esta vista. Ajusta la búsqueda o los filtros.</div>
      )}
    </div>
  );
}
