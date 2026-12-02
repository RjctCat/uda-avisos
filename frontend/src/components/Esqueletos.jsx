export function EsqueletosLista() {
  return (
    <div className="skeleton-grid" role="status" aria-label="Cargando avisos">
      {Array.from({ length: 6 }, (_, i) => (
        <div className="skeleton-card" key={i} aria-hidden="true">
          <span className="skeleton linea-corta" />
          <span className="skeleton linea-titulo" />
          <span className="skeleton linea-texto" />
          <span className="skeleton linea-texto" />
          <span className="skeleton linea-meta" />
        </div>
      ))}
    </div>
  );
}

export function EsqueletoTablero() {
  return (
    <div className="board-skeleton" role="status" aria-label="Cargando avisos del tablero">
      {Array.from({ length: 5 }, (_, i) => <span className="skeleton-nota" key={i} aria-hidden="true" />)}
    </div>
  );
}
