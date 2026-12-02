import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const temporizadores = useRef(new Map());

  const quitar = useCallback((id) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
    setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id));
  }, []);

  const mostrar = useCallback((tipo, mensaje) => {
    const id = `${Date.now()}-${Math.random()}`;
    setAvisos((actuales) => [...actuales, { id, tipo, mensaje }]);
    temporizadores.current.set(id, setTimeout(() => quitar(id), 5000));
  }, [quitar]);

  const toast = useMemo(() => ({
    exito: (mensaje) => mostrar("exito", mensaje),
    error: (mensaje) => mostrar("error", mensaje),
  }), [mostrar]);

  useEffect(() => () => {
    temporizadores.current.forEach(clearTimeout);
    temporizadores.current.clear();
  }, []);

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toast-region" aria-live="polite" aria-relevant="additions">
        {avisos.map((aviso) => (
          <div className={`toast ${aviso.tipo}`} key={aviso.id} role={aviso.tipo === "error" ? "alert" : "status"}>
            <span>{aviso.mensaje}</span>
            <button type="button" onClick={() => quitar(aviso.id)} aria-label="Cerrar notificación">×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
