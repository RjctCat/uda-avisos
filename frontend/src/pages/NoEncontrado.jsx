import { Link } from "react-router-dom";

export default function NoEncontrado() {
  return (
    <div className="vacio pagina-404">
      <p className="codigo-404">404</p>
      <h1>No encontramos esa página</h1>
      <p>Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <div className="acciones-detalle">
        <Link className="btn" to="/lista">Ver avisos</Link>
        <Link className="btn ghost" to="/tablero">Ir al tablero</Link>
      </div>
    </div>
  );
}
