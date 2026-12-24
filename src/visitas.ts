import { config } from './config'

const NOVIOS = 'boda-novios'
const ID = 'boda-dispositivo'

/** Los celulares con los que los novios entran al panel no se cuentan. */
export function marcarNovios() { try { localStorage.setItem(NOVIOS, 'si') } catch { /* sin almacenamiento */ } }

/** Cuenta una apertura. Solo manda un código al azar para distinguir dispositivos. */
export function contarVisita() {
  const { servicio } = config.confirmacion
  let id = ''
  try {
    if (localStorage.getItem(NOVIOS)) return
    id = localStorage.getItem(ID) ?? Math.random().toString(36).slice(2, 14)
    localStorage.setItem(ID, id)
  } catch { /* se cuenta sin código */ }
  if (servicio) fetch(servicio, { method: 'POST', keepalive: true, body: JSON.stringify({ accion: 'visita', id }) }).catch(() => {})
}
