import { Fragment, useState, type FormEvent } from 'react'
import { config } from '../config'
import { dispositivo } from '../visitas'
import Presupuesto from '../presupuesto/Presupuesto'

const { servicio } = config.confirmacion
type Respuesta = { fecha: string; nombre: string; correo: string; asiste: boolean }
type Visitas = { total: number; dispositivos: number; ultima: string | null }

const cuando = (f: string | null) => f
  ? new Date(f).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' })
  : ''

/** Panel de los novios: se abre agregando ?admin al final del enlace. */
export default function Admin() {
  const [clave, setClave] = useState('')
  const [sesion, setSesion] = useState('') // clave ya validada por el servidor
  const [seccion, setSeccion] = useState<'invitados' | 'presupuesto'>('invitados')
  const [lista, setLista] = useState<Respuesta[] | null>(null)
  const [aviso, setAviso] = useState('')
  const [tabla, setTabla] = useState<{ correo: string; tipo?: string; equipo?: string; ip: string; veces: number; fechas?: string[] }[]>([])
  const [abierta, setAbierta] = useState<string | null>(null)
  const [visitas, setVisitas] = useState<Visitas | null>(null)

  async function ver(e: FormEvent) {
    e.preventDefault()
    if (!servicio) return setAviso('Las confirmaciones todavía no están conectadas.')
    setAviso('Cargando…')
    try {
      const r = await (await fetch(servicio, { method: 'POST', body: JSON.stringify({ accion: 'lista', clave, id: dispositivo() }) })).json()
      if (!r.ok) return setAviso(r.error)
      setSesion(clave); setLista(r.respuestas); setTabla(r.tabla ?? []); setVisitas(r.visitas ?? null); setAviso('')
    } catch { setAviso('No se pudo cargar. Revisa tu conexión.') }
  }

  const si = lista?.filter((r) => r.asiste) ?? []
  const no = lista?.filter((r) => !r.asiste) ?? []
  return (
    <main className={`papel mx-auto min-h-screen px-5 py-10 text-center ${seccion === 'presupuesto' ? 'max-w-5xl' : 'max-w-[430px]'}`}>
      <h1 className="caligrafia fuera-pdf mb-6 text-[40px]">{seccion === 'presupuesto' ? 'Presupuesto' : 'Confirmados'}</h1>
      {sesion && (
        <nav aria-label="Secciones del panel" className="fuera-pdf mb-6 flex justify-center gap-2">
          {(['invitados', 'presupuesto'] as const).map((s) => (
            <button key={s} type="button" aria-current={seccion === s ? 'page' : undefined} onClick={() => setSeccion(s)}
              className={`boton ${seccion === s ? '' : 'boton-claro'}`}>{s === 'invitados' ? 'Invitados' : 'Presupuesto'}</button>
          ))}
        </nav>
      )}
      {seccion === 'presupuesto' ? <Presupuesto clave={sesion} /> : <>
      <form onSubmit={ver} className="space-y-4">
        <label className="block text-left"><span className="versalitas">Clave de los novios</span>
          <input type="password" className="campo" required value={clave} onChange={(e) => setClave(e.target.value)} /></label>
        <button className="boton w-full">{lista ? 'Actualizar lista' : 'Ver lista'}</button>
      </form>
      {aviso && <p role="status" className="mt-4">{aviso}</p>}
      {visitas && (
        <section className="mt-8 text-left">
          <h2 className="text-[24px] font-semibold">Visitas</h2>
          <table className="w-full text-[13px]">
            <thead><tr className="border-b border-dorado text-left"><th className="py-1">Correo</th><th>Equipo / IP</th><th>Tipo</th><th>Última</th><th className="text-right">Veces</th></tr></thead>
            <tbody>
              {tabla.map((f) => {
                const llave = `${f.equipo}|${f.ip}`
                const fechas = f.fechas ?? []
                const ver = abierta === llave
                return (
                  <Fragment key={llave}>
                    <tr className="border-b border-dorado/40 align-top">
                      <td className="py-2 pr-2 break-all">{f.correo || 'Sin confirmar'}</td>
                      <td className="py-2 pr-2 break-all">{f.equipo}<span className="block text-bronce">{f.ip}</span></td>
                      <td className="py-2 pr-2">{f.tipo}</td>
                      <td className="py-2 pr-2">
                        {cuando(fechas[0] ?? null)}
                        {fechas.length > 1 && (
                          <button type="button" aria-expanded={ver} aria-label={`Ver las ${fechas.length} visitas`}
                            onClick={() => setAbierta(ver ? null : llave)}
                            className="mt-1 block rounded-full border border-dorado px-2 py-0.5 font-semibold">
                            +{fechas.length - 1} {ver ? '▴' : '▾'}
                          </button>
                        )}
                      </td>
                      <td className="py-2 text-right">{f.veces}</td>
                    </tr>
                    {ver && (
                      <tr className="border-b border-dorado/40 bg-champan/40">
                        <td colSpan={5} className="px-3 py-2">
                          <ol reversed>{fechas.map((d, n) => <li key={n} className="ml-6 list-decimal py-0.5">{cuando(d)}</li>)}</ol>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
            <tfoot><tr className="font-semibold"><td className="py-2" colSpan={4}>Total de visitas</td><td className="text-right">{visitas.total}</td></tr></tfoot>
          </table>
          {visitas.ultima && <p className="text-[14px] text-bronce">Última: {cuando(visitas.ultima)}</p>}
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
      </>}
    </main>
  )
}
