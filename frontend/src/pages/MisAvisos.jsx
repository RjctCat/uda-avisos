import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../context/Auth.jsx";
import { useToast } from "../context/Toast.jsx";
import Modal from "../components/Modal.jsx";
import { destinoDe } from "../components/Tarjeta.jsx";
import PublicarModal from "../components/PublicarModal.jsx";

function estado(a) {
  const ahora = Date.now();
  if (new Date(a.fecha_publicacion) > ahora) return ["Programado", "prog"];
  if (a.fecha_vencimiento && new Date(a.fecha_vencimiento) < ahora) return ["Vencido", "venc"];
  return ["Vigente", "vig"];
}

export default function MisAvisos() {
  const { usuario, cargando: cargandoSesion } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [editando, setEditando] = useState(null); // null | "nuevo" | aviso
  const [borrando, setBorrando] = useState(null);
  const admin = usuario?.rol === "administrador";
  const permitido = admin || usuario?.rol === "publicador";

  useEffect(() => { if (error) toast.error(error); }, [error, toast]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setItems(await api.anuncios({ usuario_id: admin ? "" : usuario.id, solo_vigentes: "false" }));
      setError("");
    } catch (e) { setError(e.message); } finally { setCargando(false); }
  }, [admin, usuario?.id]);

  useEffect(() => { if (permitido) cargar(); }, [permitido, cargar]);

  if (cargandoSesion) return <p className="suave">Cargando…</p>;
  if (!permitido)
    return <div className="vacio"><h2>Publicar avisos</h2><p>Esta sección es para publicadores y administradores.</p></div>;

  async function eliminar() {
    try { await api.eliminarAnuncio(borrando.id); setBorrando(null); toast.exito("El aviso se eliminó."); cargar(); }
    catch (e) { setError(e.message); toast.error(e.message); setBorrando(null); }
  }

  return (
    <>
      <div className="hero fila-titulo">
        <div><h1>{admin ? "Todos los avisos" : "Mis avisos"}</h1><p>Publica, edita y retira avisos.</p></div>
        <button className="btn" onClick={() => setEditando("nuevo")}>+ Nuevo aviso</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {cargando ? <p className="suave">Cargando…</p> : items.length === 0 ? (
        <div className="vacio"><p>Todavía no hay avisos.</p></div>
      ) : (
        <div className="tabla-scroll panel">
          <table className="tabla admin">
            <thead><tr><th>Título</th><th>Diseño</th><th>Categoría</th><th>Destino</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {items.map((a) => {
                const [txt, clase] = estado(a);
                return (
                  <tr key={a.id}>
                    <td><b>{a.titulo}</b>{a.destacado && <span className="estrella" title="Destacado"> ★</span>}{admin && a.autor && <small>{a.autor}</small>}</td>
                    <td>{{ default: "Comunicado", note: "Nota", table: "Tabla", poster: "Afiche", image: "Foto" }[a.tipo]}</td>
                    <td>{a.categoria?.nombre}</td>
                    <td>{destinoDe(a)}</td>
                    <td><span className={`estado ${clase}`}>{txt}</span></td>
                    <td className="fin">
                      <button className="btn ghost chico" onClick={() => setEditando(a)}>Editar</button>{" "}
                      <button className="btn ghost chico peligro" onClick={() => setBorrando(a)}>Eliminar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editando && (
        <PublicarModal aviso={editando === "nuevo" ? null : editando} onClose={() => setEditando(null)}
          onGuardado={() => { setEditando(null); cargar(); }} />
      )}
      {borrando && (
        <Modal onClose={() => setBorrando(null)} titulo="Eliminar aviso" ancho={420}>
          <div className="pad">
            <h2>¿Eliminar este aviso?</h2>
            <p className="suave">“{borrando.titulo}” se quitará para todos y de los favoritos de quienes lo guardaron.</p>
            <div className="acciones-detalle">
              <button className="btn peligro-fondo" onClick={eliminar}>Eliminar</button>
              <button className="btn ghost" onClick={() => setBorrando(null)}>Cancelar</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
