import { useEffect, useState, type FormEvent } from 'react'
import { config } from '../config'
import { dispositivo, miIp } from '../visitas'

const { servicio, limite } = config.confirmacion
type Familia = { nombre: string; cupos: number }

const MARCA = 'boda-confirmada' + location.search
function yaConfirmo() { try { return localStorage.getItem(MARCA) === 'si' } catch { return false } }
function recordar() { try { localStorage.setItem(MARCA, 'si') } catch { /* sin almacenamiento */ } }

export default function Confirmacion() {
  const token = new URLSearchParams(location.search).get('f') ?? ''
  const [familia, setFamilia] = useState<Familia | null>(null)
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'enviando' | 'enviado' | 'previo' | 'invalido' | 'red'>(yaConfirmo() ? 'previo' : servicio && token ? 'cargando' : 'listo')
  const [asiste, setAsiste] = useState(true)
  const [error, setError] = useState('')
  const [correo, setCorreo] = useState(false)
  const [personas, setPersonas] = useState([{ nombre: '', correo: '' }])
  const maximo = familia?.cupos ?? 6
  const cambiar = (i: number, campo: 'nombre' | 'correo', v: string) =>
    setPersonas((p) => p.map((x, j) => (j === i ? { ...x, [campo]: v } : x)))

  useEffect(() => {
    if (!servicio || !token || yaConfirmo()) return
    fetch(`${servicio}?f=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) { setFamilia(d); setEstado('listo') } else setEstado('invalido') })
      .catch(() => setEstado('red'))
  }, [token])

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!servicio) { setError('Tu respuesta no se envió: las confirmaciones todavía no están activas.'); return }
    setEstado('enviando'); setError('')
    try {
      // Sin cabeceras propias: así Apps Script no requiere preflight CORS.
      const r = await (await fetch(servicio, { method: 'POST', body: JSON.stringify({ f: token, asiste, personas, id: dispositivo(), ip: await miIp() }) })).json()
      if (r.yaRegistrado) { recordar(); setEstado('previo'); return }
      if (!r.ok) throw new Error(r.error)
      if (asiste) recordar()
      setCorreo(r.correo === true)
      setEstado('enviado')
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.')
      setEstado('listo')
    }
  }

  const intro = limite && <p className="mb-6">Te agradeceremos confirmar tu asistencia a más tardar el {limite}.</p>

  if (estado === 'previo') return (
    <>
      <p role="status" className="text-[22px]">Tu lugar ya había sido reservado con anterioridad. ¡Te esperamos!</p>
      {!token && <button type="button" className="mt-4 min-h-11 cursor-pointer text-[16px] underline"
        onClick={() => { setPersonas([{ nombre: '', correo: '' }]); setEstado('listo') }}>Confirmar a otra persona</button>}
    </>
  )
  if (estado === 'cargando') return <p role="status">Buscando tu invitación…</p>
  if (estado === 'invalido') return <p role="alert">Este enlace no es válido. Pide a los novios que te lo envíen de nuevo.</p>
  if (estado === 'red') return <p role="alert">No pudimos cargar tu invitación. Revisa tu conexión y vuelve a abrir el enlace.</p>
  if (estado === 'enviado') return (
    <div role="status">
      <p className="text-[22px]">{asiste ? 'Asistencia confirmada. ¡Te esperamos!' : 'Respuesta registrada. Gracias por avisarnos.'}</p>
      {correo && <p className="mt-3">Te enviamos los detalles por correo.</p>}
    </div>
  )

  return (
    <form onSubmit={enviar} className="mx-auto max-w-[300px] space-y-6 text-left">
      {intro}
      {familia && <p className="text-center">{familia.nombre}<br />Lugares reservados: {familia.cupos}</p>}
      {personas.map((p, i) => (
        <div key={i} className="space-y-3">
          <label className="block"><span className="versalitas">Nombre {i ? `de la persona ${i + 1}` : 'completo'}</span>
            <input className="campo" required maxLength={80} autoComplete={i ? 'off' : 'name'} value={p.nombre} onChange={(e) => cambiar(i, 'nombre', e.target.value)} /></label>
          <label className="block"><span className="versalitas">Correo{i ? ' (opcional)' : ''}</span>
            <input type="email" className="campo" required={!i} maxLength={120} autoComplete={i ? 'off' : 'email'} value={p.correo} onChange={(e) => cambiar(i, 'correo', e.target.value)} /></label>
          {i > 0 && <button type="button" className="min-h-11 cursor-pointer text-[16px] underline" onClick={() => setPersonas(personas.filter((_, j) => j !== i))}>Quitar persona {i + 1}</button>}
        </div>
      ))}
      {personas.length < maximo && (
        <button type="button" className="boton boton-claro w-full" onClick={() => setPersonas([...personas, { nombre: '', correo: '' }])}>Agregar otra persona</button>
      )}
      <fieldset className="space-y-2"><legend className="versalitas mb-2">Confirmación</legend>
        {[true, false].map((v) => (
          <label key={String(v)} className="flex min-h-11 items-center gap-3">
            <input type="radio" name="asiste" checked={asiste === v} onChange={() => setAsiste(v)} className="accent-olivo" />
            {v ? 'Sí, asistiremos' : 'No podremos asistir'}
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-[#8c2f20]">{error}</p>}
      <button className="boton w-full" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Confirmar asistencia'}</button>
    </form>
  )
}
