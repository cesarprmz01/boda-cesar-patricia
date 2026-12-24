import { useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { config } from './config'
import { contarVisita } from './visitas'
import Sobre from './components/Sobre'
import Petalos from './components/Petalos'
import Confirmacion from './components/Confirmacion'
import { crearMusica } from './components/Musica'
import { Anillos, Defs, Follaje, Icono, Lacre } from './components/Ornamentos'
import { Cuenta, Itinerario, Lugar, Resumen, Seccion } from './components/Secciones'

export default function App() {
  const [abierta, setAbierta] = useState(false)
  const [suena, setSuena] = useState(false)
  const musica = useRef(crearMusica())
  const { novios, fecha, vestimenta, regalos } = config

  useEffect(() => { document.body.style.overflow = abierta ? '' : 'hidden' }, [abierta])

  // Se llama desde el toque del invitado: así el navegador permite el sonido.
  const tocar = () => { musica.current.tocar().then(() => setSuena(true), () => setSuena(false)) }
  const alternar = () => {
    if (!suena) return tocar()
    musica.current.pausar()
    setSuena(false)
  }

  return (
    <>
      <Defs />
      {abierta && <Petalos />}
      <AnimatePresence>{!abierta && <Sobre onAbrir={() => { tocar(); contarVisita() }} onAbierto={() => setAbierta(true)} />}</AnimatePresence>

      <main className="papel mx-auto max-w-[430px] overflow-hidden" inert={!abierta}>
        <header className="flex min-h-[88svh] flex-col justify-center px-3 py-10 text-center">
          <img src={config.portada} width={1536} height={1024} className="h-auto w-full"
            alt={`Ilustración de ${novios.ella} y ${novios.el}`} />
          <h1 className="caligrafia mt-10 text-[52px] leading-none">{novios.ella} &amp; {novios.el}</h1>
          <p className="mt-4 text-[20px]">{fecha.larga}</p>
        </header>

        <Seccion titulo="Nuestra Boda">
          <p className="mx-auto max-w-[320px] text-[21px]">{config.mensaje}</p>
          <Resumen />
        </Seccion>

        <Seccion titulo="Falta"><Cuenta /></Seccion>

        <Seccion titulo="Ubicaciones">
          <Lugar titulo="Ceremonia religiosa" datos={config.ceremonia} falta="Templo por confirmar" />
          <Lugar titulo="Recepción" datos={config.recepcion} falta="Salón por confirmar" />
        </Seccion>

        <Seccion titulo="Itinerario"><Itinerario /></Seccion>
        
        <Seccion titulo="Código de vestimenta">
          <span className="inline-flex items-end justify-center gap-6 text-bronce"><Icono nombre="vestido" size={64} /><Icono nombre="traje" size={64} /></span>
          <p className="mt-2 text-[24px]">{vestimenta.titulo}</p>
          {vestimenta.nota && <p>{vestimenta.nota}</p>}
        </Seccion>

        {regalos.texto && (
          <Seccion titulo="Mesa de regalos">
            <p>{regalos.texto}</p>
            {regalos.enlace && <a className="boton boton-claro mt-5" href={regalos.enlace} target="_blank" rel="noopener noreferrer"><Icono nombre="regalo" size={18} /> Ver mesa de regalos</a>}
          </Seccion>
        )}

        <Seccion titulo="Confirma tu asistencia"><Confirmacion /></Seccion>

        <footer className="relative px-8 pt-10 pb-24 text-center">
          <Follaje className="bottom-0 left-0 h-56" />
          <Follaje className="right-0 bottom-0 h-56 -scale-x-100" />
          <Lacre className="mx-auto w-24" />
          <p className="caligrafia mt-4 text-[34px]">Gracias</p>
          <p className="mx-auto max-w-[250px]">por acompañarnos en el comienzo de nuestra historia.</p>
          <Anillos />
          <p className="versalitas">{fecha.corta}</p>
          <p className="mt-6 text-[9px] opacity-60">Registramos visitas, equipo e IP para organizar la boda.</p>
        </footer>
      </main>

      {abierta && (
        <button onClick={alternar} aria-pressed={suena} aria-label={suena ? 'Pausar música' : 'Activar música'}
          className="papel fixed right-3 bottom-3 z-20 flex h-12 w-12 items-center justify-center rounded-full border border-dorado text-bronce">
          <Icono nombre="baile" size={22} />
          {!suena && <span className="absolute h-px w-7 -rotate-45 bg-current" />}
        </button>
      )}
    </>
  )
}
