import { useEffect, useRef } from "react";

export default function Modal({ onClose, titulo, ancho = 460, children }) {
  const dialogoRef = useRef(null);
  const cerrarRef = useRef(onClose);
  cerrarRef.current = onClose;

  useEffect(() => {
    const anterior = document.activeElement;
    const focoables = () => [...dialogoRef.current.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )];
    const primero = focoables()[0];
    (primero || dialogoRef.current).focus();
    const tecla = (e) => {
      if (e.key === "Escape") {
        cerrarRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const lista = focoables();
      if (!lista.length) {
        e.preventDefault();
        dialogoRef.current.focus();
      } else if (e.shiftKey && document.activeElement === lista[0]) {
        e.preventDefault();
        lista[lista.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === lista[lista.length - 1]) {
        e.preventDefault();
        lista[0].focus();
      }
    };
    document.addEventListener("keydown", tecla);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = previo;
      if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus();
    };
  }, []);
  return (
    <div className="velo" onMouseDown={(e) => e.target === e.currentTarget && cerrarRef.current()}>
      <div ref={dialogoRef} className="modal" role="dialog" aria-modal="true" aria-label={titulo} tabIndex="-1" style={{ maxWidth: ancho }}>
        <button className="cerrar" onClick={onClose} aria-label="Cerrar">✕</button>
        {children}
      </div>
    </div>
  );
}
