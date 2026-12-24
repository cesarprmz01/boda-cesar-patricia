import { config } from './config'

const NOVIOS = 'boda-novios'
const ID = 'boda-dispositivo'

/** Los celulares con los que los novios entran al panel no se cuentan. */
export function marcarNovios() { try { localStorage.setItem(NOVIOS, 'si') } catch { /* sin almacenamiento */ } }

/** Código al azar de este celular. Vacío en los celulares de los novios. */
export function dispositivo() {
  try {
    if (localStorage.getItem(NOVIOS)) return ''
    const id = localStorage.getItem(ID) ?? Math.random().toString(36).slice(2, 14)
    localStorage.setItem(ID, id)
    return id
  } catch { return '' }
}

export async function miIp(): Promise<string> {
  try {
    return (await (await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(3000) })).json()).ip
  } catch { return '' }
}

function tipo() {
  const u = navigator.userAgent
  return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Otro'
}

/** Cuenta una apertura con el código del celular y su IP (se avisa al pie de la invitación). */
export async function contarVisita() {
  const { servicio } = config.confirmacion
  try { if (localStorage.getItem(NOVIOS)) return } catch { /* se cuenta */ }
  if (!servicio) return
  const id = dispositivo()
  const ip = await miIp()
  fetch(servicio, { method: 'POST', keepalive: true, body: JSON.stringify({ accion: 'visita', id, ip, equipo: tipo() }) }).catch(() => {})
}
