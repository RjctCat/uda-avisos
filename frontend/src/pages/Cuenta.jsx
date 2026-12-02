import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/Auth.jsx";
import CampoPassword from "../components/CampoPassword.jsx";
import { api } from "../lib/api.js";
import { useCatalogo, facultadesEn, carrerasEn } from "../lib/catalogo.js";
import { useToast } from "../context/Toast.jsx";

export default function Cuenta() {
  const {
    usuario, cargando, setLoginAbierto, actualizarPerfil, guardarPreferencias, preferencias, logout,
  } = useAuth();
  const { sedes, facultades: todasFacultades, cargando: cargandoCatalogo, error: errorCatalogo } = useCatalogo();
  const toast = useToast();
  const navigate = useNavigate();
  const [perfil, setPerfil] = useState({ nombre: "", correo: "", sede_id: "", facultad_id: "", carrera_id: "" });
  const [clave, setClave] = useState({ password_actual: "", password_nueva: "" });
  const [opciones, setOpciones] = useState(preferencias);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [guardandoClave, setGuardandoClave] = useState(false);
  const [guardandoOpciones, setGuardandoOpciones] = useState(false);
  const [errorPerfil, setErrorPerfil] = useState("");
  const [errorClave, setErrorClave] = useState("");
  const [errorOpciones, setErrorOpciones] = useState("");

  useEffect(() => {
    if (!usuario) return;
    setPerfil({
      nombre: usuario.nombre || "",
      correo: usuario.correo || "",
      sede_id: usuario.sede_id || "",
      facultad_id: usuario.facultad_id || "",
      carrera_id: usuario.carrera_id || "",
    });
  }, [usuario?.id]);

  useEffect(() => {
    setOpciones({
      ...preferencias,
      vista: preferencias.vista === "3d" ? "lista" : preferencias.vista,
    });
  }, [preferencias]);

  const catalogo = { sedes, facultades: todasFacultades };
  const facultades = facultadesEn(catalogo, perfil.sede_id);
  const carreras = carrerasEn(catalogo, perfil.sede_id, perfil.facultad_id);

  function cambiarPerfil(campo) {
    return (evento) => {
      const valor = evento.target.value;
      setPerfil((actual) => ({
        ...actual,
        [campo]: valor,
        ...(campo === "sede_id" && { facultad_id: "", carrera_id: "" }),
        ...(campo === "facultad_id" && { carrera_id: "" }),
      }));
    };
  }

  async function guardarPerfil(evento) {
    evento.preventDefault();
    setErrorPerfil("");
    setGuardandoPerfil(true);
    try {
      await actualizarPerfil({
        nombre: perfil.nombre.trim(),
        correo: perfil.correo.trim(),
        sede_id: perfil.sede_id || null,
        facultad_id: perfil.facultad_id || null,
        carrera_id: perfil.carrera_id || null,
      });
      toast.exito("Tus datos de cuenta se actualizaron.");
    } catch (error) {
      setErrorPerfil(error.message);
      toast.error(error.message);
    } finally {
      setGuardandoPerfil(false);
    }
  }

  async function cambiarClave(evento) {
    evento.preventDefault();
    setErrorClave("");
    setGuardandoClave(true);
    try {
      await api.cambiarPassword(usuario.id, clave);
      setClave({ password_actual: "", password_nueva: "" });
      toast.exito("Tu contraseña se cambió correctamente.");
    } catch (error) {
      setErrorClave(error.message);
      toast.error(error.message);
    } finally {
      setGuardandoClave(false);
    }
  }

  async function guardarOpciones(evento) {
    evento.preventDefault();
    setErrorOpciones("");
    setGuardandoOpciones(true);
    try {
      await guardarPreferencias(opciones);
      toast.exito("Tus preferencias se guardaron.");
    } catch (error) {
      setErrorOpciones(error.message);
      toast.error(error.message);
    } finally {
      setGuardandoOpciones(false);
    }
  }

  if (cargando) return <p className="suave" role="status">Cargando tu cuenta…</p>;
  if (!usuario) {
    return (
      <div className="vacio">
        <h1>Tu cuenta</h1>
        <p>Ingresa para consultar y actualizar tus datos.</p>
        <button className="btn" onClick={() => setLoginAbierto(true)}>Ingresar</button>
      </div>
    );
  }

  return (
    <>
      <div className="hero">
        <h1>Tu cuenta</h1>
        <p>Actualiza tus datos, tu alcance académico y tus preferencias.</p>
      </div>

      <div className="cuenta-layout">
        <section className="panel cuenta-panel cuenta-panel-datos" aria-labelledby="datos-cuenta">
          <h2 id="datos-cuenta">Datos y alcance académico</h2>
          {errorCatalogo && <p className="error" role="alert">No se pudo cargar el catálogo académico: {errorCatalogo}</p>}
          <form className="form cuenta-form-datos" onSubmit={guardarPerfil}>
            <label>Nombre completo
              <input value={perfil.nombre} onChange={cambiarPerfil("nombre")} required minLength={2} maxLength={150} autoComplete="name" />
            </label>
            <label>Correo
              <input type="email" value={perfil.correo} onChange={cambiarPerfil("correo")} required autoComplete="email" />
            </label>
            <div className="tres">
              <label>Sede
                <select value={perfil.sede_id} onChange={cambiarPerfil("sede_id")} disabled={cargandoCatalogo}>
                  <option value="">Sin definir</option>
                  {sedes.map((sede) => <option key={sede.id} value={sede.id}>{sede.nombre}</option>)}
                </select>
              </label>
              <label>Facultad
                <select value={perfil.facultad_id} onChange={cambiarPerfil("facultad_id")} disabled={cargandoCatalogo}>
                  <option value="">Sin definir</option>
                  {facultades.map((facultad) => <option key={facultad.id} value={facultad.id}>{facultad.nombre}</option>)}
                </select>
              </label>
              <label>Carrera
                <select value={perfil.carrera_id} onChange={cambiarPerfil("carrera_id")} disabled={cargandoCatalogo || !perfil.facultad_id}>
                  <option value="">Sin definir</option>
                  {carreras.map((carrera) => <option key={carrera.id} value={carrera.id}>{carrera.nombre}</option>)}
                </select>
              </label>
            </div>
            {errorPerfil && <p className="error" role="alert">{errorPerfil}</p>}
            <button className="btn" disabled={guardandoPerfil || cargandoCatalogo}>
              {guardandoPerfil ? "Guardando…" : "Guardar datos"}
            </button>
          </form>
        </section>

        <section className="panel cuenta-panel" aria-labelledby="cambiar-clave">
          <h2 id="cambiar-clave">Cambiar contraseña</h2>
          <form className="form" onSubmit={cambiarClave}>
            <CampoPassword
              label="Contraseña actual"
              value={clave.password_actual}
              onChange={(e) => setClave({ ...clave, password_actual: e.target.value })}
              required
              autoComplete="current-password"
            />
            <CampoPassword
              label="Nueva contraseña"
              value={clave.password_nueva}
              onChange={(e) => setClave({ ...clave, password_nueva: e.target.value })}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
            />
            {errorClave && <p className="error" role="alert">{errorClave}</p>}
            <button className="btn" disabled={guardandoClave}>{guardandoClave ? "Guardando…" : "Cambiar contraseña"}</button>
          </form>
        </section>

        <section className="panel cuenta-panel" aria-labelledby="preferencias-cuenta">
          <h2 id="preferencias-cuenta">Preferencias</h2>
          <form className="form cuenta-preferencias-form" onSubmit={guardarOpciones}>
            <div className="cuenta-preferencias-campos">
              <label>Tema
                <select value={opciones.tema} onChange={(e) => setOpciones({ ...opciones, tema: e.target.value })}>
                  <option value="auto">Automático</option><option value="claro">Claro</option><option value="oscuro">Oscuro</option>
                </select>
              </label>
              <label>Vista predeterminada
                <select value={opciones.vista} onChange={(e) => setOpciones({ ...opciones, vista: e.target.value })}>
                  <option value="lista">Lista</option><option value="tablero">Tablero</option>
                </select>
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={opciones.notificar_urgentes} onChange={(e) => setOpciones({ ...opciones, notificar_urgentes: e.target.checked })} />
              Avisarme sobre avisos urgentes
            </label>
            {errorOpciones && <p className="error" role="alert">{errorOpciones}</p>}
            <button className="btn" disabled={guardandoOpciones}>{guardandoOpciones ? "Guardando…" : "Guardar preferencias"}</button>
          </form>
        </section>
      </div>

      <div className="cuenta-salir">
        <button className="btn ghost peligro" onClick={() => { logout(); navigate("/", { replace: true }); }}>Cerrar sesión</button>
      </div>
    </>
  );
}
