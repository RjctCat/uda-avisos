import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import { recargarCatalogo, useCatalogo } from "../lib/catalogo.js";
import { destinoDe } from "../components/Tarjeta.jsx";

/** Ejecuta una acción, recarga el catálogo y muestra el error del servidor si lo hay. */
function useAccion(despues) {
  const [error, setError] = useState("");
  const toast = useToast();
  const ejecutar = async (fn) => {
    setError("");
    try { await fn(); await despues(); toast.exito("Los cambios se guardaron."); }
    catch (e) { setError(e.message); toast.error(e.message); }
  };
  return [error, ejecutar];
}

function Editable({ valor, onGuardar }) {
  const [editando, setEditando] = useState(false);
  const [txt, setTxt] = useState(valor);
  if (!editando)
    return <span className="admin-editable">{valor}<button type="button" className="btn ghost chico" onClick={() => { setTxt(valor); setEditando(true); }}>Renombrar</button></span>;
  const guardar = () => { if (txt.trim() && txt.trim() !== valor) onGuardar(txt.trim()); setEditando(false); };
  return (
    <span className="inline admin-edit-inline">
      <input value={txt} autoFocus onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guardar()} />
      <button type="button" className="btn chico" onClick={guardar}>Guardar</button>
      <button type="button" className="btn ghost chico" onClick={() => setEditando(false)}>Cancelar</button>
    </span>
  );
}

function Agregar({ placeholder, boton, onAgregar }) {
  const [txt, setTxt] = useState("");
  const enviar = (e) => { e.preventDefault(); if (txt.trim()) { onAgregar(txt.trim()); setTxt(""); } };
  return (
    <form className="inline" onSubmit={enviar}>
      <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      <button className="btn chico">{boton}</button>
    </form>
  );
}

function Facultades() {
  const { facultades } = useCatalogo();
  const [error, hacer] = useAccion(recargarCatalogo);
  return (
    <>
      <div className="panel">
        <h2>Registrar facultad</h2>
        <Agregar placeholder="Nombre de la facultad" boton="Agregar facultad" onAgregar={(n) => hacer(() => api.crearFacultad(n))} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="arbol">
        {facultades.map((f) => (
          <div className="fac" key={f.id}>
            <h3><Editable valor={f.nombre} onGuardar={(n) => hacer(() => api.renombrarFacultad(f.id, n))} /></h3>
            <ul>
              {f.carreras.map((c) => (
                <li key={c.id}>
                  <Editable valor={c.nombre} onGuardar={(n) => hacer(() => api.renombrarCarrera(c.id, n))} />
                  <button type="button" className="btn ghost chico peligro" aria-label={`Eliminar carrera ${c.nombre}`} onClick={() => hacer(() => api.eliminarCarrera(c.id))}>Eliminar</button>
                </li>
              ))}
              {f.carreras.length === 0 && <li className="suave">Sin carreras</li>}
            </ul>
            <Agregar placeholder="Nueva carrera" boton="Agregar" onAgregar={(n) => hacer(() => api.crearCarrera(f.id, n))} />
            <button type="button" className="btn ghost chico peligro" aria-label={`Eliminar facultad ${f.nombre}`} onClick={() => hacer(() => api.eliminarFacultad(f.id))}>Eliminar facultad</button>
          </div>
        ))}
        {facultades.length === 0 && <div className="vacio"><p>Aún no hay facultades. Registra la primera arriba.</p></div>}
      </div>
    </>
  );
}

