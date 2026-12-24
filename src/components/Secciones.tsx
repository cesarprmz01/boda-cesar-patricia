import { useEffect, useState, type ReactNode } from 'react'
import { config } from '../config'
import { Grabado, Icono } from './Ornamentos'

const { fecha, ceremonia, recepcion } = config
const hora = (h: string) => (h ? `${h} hrs` : 'Horario por confirmar')
const momento = (h: string) => new Date(`${fecha.iso}T${h || '00:00'}:00${fecha.zona}`)

export function Seccion({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="px-7 py-12 text-center">
      {titulo && (
        <>
          <h2 className="caligrafia text-[40px] leading-tight">{titulo}</h2>
          <div className="mx-auto mt-3 mb-8 flex w-40 items-center gap-2 text-dorado" aria-hidden="true">
            <span className="h-px flex-1 bg-current" /><span className="h-1.5 w-1.5 rotate-45 border border-current" /><span className="h-px flex-1 bg-current" />
          </div>
        </>
      )}
      {children}
    </section>
  )
}

export function Foto({ src, alt, className = '', etiqueta = 'Fotografía de los novios' }:
  { src: string; alt: string; className?: string; etiqueta?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />
  return (
    <div role="img" aria-label={`${etiqueta} (pendiente)`}
      className={`flex items-center justify-center bg-gradient-to-b from-champan to-[#d6c29e] p-2 ${className}`}>
      <span className="versalitas !text-[9px] text-tinta/70">{etiqueta}</span>
    </div>
  )
}

function descargarCalendario() {
  const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const dia = fecha.iso.replace(/-/g, '')
  const siguiente = new Date(Date.parse(fecha.iso) + 864e5).toISOString().slice(0, 10).replace(/-/g, '')
  const cuando = ceremonia.hora
    ? [`DTSTART:${utc(momento(ceremonia.hora))}`, `DTEND:${utc(new Date(+momento(ceremonia.hora) + 8 * 36e5))}`]
    : [`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${siguiente}`]
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CyP//Boda//ES', 'BEGIN:VEVENT',
    `UID:boda-${dia}@cyp`, `DTSTAMP:${utc(new Date())}`, ...cuando,
    `SUMMARY:Boda de ${config.novios.ella} y ${config.novios.el}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = 'boda-patricia-cesar.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function Resumen() {
  const datos = [
    ['calendario', 'Sábado', '30 de enero'],
    ['anillos', 'Ceremonia', ceremonia.hora ? `${ceremonia.hora} hrs` : 'Por confirmar'],
    ['copas', 'Recepción', recepcion.hora ? `${recepcion.hora} hrs` : 'Por confirmar'],
  ]
  return (
    <>
      <dl className="mt-9 grid grid-cols-3 divide-x divide-dorado/50">
        {datos.map(([i, t, v]) => (
          <div key={t} className="flex flex-col items-center px-1 leading-snug">
            <span className="mb-2 text-bronce"><Icono nombre={i} size={30} /></span>
            <dt className="text-[17px] font-semibold">{t}</dt><dd className="text-[16px]">{v}</dd>
          </div>
        ))}
      </dl>
      <button className="boton mt-8" onClick={descargarCalendario}>
        <Icono nombre="calendario" size={18} /> Agregar a mi calendario
      </button>
    </>
  )
}

export function Cuenta() {
  const [ahora, setAhora] = useState(Date.now)
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(id) }, [])
  const s = Math.max(0, Math.floor((+momento(ceremonia.hora) - ahora) / 1000))
  if (!s) return <p>Ha llegado el gran día.</p>
  const partes = [['Días', Math.floor(s / 86400)], ['Horas', Math.floor(s / 3600) % 24], ['Minutos', Math.floor(s / 60) % 60], ['Segundos', s % 60]] as const
  return (
    <div className="flex justify-center divide-x divide-dorado/50" role="timer">
      {partes.map(([t, n]) => (
        <div key={t} className="min-w-[76px] px-1">
          <div className="text-[46px] leading-none text-bronce tabular-nums">{String(n).padStart(2, '0')}</div>
          <div className="versalitas mt-2 !text-[9px] !tracking-[0.12em]">{t}</div>
        </div>
      ))}
    </div>
  )
}

export function Lugar({ titulo, datos, falta }: { titulo: string; datos: typeof ceremonia; falta: string }) {
  return (
    <article className="mb-10 last:mb-0">
      {datos.foto
        ? <Foto src={datos.foto} alt={datos.nombre || titulo} className="mx-auto h-48 w-40 rounded-t-full border border-dorado" />
        : <Grabado tipo={titulo.startsWith('Ceremonia') ? 'templo' : 'jardin'} />}
      <h3 className="mt-4 text-[24px] font-semibold">{titulo}</h3>
      <p>{datos.nombre || falta}</p>
      {datos.ciudad && <p>{datos.ciudad}</p>}
      <p className="text-bronce">{hora(datos.hora)}</p>
      {datos.maps
        ? <a className="boton boton-claro mt-4" href={datos.maps} target="_blank" rel="noopener noreferrer"><Icono nombre="pin" size={18} /> Ver en Maps</a>
        : <p className="mt-2 text-[16px] italic">Ubicación en mapa muy pronto.</p>}
    </article>
  )
}

export function Itinerario() {
  return (
    <ol className="relative mx-auto max-w-[280px] text-left">
      <span className="absolute top-3 bottom-3 left-[22px] w-px bg-dorado/60" aria-hidden="true" />
      {config.itinerario.map((e) => (
        <li key={e.titulo} className="relative flex items-center gap-5 py-4">
          <span className="papel relative flex h-[45px] w-[45px] shrink-0 items-center justify-center rounded-full border border-dorado text-bronce"><Icono nombre={e.icono} /></span>
          <span className="leading-snug"><strong className="block font-semibold">{e.titulo}</strong>{hora(e.hora)}</span>
        </li>
      ))}
    </ol>
  )
}
