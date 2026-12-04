/** Comprueba si un aviso aplica a una sede, facultad o carrera seleccionada. */
export function avisoVisibleEnAlcance(aviso, { sedeId = "", facultadId = "", carreraId = "" } = {}) {
  return (
    (!sedeId || !aviso.sede_id || aviso.sede_id === sedeId) &&
    (!facultadId || !aviso.facultad_id || aviso.facultad_id === facultadId) &&
    (!carreraId || !aviso.carrera_id || aviso.carrera_id === carreraId)
  );
}
