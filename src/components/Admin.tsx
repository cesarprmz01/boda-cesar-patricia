import { useState, type FormEvent } from 'react'
import { config } from '../config'
import { marcarNovios } from '../visitas'

const { servicio } = config.confirmacion
type Respuesta = { fecha: string; nombre: string; correo: string; asiste: boolean }
type Visitas = { total: number; dispositivos: number; ultima: string | null }

const cuando = (f: string | null) => f
  ? new Date(f).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' })
  : ''

/** Panel de los novios: se abre agregando ?admin al final del enlace. */
export default function Admin() {
  const [clave, setClave] = useState('')
  const [lista, setLista] = useState<Respuesta[] | null>(null)
  const [aviso, setAviso] = useState('')
  const [visitas, setVisitas] = useState<Visitas | null>(null)

  async function ver(e: FormEvent) {
    e.preventDefault()
    if (!servicio) return setAviso('Las confirmaciones todavía no están conectadas.')
    setAviso('Cargando…')
    try {
      const r = await (await fetch(servicio, { method: 'POST', body: JSON.stringify({ accion: 'lista', clave }) })).json()
      if (!r.ok) return setAviso(r.error)
      setLista(r.respuestas); setVisitas(r.visitas ?? null); marcarNovios(); setAviso('')
    } catch { setAviso('No se pudo cargar. Revisa tu conexión.') }
  }

  const si = lista?.filter((r) => r.asiste) ?? []
  const no = lista?.filter((r) => !r.asiste) ?? []
  return (
    <main className="papel mx-auto min-h-screen max-w-[430px] px-7 py-12 text-center">
      <h1 className="caligrafia mb-8 text-[40px]">Confirmados</h1>
      <form onSubmit={ver} className="space-y-4">
        <label className="block text-left"><span className="versalitas">Clave de los novios</span>
          <input type="password" className="campo" required value={clave} onChange={(e) => setClave(e.target.value)} /></label>
        <button className="boton w-full">{lista ? 'Actualizar lista' : 'Ver lista'}</button>
      </form>
      {aviso && <p role="status" className="mt-4">{aviso}</p>}
      {visitas && (
        <section className="mt-8 text-left">
          <h2 className="text-[24px] font-semibold">Veces abierta: {visitas.total}</h2>
          <p>En {visitas.dispositivos} dispositivos distintos</p>
          {visitas.ultima && <p className="text-[15px] text-bronce">Última: {cuando(visitas.ultima)}</p>}
        </section>
      )}
      {lista && ([['Asistirán', si], ['No podrán asistir', no]] as const).map(([titulo, grupo]) => (
        <section key={titulo} className="mt-8 text-left">
          <h2 className="text-[24px] font-semibold">{titulo}: {grupo.length}</h2>
          <ul className="divide-y divide-dorado/40">
            {grupo.map((r, i) => <li key={i} className="py-2">{r.nombre}<span className="block text-[15px] break-all text-bronce">{r.correo}</span><span className="block text-[14px] text-bronce">Registrado: {cuando(r.fecha)}</span></li>)}
          </ul>
        </section>
      ))}
    </main>
  )
}
