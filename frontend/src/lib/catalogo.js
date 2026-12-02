import { useEffect, useState } from "react";
import { api } from "./api.js";

const VACIO = { sedes: [], facultades: [], categorias: [] };
let cache = null;
const oyentes = new Set();

function publicar(datos) {
  oyentes.forEach((fn) => fn(datos));
}

/** Vuelve a pedir sedes, facultades, carreras y categorías (tras editarlas en Administración). */
export async function recargarCatalogo() {
  publicar({ ...(cache || VACIO), cargando: true, error: "" });
  try {
    const [sedes, facultades, categorias] = await Promise.all([api.sedes(), api.facultades(), api.categorias()]);
    cache = { sedes, facultades, categorias };
    publicar({ ...cache, cargando: false, error: "" });
  } catch (error) {
    publicar({ ...(cache || VACIO), cargando: false, error: error.message });
    throw error;
  }
}

export function useCatalogo() {
  const [datos, setDatos] = useState({ ...(cache || VACIO), cargando: !cache, error: "" });
  useEffect(() => {
    oyentes.add(setDatos);
    if (cache) setDatos({ ...cache, cargando: false, error: "" });
    else recargarCatalogo().catch(() => {});
    return () => oyentes.delete(setDatos);
  }, []);
  return datos;
}

const idsEn = (cat, sedeId) => new Set(cat.sedes.find((s) => s.id === sedeId)?.carrera_ids || []);

/** Facultades que tienen al menos una carrera en la sede (todas si no hay sede). */
export function facultadesEn(cat, sedeId) {
  if (!sedeId) return cat.facultades;
  const ids = idsEn(cat, sedeId);
  return cat.facultades.filter((f) => f.carreras.some((c) => ids.has(c.id)));
}

/** Carreras de una facultad que se dictan en la sede (todas las de la facultad si no hay sede). */
export function carrerasEn(cat, sedeId, facultadId) {
  const lista = cat.facultades.find((f) => f.id === facultadId)?.carreras || [];
  if (!sedeId) return lista;
  const ids = idsEn(cat, sedeId);
  return lista.filter((c) => ids.has(c.id));
}
