import { useState } from "react";
import Modal from "./Modal.jsx";
import CampoPassword from "./CampoPassword.jsx";
import { useAuth } from "../context/Auth.jsx";
import { carrerasEn, facultadesEn, useCatalogo } from "../lib/catalogo.js";

export default function AuthModal() {
  const { login, registrar, setLoginAbierto } = useAuth();
  const cat = useCatalogo();
  const [modo, setModo] = useState("login");
  const [f, setF] = useState({ nombre: "", correo: "", password: "", confirmarPassword: "", sede_id: "", facultad_id: "", carrera_id: "" });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const facultades = facultadesEn(cat, f.sede_id);
  const carreras = carrerasEn(cat, f.sede_id, f.facultad_id);
  const cambiar = (c) => (e) =>
    setF({
      ...f, [c]: e.target.value,
      ...(c === "sede_id" && { facultad_id: "", carrera_id: "" }),
      ...(c === "facultad_id" && { carrera_id: "" }),
    });

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (modo === "registro" && f.password !== f.confirmarPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setEnviando(true);
    try {
      if (modo === "login") await login(f.correo, f.password);
      else
        await registrar({
          nombre: f.nombre, correo: f.correo, password: f.password,
          sede_id: f.sede_id || null, facultad_id: f.facultad_id || null, carrera_id: f.carrera_id || null,
        });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal onClose={() => setLoginAbierto(false)} titulo="Acceso" ancho={modo === "registro" ? 700 : 420}>
      <div className="pad auth-pad">
        <h2>{modo === "login" ? "Ingresa a tu cuenta" : "Crea tu cuenta"}</h2>
        <p className="suave">{modo === "login" ? "Guarda avisos y recibe los de tu carrera." : "Elige tu sede, facultad y carrera para ver primero lo tuyo."}</p>
        <form onSubmit={enviar} className={`form auth-form${modo === "registro" ? " auth-form-registro" : ""}`}>
          {modo === "registro" && (
            <label className="auth-campo-medio">Nombre completo<input value={f.nombre} onChange={cambiar("nombre")} required minLength={2} autoComplete="name" /></label>
          )}
          <label className={modo === "registro" ? "auth-campo-medio" : ""}>Correo<input type="email" value={f.correo} onChange={cambiar("correo")} required autoComplete="email" /></label>
          <CampoPassword
            key={`password-${modo}`}
            label="Contraseña"
            className={modo === "registro" ? "auth-campo-medio" : ""}
            value={f.password}
            onChange={cambiar("password")}
            required
            minLength={modo === "registro" ? 8 : 1}
            autoComplete={modo === "login" ? "current-password" : "new-password"}
          />
          {modo === "registro" && (
            <>
              <CampoPassword
                label="Confirmar contraseña"
                className="auth-campo-medio"
                value={f.confirmarPassword}
                onChange={cambiar("confirmarPassword")}
                required
                minLength={8}
                autoComplete="new-password"
              />
              <label className="auth-campo-tercio">Sede
                <select value={f.sede_id} onChange={cambiar("sede_id")}>
                  <option value="">Sin definir</option>
                  {cat.sedes.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                </select>
              </label>
              <label className="auth-campo-tercio">Facultad
                <select value={f.facultad_id} onChange={cambiar("facultad_id")}>
                  <option value="">Sin definir</option>
                  {facultades.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                </select>
              </label>
              <label className="auth-campo-tercio">Carrera
                <select value={f.carrera_id} onChange={cambiar("carrera_id")} disabled={!f.facultad_id}>
                  <option value="">Sin definir</option>
                  {carreras.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                </select>
              </label>
            </>
          )}
          {error && <p className="error auth-form-completo" role="alert">{error}</p>}
          <button className="btn auth-form-completo" disabled={enviando}>{enviando ? "Un momento…" : modo === "login" ? "Ingresar" : "Crear cuenta"}</button>
        </form>
        <p className="cambio">
          {modo === "login" ? "¿Aún no tienes cuenta?" : "¿Ya tienes cuenta?"}{" "}
          <button className="enlace" onClick={() => {
            setError("");
            setF((actual) => ({ ...actual, password: "", confirmarPassword: "" }));
            setModo(modo === "login" ? "registro" : "login");
          }}>
            {modo === "login" ? "Regístrate" : "Ingresa"}
          </button>
        </p>
      </div>
    </Modal>
  );
}
