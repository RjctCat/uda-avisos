import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";
import { ETIQUETAS_TEMPORADA } from "../lib/temporada.js";

export default function Header({ temporadaInfo, animacionActiva, alternarAnimacion }) {
  const { usuario, logout, setLoginAbierto, tema, setTema } = useAuth();
  const temaOscuro = tema === "oscuro" || (
    tema === "auto" &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const etiquetaTema = `Cambiar a tema ${temaOscuro ? "claro" : "oscuro"}`;
  const menuNavegacionRef = useRef(null);
  const { temporada, celebracion, siguiente, error } = temporadaInfo;
  const enlace = ({ isActive }) => (isActive ? "on" : "");
  const etiquetaTemporada = celebracion?.etiqueta || ETIQUETAS_TEMPORADA[temporada];
  const detalleTemporada = siguiente
    ? `Próximo cambio: ${siguiente.etiqueta}, ${siguiente.fecha}${siguiente.hora ? ` a las ${siguiente.hora}` : ""}.`
    : error || "Fechas estacionales calculadas para Bolivia.";
  const cerrarMenu = (evento) => {
    const menu = evento.currentTarget.closest("details");
    if (menu) menu.open = false;
  };
  useEffect(() => {
    const menu = menuNavegacionRef.current;
    if (!menu) return undefined;

    function cerrarAlInteractuarFuera(evento) {
      if (menu.open && !menu.contains(evento.target)) menu.open = false;
    }

    function cerrarConEscape(evento) {
      if (evento.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    }

    document.addEventListener("pointerdown", cerrarAlInteractuarFuera);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("pointerdown", cerrarAlInteractuarFuera);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, []);
  const enlacesNav = (
    <>
      <NavLink to="/" end className={enlace} onClick={cerrarMenu}>Inicio</NavLink>
      <NavLink to="/lista" className={enlace} onClick={cerrarMenu}>Lista</NavLink>
      <NavLink to="/tablero" className={enlace} onClick={cerrarMenu}>Tablero</NavLink>
      <NavLink to="/3d" className={enlace} onClick={cerrarMenu}>Vista 3D</NavLink>
      <NavLink to="/favoritos" className={enlace} onClick={cerrarMenu}>Favoritos</NavLink>
      {(usuario?.rol === "publicador" || usuario?.rol === "administrador") && <NavLink to="/publicar" className={enlace} onClick={cerrarMenu}>Publicar</NavLink>}
      {usuario?.rol === "administrador" && <NavLink to="/admin" className={enlace} onClick={cerrarMenu}>Administración</NavLink>}
    </>
  );
  return (
    <header className="top site-header">
      <div className="bar wrap">
        <NavLink to="/" className="brand" aria-label="UniAvisos UDABOL, inicio">
          <img src="/logo.svg" alt="" />
          <span>
            <b>UniAvisos</b>
            <small>Universidad de Aquino Bolivia</small>
          </span>
        </NavLink>
        <nav className="nav-principal" aria-label="Principal">{enlacesNav}</nav>
        <details className="menu-navegacion" ref={menuNavegacionRef}>
          <summary aria-label="Abrir menú de navegación">
            <span className="menu-navegacion-icono" aria-hidden="true">☰</span>
            <span>Menú</span>
          </summary>
          <nav aria-label="Principal">{enlacesNav}</nav>
        </details>
        <div className="acciones">
          <span className="temporada-etiqueta" title={detalleTemporada}>{etiquetaTemporada}</span>
          <button
            className="icono site-animation-control"
            onClick={alternarAnimacion}
            title={animacionActiva ? "Pausar animación estacional" : "Reanudar animación estacional"}
            aria-label={animacionActiva ? "Pausar animación estacional" : "Reanudar animación estacional"}
            aria-pressed={animacionActiva}
          >
            <span aria-hidden="true">{animacionActiva ? "Ⅱ" : "▶"}</span>
            <span className="site-animation-label">{animacionActiva ? "Pausar" : "Reanudar"}</span>
          </button>
          <button className="icono" onClick={() => setTema(temaOscuro ? "claro" : "oscuro")} title={etiquetaTema} aria-label={etiquetaTema} aria-pressed={temaOscuro}>
            {temaOscuro ? "☀" : "☾"}
          </button>
          {usuario ? (
            <details className="menu-usuario">
            <summary aria-label={`Menú de usuario: ${usuario.nombre}`}>{usuario.nombre.split(" ")[0]}</summary>
              <div className="menu-usuario-opciones">
                <NavLink to="/cuenta" onClick={cerrarMenu}>Cuenta</NavLink>
                {(usuario.rol === "publicador" || usuario.rol === "administrador") && (
                  <NavLink to="/publicar" onClick={cerrarMenu}>Mis avisos</NavLink>
                )}
                <button onClick={(e) => { cerrarMenu(e); logout(); }}>Salir</button>
              </div>
            </details>
          ) : (
            <button className="btn oro" onClick={() => setLoginAbierto(true)}>Ingresar</button>
          )}
        </div>
      </div>
    </header>
  );
}
