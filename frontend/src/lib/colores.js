const PALETA = [
  { claro: "#2e6f61", oscuro: "#72b6a1" },
  { claro: "#80622b", oscuro: "#d6b365" },
  { claro: "#4c6687", oscuro: "#8fadd5" },
  { claro: "#7a5060", oscuro: "#d494a7" },
  { claro: "#557345", oscuro: "#a4c77f" },
  { claro: "#8b5c3d", oscuro: "#d0a181" },
  { claro: "#426f7c", oscuro: "#83b7c3" },
  { claro: "#775d8b", oscuro: "#b5a0d4" },
];

const GENERAL = { claro: "#0e633d", oscuro: "#72b68d" };

function hash(valor) {
  let resultado = 0;
  for (const caracter of String(valor)) resultado = (resultado * 31 + caracter.charCodeAt(0)) >>> 0;
  return resultado;
}

export function colorFacultad(facultadId) {
  return facultadId == null ? GENERAL : PALETA[hash(facultadId) % PALETA.length];
}
