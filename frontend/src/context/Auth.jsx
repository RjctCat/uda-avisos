import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getToken, setToken } from "../lib/api.js";
import { useToast } from "./Toast.jsx";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const PREFERENCIAS_INICIALES = {
  tema: "auto",
  vista: "tablero",
  notificar_urgentes: true,
  avatar: "verde",
};

const rutaDeVista = { lista: "/lista", tablero: "/tablero" };

function aplicarTema(t) {
  const el = document.documentElement;
  if (t === "claro") el.dataset.theme = "light";
  else if (t === "oscuro") el.dataset.theme = "dark";
  else delete el.dataset.theme;
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(!!getToken());
  const [loginAbierto, setLoginAbierto] = useState(false);
  const [tema, setTemaEstado] = useState(() => localStorage.getItem("tema") || "auto");
  const [preferencias, setPreferencias] = useState(() => ({ ...PREFERENCIAS_INICIALES, tema: localStorage.getItem("tema") || "auto" }));
  const colaTema = useRef(Promise.resolve());

  useEffect(() => aplicarTema(tema), [tema]);

  const cargarSesion = useCallback(async () => {
    try {
      const [u, p] = await Promise.all([api.me(), api.preferencias()]);
      const nuevasPreferencias = { ...PREFERENCIAS_INICIALES, ...p };
      setUsuario({ ...u, preferencias: nuevasPreferencias });
      setPreferencias(nuevasPreferencias);
      setTemaEstado(nuevasPreferencias.tema);
      localStorage.setItem("tema", nuevasPreferencias.tema);
      return nuevasPreferencias;
    } catch (error) {
      setToken(null);
      setUsuario(null);
      setPreferencias(PREFERENCIAS_INICIALES);
      throw error;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (getToken()) cargarSesion().catch((error) => toast.error(error.message));
    const salir = () => {
      setUsuario(null);
      setPreferencias(PREFERENCIAS_INICIALES);
      setCargando(false);
    };
    window.addEventListener("sesion-expirada", salir);
    return () => window.removeEventListener("sesion-expirada", salir);
  }, [cargarSesion, toast]);

  const login = async (correo, password) => {
    const { access_token } = await api.login(correo, password);
    setToken(access_token);
    try {
      const nuevasPreferencias = await cargarSesion();
      const destino = rutaDeVista[nuevasPreferencias.vista] || "/";
      setLoginAbierto(false);
      navigate(destino, { replace: true });
    } catch (error) {
      setToken(null);
      throw error;
    }
  };
  const registrar = async (datos) => {
    await api.registro(datos);
    await login(datos.correo, datos.password);
  };
  const logout = () => {
    setToken(null);
    setUsuario(null);
    setPreferencias(PREFERENCIAS_INICIALES);
  };
  const guardarPreferencias = async (cambios) => {
    const guardadas = await api.guardarPreferencias(cambios);
    const nuevas = { ...PREFERENCIAS_INICIALES, ...guardadas };
    setPreferencias(nuevas);
    setUsuario((actual) => actual ? { ...actual, preferencias: nuevas } : actual);
    if (guardadas.tema) {
      setTemaEstado(guardadas.tema);
      localStorage.setItem("tema", guardadas.tema);
    }
    return nuevas;
  };
  const actualizarPerfil = async (datos) => {
    const actualizado = await api.actualizarUsuario(usuario.id, datos);
    setUsuario({ ...actualizado, preferencias });
    return actualizado;
  };
  const setTema = (t) => {
    setTemaEstado(t);
    localStorage.setItem("tema", t);
    setPreferencias((actuales) => ({ ...actuales, tema: t }));
    setUsuario((actual) => actual ? { ...actual, preferencias: { ...actual.preferencias, tema: t } } : actual);
    if (usuario) {
      colaTema.current = colaTema.current
        .then(() => api.guardarPreferencias({ tema: t }))
        .catch((error) => toast.error(error.message));
    }
  };

  return (
    <Ctx.Provider
      value={{
        usuario, cargando, login, registrar, logout, tema, setTema, preferencias,
        actualizarPerfil, guardarPreferencias, loginAbierto, setLoginAbierto,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