function Oferta({ sede, facultades, onGuardado }) {
  const [marcadas, setMarcadas] = useState(() => new Set(sede.carrera_ids));
  const [error, hacer] = useAccion(onGuardado);
  const alternar = (id) => setMarcadas((m) => { const n = new Set(m); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const grupo = (f, valor) => setMarcadas((m) => { const n = new Set(m); f.carreras.forEach((c) => (valor ? n.add(c.id) : n.delete(c.id))); return n; });
  return (
    <div className="oferta">
      {facultades.filter((f) => f.carreras.length).map((f) => (
        <fieldset key={f.id}>
          <legend>{f.nombre}</legend>
          <div className="inline admin-actions">
            <button type="button" className="btn ghost chico" onClick={() => grupo(f, true)}>Seleccionar todas</button>
            <button type="button" className="btn ghost chico" onClick={() => grupo(f, false)}>Quitar selección</button>
          </div>
          {f.carreras.map((c) => (
            <label key={c.id} className="check"><input type="checkbox" checked={marcadas.has(c.id)} onChange={() => alternar(c.id)} /> {c.nombre}</label>
          ))}
        </fieldset>
      ))}
      {facultades.every((f) => !f.carreras.length) && <p className="suave">Primero registra carreras en «Facultades y carreras».</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="btn chico" onClick={() => hacer(() => api.guardarOferta(sede.id, [...marcadas]))}>Guardar oferta</button>
    </div>
  );
}

function Sedes() {
  const { sedes, facultades } = useCatalogo();
  const [abierta, setAbierta] = useState(null);
  const [error, hacer] = useAccion(recargarCatalogo);
  return (
    <>
      <div className="panel">
        <h2>Registrar sede</h2>
        <p className="suave">Cada sede tiene su oferta académica: las carreras que se dictan allí. Una carrera puede estar en varias sedes.</p>
        <Agregar placeholder="Nombre de la sede" boton="Agregar sede" onAgregar={(n) => hacer(() => api.crearSede(n))} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="arbol">
        {sedes.map((s) => (
          <div className="fac" key={s.id}>
            <h3><Editable valor={s.nombre} onGuardar={(n) => hacer(() => api.renombrarSede(s.id, n))} /></h3>
            <p className="suave">{s.carrera_ids.length} {s.carrera_ids.length === 1 ? "carrera" : "carreras"} en oferta</p>
            <button className="btn ghost chico" onClick={() => setAbierta(abierta === s.id ? null : s.id)}>
              {abierta === s.id ? "Cerrar oferta" : "Editar oferta académica"}
            </button>
            {abierta === s.id && <Oferta key={s.carrera_ids.join()} sede={s} facultades={facultades} onGuardado={recargarCatalogo} />}
            <button type="button" className="btn ghost chico peligro" aria-label={`Eliminar sede ${s.nombre}`} onClick={() => hacer(() => api.eliminarSede(s.id))}>Eliminar sede</button>
          </div>
        ))}
        {sedes.length === 0 && <div className="vacio"><p>Aún no hay sedes. Registra la primera arriba.</p></div>}
      </div>
    </>
  );
}

function Categorias() {
  const { categorias } = useCatalogo();
  const [error, hacer] = useAccion(recargarCatalogo);
  return (
    <div className="panel">
      <h2>Categorías</h2>
      <p className="suave">Agrupan los avisos (Académico, Eventos, Becas…).</p>
      <Agregar placeholder="Nueva categoría" boton="Agregar" onAgregar={(n) => hacer(() => api.crearCategoria({ nombre: n }))} />
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="lista-simple">
        {categorias.map((c) => (
          <li key={c.id}>
            <Editable valor={c.nombre} onGuardar={(n) => hacer(() => api.renombrarCategoria(c.id, n))} />
            <button type="button" className="btn ghost chico peligro" aria-label={`Eliminar categoría ${c.nombre}`} onClick={() => hacer(() => api.eliminarCategoria(c.id))}>Eliminar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Usuarios() {
  const { usuario: yo } = useAuth();
  const [lista, setLista] = useState([]);
  const [q, setQ] = useState("");
  const cargar = async () => setLista(await api.usuarios());
  const [error, hacer] = useAccion(cargar);
  useEffect(() => { cargar().catch((e) => hacer(() => { throw e; })); /* eslint-disable-next-line */ }, []);
  const visibles = lista.filter((u) => (u.nombre + u.correo).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="panel">
      <h2>Usuarios</h2>
      <p className="suave">Da el rol <b>publicador</b> a quien pueda publicar avisos.</p>
      <input type="search" placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar usuario" />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabla-scroll">
        <table className="tabla admin">
          <thead><tr><th>Nombre</th><th>Carrera</th><th>Rol</th><th></th></tr></thead>
          <tbody>
            {visibles.map((u) => (
              <tr key={u.id}>
                <td><b>{u.nombre}</b><small>{u.correo}</small></td>
                <td>{destinoDe(u) === "Toda la universidad" ? "—" : destinoDe(u)}</td>
                <td>
                  <select value={u.rol} disabled={u.id === yo.id} aria-label={`Rol de ${u.nombre}`}
                    onChange={(e) => hacer(() => api.cambiarRol(u.id, e.target.value))}>
                    <option value="estudiante">Estudiante</option><option value="publicador">Publicador</option><option value="administrador">Administrador</option>
                  </select>
                </td>
                <td className="fin">
                  {u.id !== yo.id && (
                    <button className="btn ghost chico peligro" aria-label={`Eliminar usuario ${u.nombre}`} onClick={() => window.confirm(`¿Eliminar a ${u.nombre}?`) && hacer(() => api.eliminarUsuario(u.id))}>Eliminar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const PESTANAS = [["fac", "Facultades y carreras", Facultades], ["sed", "Sedes y oferta", Sedes], ["cat", "Categorías", Categorias], ["usr", "Usuarios", Usuarios]];

export default function Admin() {
  const { usuario, cargando } = useAuth();
  const [tab, setTab] = useState("fac");
  if (cargando) return <p className="suave">Cargando…</p>;
  if (usuario?.rol !== "administrador")
    return <div className="vacio"><h2>Administración</h2><p>Solo para administradores.</p></div>;
  const Actual = PESTANAS.find((p) => p[0] === tab)[2];
  return (
    <div className="admin-page">
      <div className="hero"><h1>Administración</h1><p>Facultades, carreras y categorías alimentan los filtros, el registro y el destino de cada aviso.</p></div>
      <div className="pestanas" role="tablist">
        {PESTANAS.map(([k, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{n}</button>
        ))}
      </div>
      <Actual />
    </div>
  );
}
