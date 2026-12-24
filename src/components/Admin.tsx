import { useState, type FormEvent } from 'react'
import { config } from '../config'

const { servicio } = config.confirmacion
type Respuesta = { nombre: string; correo: string; asiste: boolean }

/** Panel de los novios: se abre agregando ?admin al final del enlace. */
export default function Admin() {
  const [clave, setClave] = useState('')
  const [lista, setLista] = useState<Respuesta[] | null>(null)
  const [aviso, setAviso] = useState('')

  async function ver(e: FormEvent) {
    e.preventDefault()
    if (!servicio) return setAviso('Las confirmaciones todavía no están conectadas.')
    setAviso('Cargando…')
    try {
      const r = await (await fetch(servicio, { method: 'POST', body: JSON.stringify({ accion: 'lista', clave }) })).json()
      if (!r.ok) return setAviso(r.error)
      setLista(r.respuestas); setAviso('')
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
      {lista && ([['Asistirán', si], ['No podrán asistir', no]] as const).map(([titulo, grupo]) => (
        <section key={titulo} className="mt-8 text-left">
          <h2 className="text-[24px] font-semibold">{titulo}: {grupo.length}</h2>
          <ul className="divide-y divide-dorado/40">
            {grupo.map((r, i) => <li key={i} className="py-2">{r.nombre}<span className="block text-[15px] break-all text-bronce">{r.correo}</span></li>)}
          </ul>
        </section>
      ))}
    </main>
  )
}
