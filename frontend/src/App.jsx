import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header.jsx";
import AuthModal from "./components/AuthModal.jsx";
import EfectoEstacional from "./components/EfectoEstacional.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Avisos from "./pages/Avisos.jsx";
import MisAvisos from "./pages/MisAvisos.jsx";
import Admin from "./pages/Admin.jsx";
import Tablero from "./pages/Tablero.jsx";
import Cuenta from "./pages/Cuenta.jsx";
import Inicio from "./pages/Inicio.jsx";
import NoEncontrado from "./pages/NoEncontrado.jsx";
import { useAuth } from "./context/Auth.jsx";
import useTemporada from "./hooks/useTemporada.js";

const CLAVE_RECARGA_CHUNK = "uniavisos-recarga-vista3d";
const Vista3D = lazy(() => import("./pages/Vista3D.jsx").then(
  (modulo) => {
    sessionStorage.removeItem(CLAVE_RECARGA_CHUNK);
    return modulo;
  },
  (error) => {
    const falloDeCarga = error instanceof TypeError &&
      /dynamically imported module|module script|loading chunk/i.test(error.message);
    if (falloDeCarga && !sessionStorage.getItem(CLAVE_RECARGA_CHUNK)) {
      sessionStorage.setItem(CLAVE_RECARGA_CHUNK, "1");
      window.location.reload();
    }
    throw error;
  },
));

const TITULOS = {
  "/": "Inicio",
  "/lista": "Avisos",
  "/favoritos": "Mis favoritos",
  "/publicar": "Mis avisos",
  "/admin": "Administración",
  "/tablero": "Tablero",
  "/3d": "Vista 3D",
  "/cuenta": "Tu cuenta",
};

export default function App() {
  const { loginAbierto } = useAuth();
  const { pathname } = useLocation();
  const temporadaInfo = useTemporada();
  const [animacionActiva, setAnimacionActiva] = useState(true);
  const alternarAnimacion = () => setAnimacionActiva((activa) => !activa);
  useEffect(() => {
    document.title = `${TITULOS[pathname] || "Página no encontrada"} · UniAvisos UDABOL`;
  }, [pathname]);
  const contenido = (
    <ErrorBoundary key={pathname}>
      <Routes>
        <Route
          path="/"
          element={
            <Inicio
              temporadaInfo={temporadaInfo}
              animacionActiva={animacionActiva}
              alternarAnimacion={alternarAnimacion}
            />
          }
        />
        <Route path="/lista" element={<Avisos />} />
        <Route path="/favoritos" element={<Avisos solo="favoritos" />} />
        <Route path="/publicar" element={<MisAvisos />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/tablero" element={<Tablero />} />
        <Route path="/3d" element={
          <Suspense fallback={<div className="vista3d-route-loading" role="status">Cargando la vista 3D…</div>}>
            <Vista3D />
          </Suspense>
        } />
        <Route path="/cuenta" element={<Cuenta />} />
        <Route path="*" element={<NoEncontrado />} />
      </Routes>
    </ErrorBoundary>
  );
  return (
    <>
      <a className="salto" href="#contenido">Saltar al contenido principal</a>
      <EfectoEstacional
        temporada={temporadaInfo.temporada}
        celebracion={temporadaInfo.celebracion}
        animada={animacionActiva}
      />
      {pathname !== "/" && pathname !== "/3d" && (
        <Header
          temporadaInfo={temporadaInfo}
          animacionActiva={animacionActiva}
          alternarAnimacion={alternarAnimacion}
        />
      )}
      {pathname === "/" ? (
        <div id="contenido" tabIndex="-1">{contenido}</div>
      ) : (
        <main
          id="contenido"
          tabIndex="-1"
          className={pathname === "/3d" ? "vista3d-main" : `wrap ${pathname === "/tablero" ? "ancho" : ""}`}
        >{contenido}</main>
      )}
      {loginAbierto && <AuthModal />}
    </>
  );
}
