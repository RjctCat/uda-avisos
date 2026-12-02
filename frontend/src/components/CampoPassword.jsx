import { useId, useState } from "react";

export default function CampoPassword({ label, className = "", ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const nombreAccesible = label === "Confirmar contraseña"
    ? "la contraseña de confirmación"
    : label.toLocaleLowerCase("es");

  return (
    <div className={`campo-password ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="campo-password-control">
        <input {...inputProps} id={id} type={visible ? "text" : "password"} />
        <button
          type="button"
          aria-label={`${visible ? "Ocultar" : "Mostrar"} ${nombreAccesible}`}
          aria-pressed={visible}
          onClick={() => setVisible((actual) => !actual)}
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </div>
  );
}
