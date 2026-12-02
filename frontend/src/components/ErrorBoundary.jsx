import { Component } from "react";
import { Link } from "react-router-dom";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="vacio" role="alert">
          <h1>Algo no salió bien</h1>
          <p>Ocurrió un error al mostrar esta página. Puedes volver al inicio e intentarlo nuevamente.</p>
          <Link className="btn" to="/">Ir al inicio</Link>
        </div>
      );
    }
    return this.props.children;
  }
}
