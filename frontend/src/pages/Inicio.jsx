import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";
import { api } from "../lib/api.js";
import { ETIQUETAS_TEMPORADA } from "../lib/temporada.js";
import "../styles/landing.css";

function fechaCorta(anuncio) {
  const fecha = new Date(anuncio.fecha_publicacion || anuncio.creado_en);
  if (!Number.isFinite(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short" }).format(fecha);
}

function resumen(anuncio) {
  const texto = anuncio.resumen || anuncio.contenido || "Conoce los detalles de este aviso.";
  return texto.length > 150 ? `${texto.slice(0, 147).trimEnd()}…` : texto;
}

function destino(anuncio) {
  return anuncio.carrera || anuncio.facultad || anuncio.sede || "Toda la universidad";
}

export default function Inicio({ temporadaInfo, animacionActiva, alternarAnimacion }) {
  const { usuario, cargando: cargandoSesion, setLoginAbierto, logout, tema, setTema } = useAuth();
  const { temporada, celebracion, siguiente, error: errorTemporada } = temporadaInfo;
  const [anuncios, setAnuncios] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargandoAvisos, setCargandoAvisos] = useState(true);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);
  const [errorAvisos, setErrorAvisos] = useState("");
  const [errorCategorias, setErrorCategorias] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargandoAvisos(true);
    setCargandoCategorias(true);
    setErrorAvisos("");
    setErrorCategorias("");

    api.anuncios({ limit: 9 }, controlador.signal)
      .then((datos) => {
        if (!Array.isArray(datos)) throw new Error("El servidor devolvió una lista de avisos no válida.");
        setAnuncios(datos);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setErrorAvisos(error.message);
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargandoAvisos(false);
      });

    api.categorias(controlador.signal)
      .then((datos) => {
        if (!Array.isArray(datos)) throw new Error("El servidor devolvió una lista de categorías no válida.");
        setCategorias(datos);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setErrorCategorias(error.message);
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargandoCategorias(false);
      });

    return () => controlador.abort();
  }, [intento]);

  const temaOscuro = tema === "oscuro" || (
    tema === "auto" &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const destacados = anuncios.slice(0, 3);
  const recientes = anuncios.slice(3, 9);
  const listaReciente = recientes.length ? recientes : anuncios.slice(0, 6);
  const etiquetaTemporada = celebracion?.etiqueta || ETIQUETAS_TEMPORADA[temporada];
  const detallesTemporada = siguiente
    ? `Próximo cambio: ${siguiente.etiqueta}, ${siguiente.fecha}${siguiente.hora ? ` a las ${siguiente.hora}` : ""}.`
    : errorTemporada || "Fechas estacionales calculadas para Bolivia.";

  function alternarTema() {
    setTema(temaOscuro ? "claro" : "oscuro");
  }

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link to="/" className="landing-brand" aria-label="UniAvisos, inicio">
            <img src="/logo.svg" alt="" />
            <span><b>UniAvisos</b><small>UDABOL · Comunidad universitaria</small></span>
          </Link>
          <nav className="landing-nav" aria-label="Secciones de inicio">
            <a href="#avisos">Avisos</a>
            <a href="#categorias">Categorías</a>
            <a href="#acerca">Acerca de UniAvisos</a>
          </nav>
          <div className="landing-actions">
            <div className="landing-season" title={detallesTemporada}>
              <span className="landing-season-label">{etiquetaTemporada}</span>
              <button
                type="button"
                className="landing-icon-button landing-animation-control"
                aria-label={animacionActiva ? "Pausar animación estacional" : "Reanudar animación estacional"}
                title={animacionActiva ? "Pausar animación estacional" : "Reanudar animación estacional"}
                aria-pressed={animacionActiva}
                onClick={alternarAnimacion}
              >
                <span aria-hidden="true">{animacionActiva ? "Ⅱ" : "▶"}</span>
                <span className="landing-animation-label">{animacionActiva ? "Pausar" : "Reanudar"}</span>
              </button>
            </div>
            <button
              type="button"
              className="landing-icon-button"
              aria-label={`Cambiar a tema ${temaOscuro ? "claro" : "oscuro"}`}
              onClick={alternarTema}
            >{temaOscuro ? "☀" : "☾"}</button>
            {cargandoSesion ? (
              <span className="landing-auth-loading" role="status">Cargando…</span>
            ) : usuario ? (
              <div className="landing-user-actions">
                <Link className="landing-account" to="/cuenta">{usuario.nombre.split(" ")[0]}</Link>
                <button type="button" className="landing-signout" onClick={logout}>Salir</button>
              </div>
            ) : (
              <button type="button" className="landing-login" onClick={() => setLoginAbierto(true)}>Ingresar</button>
            )}
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span aria-hidden="true" /> Un espacio para toda la comunidad</p>
            <h1>La información de tu universidad, <em>más cerca.</em></h1>
            <p className="landing-intro">
              Encuentra avisos, actividades y novedades de tu carrera, tu facultad y todas las sedes de la UDABOL.
            </p>
            <div className="landing-hero-actions">
              <Link className="landing-cta primary" to="/lista">Explorar avisos <span aria-hidden="true">→</span></Link>
              <Link className="landing-cta secondary" to="/tablero">Ver tablero</Link>
              <Link className="landing-cta text" to="/3d">Vista 3D</Link>
            </div>
            <div className="landing-season-note" aria-live="polite">
              <span className="landing-season-sun" aria-hidden="true">✦</span>
              <span>
                <b>{celebracion ? `Celebramos ${celebracion.nombre}` : `Temporada: ${ETIQUETAS_TEMPORADA[temporada]?.replace(/^\S+\s/, "")}`}</b>
                <small>{siguiente ? `El ${siguiente.fecha} comienza ${siguiente.etiqueta.replace(/^\S+\s/, "").toLowerCase()}.` : errorTemporada ? "Vista de temporada aproximada; las fechas oficiales no están disponibles." : detallesTemporada}</small>
              </span>
            </div>
          </div>

          <div className="landing-preview">
            <div className="landing-preview-heading">
              <div><span className="landing-overline">ACTUALIDAD UNIVERSITARIA</span><h2>Avisos destacados</h2></div>
              <Link to="/lista" aria-label="Ver todos los avisos">↗</Link>
            </div>
            {cargandoAvisos ? (
              <div className="landing-preview-state" role="status">Cargando avisos recientes…</div>
            ) : errorAvisos ? (
              <div className="landing-preview-state error" role="alert">
                <p>{errorAvisos}</p>
                <button type="button" onClick={() => setIntento((actual) => actual + 1)}>Intentar de nuevo</button>
              </div>
            ) : destacados.length ? (
              <div className="landing-feature-list">
                {destacados.map((anuncio, indice) => (
                  <Link to="/lista" className={`landing-feature-card feature-${indice + 1}`} key={anuncio.id}>
                    <span className="landing-feature-number">0{indice + 1}</span>
                    <span className="landing-feature-content">
                      <span className="landing-feature-category">{anuncio.categoria?.nombre || "Aviso universitario"}</span>
                      <strong>{anuncio.titulo}</strong>
                      <small>{destino(anuncio)}{fechaCorta(anuncio) ? ` · ${fechaCorta(anuncio)}` : ""}</small>
                    </span>
                    <span className="landing-feature-arrow" aria-hidden="true">↗</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="landing-preview-state">Aún no hay avisos publicados.</div>
            )}
            <div className="landing-preview-footer">
              <span><i aria-hidden="true" /> Información para todas las sedes</span>
              <Link to="/lista">Ver todos</Link>
            </div>
          </div>
        </section>

        <section className="landing-stats" aria-label="Explora UniAvisos">
          <div><strong>Una comunidad</strong><span>Información universitaria en un solo lugar</span></div>
          <div><strong>Todas las sedes</strong><span>Explora avisos según tu ubicación académica</span></div>
          <div><strong>Siempre al día</strong><span>Novedades y fechas importantes</span></div>
        </section>

        <section className="landing-section" id="avisos">
          <div className="landing-section-heading">
            <div><span className="landing-overline">LO QUE ESTÁ PASANDO</span><h2>Avisos recientes</h2></div>
            <Link className="landing-section-link" to="/lista">Ver todos los avisos <span aria-hidden="true">→</span></Link>
          </div>
          {cargandoAvisos ? (
            <div className="landing-loading-grid" role="status"><span /><span /><span /></div>
          ) : errorAvisos ? (
            <div className="landing-message" role="alert">
              <p>{errorAvisos}</p>
              <button type="button" className="landing-cta secondary" onClick={() => setIntento((actual) => actual + 1)}>Volver a intentar</button>
            </div>
          ) : listaReciente.length ? (
            <div className="landing-announcements">
              {listaReciente.map((anuncio) => (
                <Link to="/lista" className="landing-announcement-card" key={anuncio.id}>
                  <div className="landing-announcement-meta">
                    <span>{anuncio.categoria?.nombre || "Aviso"}</span>
                    <time>{fechaCorta(anuncio)}</time>
                  </div>
                  <h3>{anuncio.titulo}</h3>
                  <p>{resumen(anuncio)}</p>
                  <div className="landing-announcement-footer">
                    <span>{destino(anuncio)}</span>
                    <span aria-hidden="true">↗</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="landing-message">Todavía no hay avisos publicados. Vuelve pronto para ver novedades.</div>
          )}
        </section>

        <section className="landing-category-section" id="categorias">
          <div className="landing-section-heading">
            <div><span className="landing-overline">ENCUENTRA LO QUE BUSCAS</span><h2>Explora por categoría</h2></div>
            <Link className="landing-section-link" to="/lista">Ir al listado <span aria-hidden="true">→</span></Link>
          </div>
          {errorCategorias ? (
            <div className="landing-message" role="alert">
              <p>{errorCategorias}</p>
              <button type="button" className="landing-cta secondary" onClick={() => setIntento((actual) => actual + 1)}>Volver a intentar</button>
            </div>
          ) : cargandoCategorias ? (
            <div className="landing-loading-grid categories" role="status"><span /><span /><span /><span /></div>
          ) : categorias.length ? (
            <div className="landing-categories">
              {categorias.map((categoria, indice) => (
                <Link
                  to={`/lista?categoria=${encodeURIComponent(categoria.id)}`}
                  className={`landing-category category-${indice % 4}`}
                  key={categoria.id}
                >
                  <span className="landing-category-symbol" aria-hidden="true">{["✦", "◈", "⌁", "✳"][indice % 4]}</span>
                  <span><strong>{categoria.nombre}</strong><small>{categoria.descripcion || "Avisos y novedades de esta categoría."}</small></span>
                  <span className="landing-category-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="landing-message">Las categorías estarán disponibles próximamente.</div>
          )}
        </section>

        <section className="landing-board-callout" id="acerca">
          <div>
            <span className="landing-overline">ORGANIZA TU RECORRIDO</span>
            <h2>Todo lo que pasa en tu universidad, a tu manera.</h2>
            <p>Consulta los avisos como lista o explora los tableros organizados por sede, facultad y carrera.</p>
          </div>
          <div className="landing-board-actions">
            <NavLink className="landing-cta primary" to="/tablero">Abrir tablero 2D <span aria-hidden="true">→</span></NavLink>
            <NavLink className="landing-cta secondary" to="/3d">Explorar vista 3D</NavLink>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <Link to="/" className="landing-brand footer-brand">
            <img src="/logo.svg" alt="" />
            <span><b>UniAvisos</b><small>Universidad de Aquino Bolivia</small></span>
          </Link>
          <p>Un espacio para estar al día y conectar con tu comunidad universitaria.</p>
          <Link to="/lista">Consultar avisos <span aria-hidden="true">→</span></Link>
        </div>
      </footer>
    </div>
  );
}
