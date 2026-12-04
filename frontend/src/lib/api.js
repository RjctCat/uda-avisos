const BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
let token = localStorage.getItem("token");

export const getToken = () => token;
export function setToken(t) {
  token = t;
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

async function req(path, { method = "GET", body, form, formData, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let data;
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    data = new URLSearchParams(form);
  } else if (formData) {
    data = formData; // el navegador pone el Content-Type con su boundary
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    data = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: data, signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new Error("No se pudo conectar con el servidor");
  }
  if (res.status === 204) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null);
      window.dispatchEvent(new Event("sesion-expirada"));
    }
    const d = json?.detail;
    throw new Error(
      typeof d === "string" ? d : Array.isArray(d) ? d.map((x) => x.msg).join(". ") : "Error del servidor"
    );
  }
  return json;
}

const qs = (o = {}) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== "" && v != null && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  login: (correo, password) => req("/api/auth/login", { method: "POST", form: { username: correo, password } }),
  registro: (datos) => req("/api/usuarios", { method: "POST", body: datos }),
  me: () => req("/api/auth/me"),
  actualizarUsuario: (id, datos) => req(`/api/usuarios/${id}`, { method: "PUT", body: datos }),
  cambiarPassword: (id, datos) => req(`/api/usuarios/${id}/password`, { method: "PUT", body: datos }),
  preferencias: () => req("/api/usuarios/me/preferencias"),
  guardarPreferencias: (p) => req("/api/usuarios/me/preferencias", { method: "PUT", body: p }),
  sedes: () => req("/api/sedes"),
  facultades: () => req("/api/facultades"),
  categorias: (signal) => req("/api/categorias", { signal }),
  anuncios: (filtros, signal) => req(`/api/anuncios${qs({ limit: 200, ...filtros })}`, { signal }),
  favoritos: (signal) => req("/api/favoritos", { signal }),
  agregarFavorito: (id) => req(`/api/favoritos/${id}`, { method: "PUT" }),
  quitarFavorito: (id) => req(`/api/favoritos/${id}`, { method: "DELETE" }),

  // Publicar
  crearAnuncio: (b) => req("/api/anuncios", { method: "POST", body: b }),
  actualizarAnuncio: (id, b) => req(`/api/anuncios/${id}`, { method: "PUT", body: b }),
  eliminarAnuncio: (id) => req(`/api/anuncios/${id}`, { method: "DELETE" }),
  subirImagen: (file) => subir("/api/archivos/imagen", file),
  subirPdf: (file) => subir("/api/archivos/pdf", file),

  // Administración
  crearSede: (nombre) => req("/api/sedes", { method: "POST", body: { nombre } }),
  renombrarSede: (id, nombre) => req(`/api/sedes/${id}`, { method: "PUT", body: { nombre } }),
  eliminarSede: (id) => req(`/api/sedes/${id}`, { method: "DELETE" }),
  guardarOferta: (id, carrera_ids) => req(`/api/sedes/${id}/oferta`, { method: "PUT", body: { carrera_ids } }),
  crearFacultad: (nombre) => req("/api/facultades", { method: "POST", body: { nombre } }),
  renombrarFacultad: (id, nombre) => req(`/api/facultades/${id}`, { method: "PUT", body: { nombre } }),
  eliminarFacultad: (id) => req(`/api/facultades/${id}`, { method: "DELETE" }),
  crearCarrera: (fid, nombre) => req(`/api/facultades/${fid}/carreras`, { method: "POST", body: { nombre } }),
  renombrarCarrera: (id, nombre) => req(`/api/carreras/${id}`, { method: "PUT", body: { nombre } }),
  eliminarCarrera: (id) => req(`/api/carreras/${id}`, { method: "DELETE" }),
  crearCategoria: (b) => req("/api/categorias", { method: "POST", body: b }),
  renombrarCategoria: (id, nombre) => req(`/api/categorias/${id}`, { method: "PUT", body: { nombre } }),
  eliminarCategoria: (id) => req(`/api/categorias/${id}`, { method: "DELETE" }),
  usuarios: () => req("/api/usuarios"),
  crearUsuarioAdmin: (datos) => req("/api/usuarios/admin", { method: "POST", body: datos }),
  actualizarUsuarioAdmin: (id, datos) => req(`/api/usuarios/${id}/admin`, { method: "PUT", body: datos }),
  cambiarRol: (id, rol) => req(`/api/usuarios/${id}/rol`, { method: "PUT", body: { rol } }),
  eliminarUsuario: (id) => req(`/api/usuarios/${id}`, { method: "DELETE" }),
};

function subir(ruta, file) {
  const fd = new FormData();
  fd.append("archivo", file);
  return req(ruta, { method: "POST", formData: fd });
}
