import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/Auth.jsx";

const VACIO = { q: "", sede_id: "", facultad_id: "", carrera_id: "", categoria_id: "" };

/** Lista de avisos con filtros y favoritos. La comparten la lista y el tablero. */
export default function useAvisos(solo = "todos") {
  const { usuario, cargando: cargandoSesion, setLoginAbierto } = useAuth();
  const [filtros, setFiltros] = useState(VACIO);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [hayMas, setHayMas] = useState(false);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const consultaMasRef = useRef(null);
  const consulta = JSON.stringify([solo, usuario?.id || "", filtros]);
  const consultaRef = useRef(consulta);
  consultaRef.current = consulta;
  const esFavs = solo === "favoritos";

  // Al entrar, se prioriza la facultad y carrera del usuario
  useEffect(() => {
    setFiltros({
      ...VACIO,
      sede_id: usuario?.sede_id || "",
      facultad_id: usuario?.facultad_id || "",
      carrera_id: usuario?.carrera_id || "",
    });
  }, [usuario?.id, usuario?.sede_id, usuario?.facultad_id, usuario?.carrera_id]);

  useEffect(() => {
    consultaMasRef.current?.abort();
    setCargandoMas(false);
    setHayMas(false);
    if (cargandoSesion || (esFavs && !usuario)) {
      setItems([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError("");
    setItems([]);
    const ctl = new AbortController();
    const clave = consulta;
    const espera = setTimeout(async () => {
      try {
        const datos = esFavs
          ? await api.favoritos(ctl.signal)
          : await api.anuncios({ ...filtros, skip: 0 }, ctl.signal);
        if (ctl.signal.aborted || consultaRef.current !== clave) return;
        setItems(esFavs ? datos.map((d) => ({ ...d, es_favorito: true })) : datos);
        let mas = false;
        if (!esFavs && datos.length === 200) {
          const siguiente = await api.anuncios({ ...filtros, skip: 200, limit: 1 }, ctl.signal);
          mas = siguiente.length > 0;
        }
        if (ctl.signal.aborted || consultaRef.current !== clave) return;
        setHayMas(mas);
      } catch (e) {
        if (e.name !== "AbortError" && consultaRef.current === clave) setError(e.message);
      } finally {
        if (!ctl.signal.aborted && consultaRef.current === clave) setCargando(false);
      }
    }, 250);
    return () => { clearTimeout(espera); ctl.abort(); };
  }, [filtros, esFavs, usuario?.id, cargandoSesion, intento]);

  const cargarMas = useCallback(async () => {
    if (!hayMas || cargandoMas || esFavs) return;
    const clave = consulta;
    const ctl = new AbortController();
    consultaMasRef.current?.abort();
    consultaMasRef.current = ctl;
    setCargandoMas(true);
    setError("");
    try {
      const siguiente = await api.anuncios({ ...filtros, skip: items.length }, ctl.signal);
      if (ctl.signal.aborted || consultaRef.current !== clave) return;
      const ids = new Set(items.map((anuncio) => anuncio.id));
      const nuevos = siguiente.filter((anuncio) => !ids.has(anuncio.id));
      const actualizados = [...items, ...nuevos];
      setItems(actualizados);
      let mas = siguiente.length === 200;
      if (mas) {
        const prueba = await api.anuncios({ ...filtros, skip: actualizados.length, limit: 1 }, ctl.signal);
        mas = prueba.length > 0;
      }
      if (!ctl.signal.aborted && consultaRef.current === clave) setHayMas(mas);
    } catch (e) {
      if (e.name !== "AbortError" && consultaRef.current === clave) setError(e.message);
    } finally {
      if (consultaMasRef.current === ctl) {
        consultaMasRef.current = null;
        setCargandoMas(false);
      }
    }
  }, [hayMas, cargandoMas, esFavs, consulta, filtros, items]);

  const recargar = useCallback(() => setIntento((actual) => actual + 1), []);

  /** Devuelve el nuevo estado (true = guardado) o null si hubo que pedir ingreso. */
  async function alternarFav(a) {
    if (!usuario) { setLoginAbierto(true); return null; }
    const nuevo = !a.es_favorito;
    const poner = (v) => setItems((l) => l.map((x) => (x.id === a.id ? { ...x, es_favorito: v } : x)));
    poner(nuevo);
    try {
      await (nuevo ? api.agregarFavorito(a.id) : api.quitarFavorito(a.id));
      if (esFavs && !nuevo) setItems((l) => l.filter((x) => x.id !== a.id));
      return nuevo;
    } catch (e) {
      poner(!nuevo);
      setError(e.message);
      return null;
    }
  }

  return {
    filtros, setFiltros, items, setItems, cargando, error, setError, alternarFav, cargandoSesion,
    hayMas, cargandoMas, cargarMas, recargar,
  };
}
