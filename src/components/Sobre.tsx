import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { config } from '../config'
import { Anillos, Follaje, Lacre } from './Ornamentos'

export default function Sobre({ onAbrir, onAbierto }: { onAbrir: () => void; onAbierto: () => void }) {
  const [abriendo, setAbriendo] = useState(false)
  const quieto = useReducedMotion()
  const { el, ella } = config.novios
  const t = (delay: number, duration = 0.9) => ({ delay, duration, ease: [0.6, 0, 0.3, 1] as const })

  return (
    <motion.div className="fixed inset-0 z-30 flex justify-center bg-[#e9dfcc]"
      exit={{ opacity: 0 }} transition={{ duration: quieto ? 0.2 : 0.8 }}>
      <div className="papel relative h-full w-full max-w-[430px] overflow-hidden" style={{ perspective: 1400 }}>
        <div className="absolute inset-3 border border-dorado/60" />
        <div className="absolute inset-[18px] border border-dorado/30" />
        <Follaje className="bottom-0 left-0 h-[40%]" />
        <Follaje className="right-0 bottom-0 h-[40%] -scale-x-100" />
        <Follaje className="top-[3%] -left-4 h-[30%] opacity-80" />
        <Follaje className="top-[3%] -right-4 h-[30%] -scale-x-100 opacity-80" />

        <motion.div className="absolute inset-x-0 top-0 h-[24svh] origin-top"
          animate={abriendo && !quieto ? { rotateX: 172 } : { rotateX: 0 }} transition={t(0.5, 1.1)}>
          <div className="papel h-full w-full drop-shadow-md"
            style={{ clipPath: 'polygon(0 0,100% 0,100% 18%,50% 100%,0 18%)', background: 'linear-gradient(#f3ead6,#fffaf0)' }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M0 18L50 99L100 18" fill="none" stroke="#b49a65" strokeWidth="1.500" vectorEffect="non-scaling-stroke" />
          </svg>
        </motion.div>

        <motion.div className="absolute top-[24svh] left-1/2 -mt-[52px] -ml-[52px] w-[104px] drop-shadow-lg"
          animate={abriendo ? { scale: 1.15, opacity: 0, y: 18 } : {}} transition={t(0, 0.6)}>
          <Lacre />
        </motion.div>

        <motion.div className="relative flex h-full flex-col items-center px-8 pt-[calc(24svh+60px)] text-center"
          animate={abriendo && !quieto ? { y: -40, scale: 1.04, opacity: 0 } : {}} transition={t(1.3, 0.8)}>
          <p className="versalitas !text-[14px]">Nos casamos</p>
          <h1 className="caligrafia mt-2 text-[clamp(44px,9svh,74px)] leading-[0.95]">
            {ella}<span className="block text-[0.7em]">&amp;</span>{el}
          </h1>
          <Anillos />
          <p className="versalitas max-w-[260px] !leading-6">Y queremos compartir contigo este momento tan especial</p>
          <button className="boton boton-claro mt-[2.5svh] uppercase" disabled={abriendo} onClick={() => { onAbrir(); setAbriendo(true) }}>
            Abrir invitación
          </button>
        </motion.div>

        {abriendo && (
          <motion.span className="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ delay: quieto ? 0 : 1.9, duration: 0.1 }} onAnimationComplete={onAbierto} />
        )}
      </div>
    </motion.div>
  )
}
