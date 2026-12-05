import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import { carrerasEn, facultadesEn, useCatalogo } from "../lib/catalogo.js";
import { colorFacultad } from "../lib/colores.js";
import useAvisos from "../hooks/useAvisos.js";
import useBoard from "../hooks/useBoard.js";
import { acomodar, ALTO_TABLERO, ANCHO_TABLERO, rotacionDe, zonasPorFacultad } from "../lib/layout.js";
import Filtros from "../components/Filtros.jsx";
import Nota from "../components/Nota.jsx";
import Detalle from "../components/Detalle.jsx";
import PublicarModal from "../components/PublicarModal.jsx";
import { EsqueletoTablero } from "../components/Esqueletos.jsx";
import { avisoVisibleEnAlcance } from "../lib/alcance.js";

const TAM_MINIMAPA = { ancho: 176, alto: 112 };
const TAM_LOTE = 10;

const variablesColor = (facultadId) => {
  const { claro, oscuro } = colorFacultad(facultadId);
  return { "--facultad-clara": claro, "--facultad-oscura": oscuro };
};

function progresoInicial() {
  return { guardando: false, procesados: 0, total: 0, fallidos: 0 };
}

export default function Tablero() {
  const { usuario, loginAbierto } = useAuth();
  const toast = useToast();
  const catalogo = useCatalogo();
  const {
    filtros, setFiltros, items, setItems, cargando, error, setError, alternarFav,
    recargar,
  } = useAvisos("todos");
  const alcance = JSON.stringify([filtros.sede_id, filtros.facultad_id, filtros.carrera_id]);
  const { viewportRef, vista, moviendo, zoom, encajar, reiniciar, moverCamara, propsViewport } = useBoard(alcance);
  const [abierto, setAbierto] = useState(null);
  const [editando, setEditando] = useState(null);
  const [menuAbierto, setMenuAbierto] = useState(true);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const [progreso, setProgreso] = useState(progresoInicial);
  const itemsTablero = useMemo(
    () => items.filter((anuncio) => avisoVisibleEnAlcance(anuncio, {
      sedeId: filtros.sede_id,
      facultadId: filtros.facultad_id,
      carreraId: filtros.carrera_id,
    })),
    [items, filtros.sede_id, filtros.facultad_id, filtros.carrera_id],
  );
  const posiciones = useMemo(() => acomodar(itemsTablero), [itemsTablero]);
  const zonas = useMemo(() => zonasPorFacultad(itemsTablero, posiciones), [itemsTablero, posiciones]);
  const seleccionado = itemsTablero.find((x) => x.id === abierto);

  const sede = catalogo.sedes.find((x) => x.id === filtros.sede_id);
  const facultad = catalogo.facultades.find((x) => x.id === filtros.facultad_id)
    || catalogo.facultades.find((x) => x.carreras.some((c) => c.id === filtros.carrera_id));
  const carrera = facultad?.carreras.find((x) => x.id === filtros.carrera_id);
  const facultadesDisponibles = facultadesEn(catalogo, filtros.sede_id);
  const carrerasDisponibles = carrerasEn(catalogo, filtros.sede_id, filtros.facultad_id || facultad?.id);
  const nivelExplorador = carrera ? "CARRERA" : facultad ? "FACULTAD" : sede ? "SEDE" : "UNIVERSIDAD";
  const pasosExplorador = [
    { nombre: "Universidad", alSeleccionar: () => establecerAlcance() },
    ...(sede ? [{ nombre: sede.nombre, alSeleccionar: () => establecerAlcance(sede.id) }] : []),
    ...(facultad ? [{
      nombre: facultad.nombre,
      alSeleccionar: () => establecerAlcance(sede?.id || "", facultad.id),
    }] : []),
    ...(carrera ? [{
      nombre: carrera.nombre,
      alSeleccionar: () => establecerAlcance(sede?.id || "", facultad.id, carrera.id),
    }] : []),
  ];
  const tituloExplorador = nivelExplorador === "UNIVERSIDAD"
    ? "Selecciona una sede"
    : nivelExplorador === "SEDE"
      ? `Facultades de ${sede.nombre}`
      : nivelExplorador === "FACULTAD"
        ? `Carreras de ${facultad.nombre}`
        : "Tablero de carrera";
  const descripcionExplorador = nivelExplorador === "UNIVERSIDAD"
    ? "Elige una sede para explorar sus facultades y carreras."
    : nivelExplorador === "SEDE"
      ? "Selecciona una facultad para ver las carreras disponibles."
      : nivelExplorador === "FACULTAD"
        ? "Selecciona una carrera para abrir su tablero de avisos."
        : "Estás viendo los avisos correspondientes a esta carrera.";
  const facultadId = facultad?.id || filtros.facultad_id || null;
  const titulo = carrera
    ? ["Tablero", carrera.nombre, sede?.nombre].filter(Boolean).join(" · ")
    : facultad
      ? ["Tablero", facultad.nombre, sede?.nombre].filter(Boolean).join(" · ")
      : sede
        ? `Tablero · ${sede.nombre}`
        : "Tablero · Toda la universidad";
  const esTodo = !filtros.sede_id && !filtros.facultad_id && !filtros.carrera_id;
  const acentoTablero = variablesColor(facultadId);
  const administrador = usuario?.rol === "administrador";
  const puede = (a) =>
    !!usuario && (administrador || (usuario.rol === "publicador" && a.usuario_id === usuario.id));
  const hayMovibles = !progreso.guardando && itemsTablero.some(puede);

  useEffect(() => { if (error) toast.error(error); }, [error, toast]);
  useEffect(() => setProgreso(progresoInicial()), [alcance, filtros.q, filtros.categoria_id]);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const cerrarConEscape = (evento) => {
      if (evento.key === "Escape") setMenuAbierto(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [menuAbierto]);

  useEffect(() => {
    const teclado = (evento) => {
      if (loginAbierto || seleccionado || evento.altKey || evento.ctrlKey || evento.metaKey) return;
      if (evento.target instanceof Element && evento.target.closest("input, select, textarea, [contenteditable='true'], button, a")) return;
      if (evento.key === "+" || evento.key === "=") {
        evento.preventDefault();
        zoom(0.1);
      } else if (evento.key === "-") {
        evento.preventDefault();
        zoom(-0.1);
      } else if (evento.key === "0") {
        evento.preventDefault();
        reiniciar();
      }
    };
    window.addEventListener("keydown", teclado);
    return () => window.removeEventListener("keydown", teclado);
  }, [loginAbierto, seleccionado, zoom, reiniciar]);

  useEffect(() => {
    const cambio = () => setPantallaCompleta(document.fullscreenElement === viewportRef.current);
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
  }, [viewportRef]);

  async function cambiarPantallaCompleta() {
    const elemento = viewportRef.current;
    if (!elemento) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (elemento.requestFullscreen) await elemento.requestFullscreen();
      else toast.error("Tu navegador no permite la pantalla completa.");
    } catch (e) {
      toast.error(e.message || "No se pudo activar la pantalla completa.");
    }
  }

  function centrarMinimapa(evento) {
    const rect = evento.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (evento.clientX - rect.left) / rect.width)) * ANCHO_TABLERO;
    const y = Math.max(0, Math.min(1, (evento.clientY - rect.top) / rect.height)) * ALTO_TABLERO;
    moverCamara(x, y);
  }

  function moverMinimapaTeclado(evento) {
    const actualX = (viewportRef.current?.clientWidth / 2 - vista.x) / vista.escala;
    const actualY = (viewportRef.current?.clientHeight / 2 - vista.y) / vista.escala;
    const paso = 180;
    const pasos = {
      ArrowLeft: [-paso, 0],
      ArrowRight: [paso, 0],
      ArrowUp: [0, -paso],
      ArrowDown: [0, paso],
    };
    if (pasos[evento.key]) {
      evento.preventDefault();
      moverCamara(actualX + pasos[evento.key][0], actualY + pasos[evento.key][1]);
    } else if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      moverCamara(ANCHO_TABLERO / 2, ALTO_TABLERO / 2);
    }
  }

  function limpiarFiltros() {
    setFiltros({ q: "", sede_id: "", facultad_id: "", carrera_id: "", categoria_id: "" });
  }

  function establecerAlcance(sedeId = "", facultadId = "", carreraId = "") {
    setFiltros((actuales) => ({
      ...actuales,
      sede_id: sedeId,
      facultad_id: facultadId,
      carrera_id: carreraId,
    }));
  }

  async function soltar(a, p) {
    const zMax = Math.min(100000, Math.max(1, ...itemsTablero.map((i) => i.z_index || 1)) + 1);
    const cambios = { pos_x: p.x, pos_y: p.y, rotacion: rotacionDe(a), z_index: zMax };
    const previo = { pos_x: a.pos_x, pos_y: a.pos_y, rotacion: a.rotacion, z_index: a.z_index };
    const aplicar = (c) => setItems((l) => l.map((x) => (x.id === a.id ? { ...x, ...c } : x)));
    aplicar(cambios);
    try {
      await api.actualizarAnuncio(a.id, cambios);
    } catch (e) {
      aplicar(previo);
      setError(e.message);
    }
  }

  async function guardarAcomodo() {
    const cambios = itemsTablero.flatMap((anuncio) => {
      const posicion = posiciones.get(anuncio.id);
      if (!posicion) return [];
      const rotacion = rotacionDe(anuncio);
      if (
        anuncio.pos_x != null && anuncio.pos_y != null &&
        Number(anuncio.pos_x) === posicion.x && Number(anuncio.pos_y) === posicion.y &&
        Number(anuncio.rotacion || 0) === rotacion
      ) return [];
      return [{ anuncio, datos: { pos_x: posicion.x, pos_y: posicion.y, rotacion } }];
    });

    if (!cambios.length) {
      toast.exito("El acomodo visible ya está guardado.");
      return;
    }

    setProgreso({ guardando: true, procesados: 0, total: cambios.length, fallidos: 0 });
    const fallas = [];
    for (let inicio = 0; inicio < cambios.length; inicio += TAM_LOTE) {
      const lote = cambios.slice(inicio, inicio + TAM_LOTE);
      const resultados = await Promise.allSettled(
        lote.map(({ anuncio, datos }) => api.actualizarAnuncio(anuncio.id, datos))
      );
      const guardados = [];
      resultados.forEach((resultado, indice) => {
        if (resultado.status === "fulfilled") guardados.push(lote[indice]);
        else fallas.push(resultado.reason);
      });
      if (guardados.length) {
        const guardadosPorId = new Map(guardados.map((cambio) => [cambio.anuncio.id, cambio]));
        setItems((actuales) => actuales.map((anuncio) => {
          const guardado = guardadosPorId.get(anuncio.id);
          return guardado ? { ...anuncio, ...guardado.datos } : anuncio;
        }));
      }
      setProgreso({
        guardando: true,
        procesados: Math.min(inicio + lote.length, cambios.length),
        total: cambios.length,
        fallidos: fallas.length,
      });
    }
    setProgreso({ guardando: false, procesados: cambios.length, total: cambios.length, fallidos: fallas.length });
    if (fallas.length) {
      const mensaje = fallas[0]?.message || "Error del servidor";
      toast.error(`No se guardaron ${fallas.length} posiciones. ${mensaje}`);
    } else {
      toast.exito(`Se guardó el acomodo de ${cambios.length} avisos.`);
    }
  }

  const rect = viewportRef.current?.getBoundingClientRect();
  const mundoVisibleX = rect ? rect.width / vista.escala : 0;
  const mundoVisibleY = rect ? rect.height / vista.escala : 0;
  const vistaX = Math.max(0, Math.min(TAM_MINIMAPA.ancho, (-vista.x / vista.escala / ANCHO_TABLERO) * TAM_MINIMAPA.ancho));
  const vistaY = Math.max(0, Math.min(TAM_MINIMAPA.alto, (-vista.y / vista.escala / ALTO_TABLERO) * TAM_MINIMAPA.alto));
  const vistaAncho = Math.min(TAM_MINIMAPA.ancho - vistaX, (mundoVisibleX / ANCHO_TABLERO) * TAM_MINIMAPA.ancho);
  const vistaAlto = Math.min(TAM_MINIMAPA.alto - vistaY, (mundoVisibleY / ALTO_TABLERO) * TAM_MINIMAPA.alto);

  return (
    <>
      <header className="hero tablero-cabecera" style={acentoTablero}>
        <div>
          <h1>{titulo}</h1>
          <p>{cargando ? "Cargando avisos…" : `${itemsTablero.length} ${itemsTablero.length === 1 ? "aviso" : "avisos"} en este tablero.`}</p>
        </div>
        <div className="tablero-cabecera-acciones">
          <button
            type="button"
            className="btn ghost tablero-menu-toggle"
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
          >
            {menuAbierto ? "× Cerrar menú" : "☰ Filtros y navegación"}
          </button>
          {administrador && (
            <button className="btn tablero-guardar" onClick={guardarAcomodo} disabled={progreso.guardando || items.length === 0}>
              {progreso.guardando ? `Guardando ${progreso.procesados} de ${progreso.total}…` : "Guardar acomodo"}
            </button>
          )}
        </div>
      </header>
      {progreso.total > 0 && (
        <div className={`progreso-acomodo ${progreso.fallidos ? "error" : ""}`} role="status" aria-live="polite">
          <p>
            {progreso.guardando
              ? `Guardando posiciones: ${progreso.procesados} de ${progreso.total}.`
              : progreso.fallidos
                ? `Se guardaron ${progreso.procesados - progreso.fallidos} de ${progreso.total}; ${progreso.fallidos} fallaron.`
                : `Acomodo guardado: ${progreso.procesados} avisos.`}
          </p>
          {progreso.guardando && <progress max={progreso.total} value={progreso.procesados}> {progreso.procesados} de {progreso.total} </progress>}
        </div>
      )}
      <div className="tablero-layout">
        {menuAbierto && (
          <button
            type="button"
            className="tablero-menu-backdrop"
            aria-label="Cerrar menú de filtros"
            onClick={() => setMenuAbierto(false)}
          />
        )}
        <aside
          className={`tablero-menu-flotante ${menuAbierto ? "abierto" : "cerrado"}`}
          aria-label="Filtros y navegación del tablero"
        >
            <div className="tablero-menu-cabecera">
              <div>
                <span>EXPLORAR AVISOS</span>
                <h2>Filtros y navegación</h2>
              </div>
              <button
                type="button"
                className="tablero-menu-cerrar"
                aria-label="Cerrar menú"
                onClick={() => setMenuAbierto(false)}
              >×</button>
            </div>
            <div className="tablero-menu-contenido">
              <section className="tablero-explorador" aria-labelledby="tablero-explorador-titulo">
                <nav className="tablero-ruta" aria-label="Ruta de exploración del tablero">
                  {pasosExplorador.map((paso, indice) => (
                    <span className="tablero-ruta-paso" key={`${paso.nombre}-${indice}`}>
                      {indice > 0 && <span aria-hidden="true">›</span>}
                      {indice === pasosExplorador.length - 1
                        ? <span aria-current="page">{paso.nombre}</span>
                        : <button type="button" onClick={paso.alSeleccionar} disabled={progreso.guardando}>{paso.nombre}</button>}
                    </span>
                  ))}
                </nav>
                <div className="tablero-explorador-cabecera">
                  <div>
                    <h2 id="tablero-explorador-titulo">{tituloExplorador}</h2>
                    <p>{descripcionExplorador}</p>
                  </div>
                  <span className="tablero-paso">Paso {
                    nivelExplorador === "UNIVERSIDAD" ? "1" : nivelExplorador === "SEDE" ? "2" : nivelExplorador === "FACULTAD" ? "3" : "4"
                  } de 4</span>
                </div>
                {catalogo.error ? (
                  <p className="tablero-explorador-estado" role="alert">No se pudo cargar el catálogo: {catalogo.error}</p>
                ) : catalogo.cargando ? (
                  <p className="tablero-explorador-estado" role="status">Cargando sedes, facultades y carreras…</p>
                ) : nivelExplorador === "UNIVERSIDAD" ? (
                  <div className="tablero-opciones" role="group" aria-label="Sedes universitarias">
                    {catalogo.sedes.map((item) => (
                      <button
                        className="tablero-opcion"
                        key={item.id}
                        type="button"
                        onClick={() => establecerAlcance(item.id)}
                        disabled={progreso.guardando}
                      >
                        <span>Sede universitaria</span>
                        <strong>{item.nombre}</strong>
                        <small>{facultadesEn(catalogo, item.id).length} facultades disponibles</small>
                      </button>
                    ))}
                  </div>
                ) : nivelExplorador === "SEDE" ? (
                  <div className="tablero-opciones" role="group" aria-label={`Facultades de ${sede.nombre}`}>
                    {facultadesDisponibles.map((item) => (
                      <button
                        className="tablero-opcion"
                        key={item.id}
                        type="button"
                        onClick={() => establecerAlcance(sede.id, item.id)}
                        disabled={progreso.guardando}
                      >
                        <span>Facultad</span>
                        <strong>{item.nombre}</strong>
                        <small>{carrerasEn(catalogo, sede.id, item.id).length} carreras disponibles</small>
                      </button>
                    ))}
                  </div>
                ) : nivelExplorador === "FACULTAD" ? (
                  <div className="tablero-opciones" role="group" aria-label={`Carreras de ${facultad.nombre}`}>
                    {carrerasDisponibles.map((item) => (
                      <button
                        className="tablero-opcion"
                        key={item.id}
                        type="button"
                        onClick={() => establecerAlcance(sede?.id || "", facultad.id, item.id)}
                        disabled={progreso.guardando}
                      >
                        <span>Carrera</span>
                        <strong>{item.nombre}</strong>
                        <small>Abrir tablero de avisos</small>
                      </button>
                    ))}
                  </div>
                ) : null}
              </section>
              <Filtros filtros={filtros} setFiltros={setFiltros} disabled={progreso.guardando} mostrarAlcance={false} />
            </div>
        </aside>
        <section className="tablero-area" aria-label="Tablero de avisos">
      {error && (
        <div className="error-panel" role="alert">
          <p>{error}</p>
          <button type="button" className="btn ghost chico" onClick={recargar}>Volver a intentar</button>
        </div>
      )}
      <div ref={viewportRef} className={`board-viewport ${moviendo ? "moviendo" : ""}`} style={acentoTablero} {...propsViewport}>
        <div className="board" style={{ width: ANCHO_TABLERO, height: ALTO_TABLERO, transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})` }}>
          {esTodo && zonas.map((zona, indice) => (
            <div
              className="board-zone"
              key={`${zona.facultadId || zona.nombre}-${indice}`}
              style={{
                ...variablesColor(zona.facultadId),
                left: zona.x,
                top: zona.y,
                width: zona.ancho,
                height: zona.alto,
              }}
            >
              <span>{zona.nombre}</span>
            </div>
          ))}
          {itemsTablero.map((a) => (
            <Nota
              key={a.id}
              a={a}
              pos={posiciones.get(a.id)}
              escala={vista.escala}
              puedeMover={puede(a) && !progreso.guardando}
              onAbrir={(x) => setAbierto(x.id)}
              onFav={alternarFav}
              onSoltar={soltar}
            />
          ))}
        </div>
        {cargando && <EsqueletoTablero />}
        {!cargando && itemsTablero.length === 0 && (
          <div className="board-msg">
            <span>{error ? "No se pudieron cargar los avisos." : "No hay avisos con esos filtros."}</span>
            {!error && Object.values(filtros).some(Boolean) && <button className="btn oro" onClick={limpiarFiltros}>Limpiar filtros</button>}
          </div>
        )}
        <div
          className="board-minimapa"
          role="button"
          tabIndex="0"
          aria-label="Minimapa. Usa las flechas para desplazarte y Enter para centrar."
          onClick={centrarMinimapa}
          onKeyDown={moverMinimapaTeclado}
          style={{ width: TAM_MINIMAPA.ancho, height: TAM_MINIMAPA.alto, ...acentoTablero }}
        >
          {itemsTablero.map((anuncio) => {
            const posicion = posiciones.get(anuncio.id);
            return posicion && (
              <span
                className="minimapa-aviso"
                key={anuncio.id}
                style={{
                  ...variablesColor(anuncio.facultad_id),
                  left: `${(posicion.x / ANCHO_TABLERO) * 100}%`,
                  top: `${(posicion.y / ALTO_TABLERO) * 100}%`,
                }}
              />
            );
          })}
          <span className="minimapa-vista" style={{ left: vistaX, top: vistaY, width: vistaAncho, height: vistaAlto }} />
        </div>
        <p className="board-hint">
          {hayMovibles ? "Arrastra tus notas para ordenarlas · " : ""}Rueda del ratón o pellizco para acercar
        </p>
        <div className="board-tools">
          <button onClick={() => zoom(-0.1)} aria-label="Alejar">−</button>
          <button onClick={() => zoom(0.1)} aria-label="Acercar">+</button>
          <button onClick={encajar}>Ver todo</button>
          <button onClick={reiniciar}>100%</button>
          <button onClick={cambiarPantallaCompleta}>{pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"}</button>
        </div>
      </div>
        </section>
      </div>
      {seleccionado && (
        <Detalle
          a={seleccionado}
          onClose={() => setAbierto(null)}
          onFav={alternarFav}
          onEdit={puede(seleccionado) ? () => {
            setAbierto(null);
            setEditando(seleccionado);
          } : undefined}
        />
      )}
      {editando && (
        <PublicarModal
          aviso={editando}
          onClose={() => setEditando(null)}
          onGuardado={(actualizado) => {
            setItems((actuales) => actuales.map((anuncio) =>
              anuncio.id === editando.id ? { ...anuncio, ...actualizado } : anuncio
            ));
            setEditando(null);
          }}
        />
      )}
    </>
  );
}
