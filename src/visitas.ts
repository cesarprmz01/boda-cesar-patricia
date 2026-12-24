import { config } from './config'

const ID = 'boda-dispositivo'

/** Código al azar de este celular. */
export function dispositivo() {
  try {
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
  if (!servicio) return
  const id = dispositivo()
  const ip = await miIp()
  fetch(servicio, { method: 'POST', keepalive: true, body: JSON.stringify({ accion: 'visita', id, ip, equipo: tipo() }) }).catch(() => {})
}
