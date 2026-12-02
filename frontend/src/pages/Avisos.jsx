import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import useAvisos from "../hooks/useAvisos.js";
import Filtros from "../components/Filtros.jsx";
import Tarjeta from "../components/Tarjeta.jsx";
import Detalle from "../components/Detalle.jsx";
import { EsqueletosLista } from "../components/Esqueletos.jsx";

export default function Avisos({ solo = "todos" }) {
  const { search } = useLocation();
  const { usuario, setLoginAbierto } = useAuth();
  const toast = useToast();
  const {
    filtros, setFiltros, items, cargando, error, alternarFav, cargandoSesion,
    hayMas, cargandoMas, cargarMas, recargar,
  } = useAvisos(solo);
  const [abierto, setAbierto] = useState(null);
  const [orden, setOrden] = useState("recientes");
  const esFavs = solo === "favoritos";
  const categoriaUrl = new URLSearchParams(search).get("categoria") || "";
  const seleccionado = items.find((x) => x.id === abierto);
  const ordenados = useMemo(() => {
    const importancia = { urgente: 3, importante: 2, normal: 1 };
    const fecha = (a) => Date.parse(a.fecha_publicacion || a.creado_en) || 0;
    return [...items].sort((a, b) => {
      if (orden === "importancia") {
        return (importancia[b.importancia] || 0) - (importancia[a.importancia] || 0) || fecha(b) - fecha(a);
      }
      if (orden === "vencimiento") {
        const vence = (a) => {
          const instante = Date.parse(a.fecha_vencimiento);
          return Number.isFinite(instante) && instante >= Date.now() ? instante : Number.POSITIVE_INFINITY;
        };
        return vence(a) - vence(b) || fecha(b) - fecha(a);
      }
      return fecha(b) - fecha(a);
    });
  }, [items, orden]);

  useEffect(() => { if (error) toast.error(error); }, [error, toast]);
  useEffect(() => {
    if (!esFavs) setFiltros((actuales) => ({ ...actuales, categoria_id: categoriaUrl }));
  }, [categoriaUrl, esFavs, setFiltros]);
  function limpiarFiltros() {
    setFiltros({ q: "", sede_id: "", facultad_id: "", carrera_id: "", categoria_id: "" });
  }

  async function fav(a) {
    const nuevo = await alternarFav(a);
    if (esFavs && nuevo === false) setAbierto(null);
  }

  if (esFavs && !usuario && !cargandoSesion)
    return (
      <div className="vacio">
        <h2>Tus favoritos</h2>
        <p>Ingresa para guardar avisos y encontrarlos aquí.</p>
        <button className="btn" onClick={() => setLoginAbierto(true)}>Ingresar</button>
      </div>
    );

  return (
    <div className={`avisos-layout ${esFavs ? "avisos-layout-favoritos" : ""}`}>
      {!esFavs && (
        <Filtros
          filtros={filtros}
          setFiltros={setFiltros}
          modo="sidebar"
          onLimpiar={limpiarFiltros}
        />
      )}
      <section className="avisos-results" aria-label={esFavs ? "Mis avisos favoritos" : "Avisos universitarios"}>
        <div className="avisos-results-heading">
          <div className="hero">
            <h1>{esFavs ? "Mis favoritos" : "Avisos universitarios"}</h1>
            <p>{esFavs ? "Los avisos que guardaste." : "Lo que pasa en tu carrera, tu facultad y toda la UDABOL."}</p>
          </div>
          {!esFavs && (
            <label className="ordenar-avisos">Ordenar por
              <select value={orden} onChange={(e) => setOrden(e.target.value)}>
                <option value="recientes">Más recientes</option>
                <option value="importancia">Importancia</option>
                <option value="vencimiento">Próximos a vencer</option>
              </select>
            </label>
          )}
        </div>
        {error && (
          <div className="error-panel" role="alert">
            <p>{error}</p>
            <button type="button" className="btn ghost chico" onClick={recargar}>Volver a intentar</button>
          </div>
        )}
        {!cargando && (!error || items.length > 0) && <p className="conteo-resultados" aria-live="polite">
          {hayMas
            ? `Mostrando ${items.length} avisos; hay más resultados.`
            : error
              ? `Mostrando ${items.length} avisos.`
              : `${items.length} ${items.length === 1 ? "aviso" : "avisos"} encontrados.`}
        </p>}
        {cargando ? (
          <EsqueletosLista />
        ) : items.length === 0 ? (
          error ? null : (
            <div className="vacio">
              <p>{esFavs ? "Aún no guardaste ningún aviso. Toca la estrella de cualquier tarjeta." : "No hay avisos con esos filtros."}</p>
              {esFavs
                ? <Link className="btn" to="/lista">Explorar avisos</Link>
                : <button className="btn" onClick={limpiarFiltros}>Limpiar filtros</button>}
            </div>
          )
        ) : (
          <>
            <div className="grid">{ordenados.map((a) => <Tarjeta key={a.id} a={a} onAbrir={(x) => setAbierto(x.id)} onFav={fav} />)}</div>
            {hayMas && (
              <div className="cargar-mas">
                <button className="btn" onClick={cargarMas} disabled={cargandoMas}>
                  {cargandoMas ? "Cargando avisos…" : `Cargar más avisos (${items.length} mostrados)`}
                </button>
              </div>
            )}
          </>
        )}
      </section>
      {seleccionado && <Detalle a={seleccionado} onClose={() => setAbierto(null)} onFav={fav} />}
    </div>
  );
}
