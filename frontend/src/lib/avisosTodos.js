import { api } from "./api.js";

const TAM_PAGINA = 200;

export async function cargarTodosLosAvisos() {
  const avisos = [];
  let skip = 0;

  while (true) {
    const pagina = await api.anuncios({ skip, limit: TAM_PAGINA });
    if (!Array.isArray(pagina)) {
      throw new Error("La respuesta de avisos no tiene el formato esperado");
    }
    avisos.push(...pagina);
    if (pagina.length < TAM_PAGINA) return avisos;
    skip += TAM_PAGINA;
  }
}
