const petalo = 'M0 0C-9-6-17-18-11-27C-7-33-2-30 0-26C2-30 7-33 11-27C17-18 9-6 0 0Z'

function Flor({ x, y, s, r = 0 }: { x: number; y: number; s: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} filter="url(#relieve)">
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={petalo} transform={`rotate(${a})`} fill="url(#petalo)" />
      ))}
      <circle r="5" fill="#d8bd7c" />
      {[30, 100, 170, 250, 320].map((a) => (
        <circle key={a} cy="-8" r="1.6" fill="#a98a48" transform={`rotate(${a})`} />
      ))}
    </g>
  )
}

function Rama({ d, hojas }: { d: string; hojas: [number, number, number][] }) {
  return (
    <g filter="url(#relieve)">
      <path d={d} fill="none" stroke="#d9c69c" strokeWidth="2.5" />
      {hojas.map(([x, y, r], i) => (
        <path key={i} transform={`translate(${x} ${y}) rotate(${r})`}
          d="M0 0C8-10 22-12 34 0C22 12 8 10 0 0Z" fill={i % 4 === 3 ? '#c7c6a0' : 'url(#hoja)'} />
      ))}
    </g>
  )
}

/** Follaje en relieve que enmarca una esquina inferior izquierda. */
export function Follaje({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 320" className={`pointer-events-none absolute overflow-visible ${className}`} aria-hidden="true">
      <Rama d="M0 320C40 260 14 170 34 40" hojas={[[24, 250, -140], [27, 250, -35], [23, 205, -155], [23, 200, -30], [23, 155, -140], [24, 150, -45], [28, 100, -150], [29, 95, -40], [34, 45, -100]]} />
      <Rama d="M0 310C50 300 90 280 138 300" hojas={[[50, 298, -60], [70, 291, 35], [95, 289, -45], [138, 300, 5]]} />
      <Flor x={30} y={285} s={1.15} />
      <Flor x={74} y={306} s={0.8} r={30} />
      <Flor x={18} y={225} s={0.7} r={15} />
      <Flor x={42} y={120} s={0.55} r={-20} />
    </svg>
  )
}

export function Defs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <radialGradient id="petalo" cx="0" cy="0" r="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ead8b2" /><stop offset=".55" stopColor="#fffaf0" /><stop offset="1" stopColor="#fffefb" />
        </radialGradient>
        <linearGradient id="hoja" x2="1" y2="1">
          <stop stopColor="#fbf4e2" /><stop offset="1" stopColor="#dcc99f" />
        </linearGradient>
        <filter id="relieve" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="1.5" dy="3" stdDeviation="2" floodColor="#8a6d35" floodOpacity=".28" />
        </filter>
      </defs>
    </svg>
  )
}

export function Anillos() {
  return (
    <div className="my-5 flex items-center justify-center gap-3 text-dorado" aria-hidden="true">
      <span className="h-px w-16 bg-current" />
      <Icono nombre="anillos" />
      <span className="h-px w-16 bg-current" />
    </div>
  )
}

const trazos: Record<string, string> = {
  anillos: 'M9 8a6 6 0 1 0 0 12a6 6 0 1 0 0-12M17 8a6 6 0 1 0 0 12a6 6 0 1 0 0-12',
  copas: 'M4 4l7-1 1 7c0 5-7 5-7 1zM8.500 13l1.500 8M7 22l6-1M22 4l-7-1-1 7c0 5 7 5 7 1zM17.500 13L16 21M19 22l-6-1',
  cena: 'M13 6a7 7 0 1 0 0 14a7 7 0 1 0 0-14M13 9a4 4 0 1 0 0 8a4 4 0 1 0 0-8M2 4v6q0 2 2 2v10M2 4M6 4v6q0 2-2 2M4 4v5M23 22V4q-3 3-2 10h2',
  baile: 'M9 20V6l12-3v13M9 20a3 2.500 0 1 1-6 0a3 2.500 0 1 1 6 0M21 16a3 2.500 0 1 1-6 0a3 2.500 0 1 1 6 0',
  vestido: 'M10 3v4l1 4-6 11h16l-6-11 1-4V3l-3 2z',
  traje: 'M10 3L5 5 3 23h20L21 5l-5-2-3 4zM10 3l-2 6 5 7 5-7-2-6M13 16v7M11 5l2 2 2-2v3l-2-1-2 1z',
  regalo: 'M3 10h20v4H3zM5 14v8h16v-8M13 10v12M13 10C8 10 6 4 10 4q3 0 3 6q0-6 3-6c4 0 2 6-3 6',
  calendario: 'M3 6h20v16H3zM3 11h20M8 3v5M18 3v5',
  pin: 'M13 23s-7-7-7-13a7 7 0 0 1 14 0c0 6-7 13-7 13zM13 7.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5',
}

export function Icono({ nombre, size = 26 }: { nombre: string; size?: number }) {
  return (
    <svg viewBox="0 0 26 26" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={trazos[nombre]} />
    </svg>
  )
}

/** Ilustración lineal del templo o del jardín (no es un retrato fiel del lugar). */
export function Grabado({ tipo }: { tipo: 'templo' | 'jardin' }) {
  const d = tipo === 'templo'
    ? 'M10 150H134M28 150V70h24v80M92 150V70h24v80M28 70q12-26 24 0M92 70q12-26 24 0M40 57V44M35 49h10M104 57V44M99 49h10M52 150V88l20-20 20 20v62M62 150v-28q10-16 20 0v28M72 100a7 7 0 1 0 .1 0M34 88q6-10 12 0v14H34zM98 88q6-10 12 0v14H98z'
    : 'M10 150H134M36 150V92a36 36 0 0 1 72 0v58M46 150V94a26 26 0 0 1 52 0v56M22 150v-36M22 114c-16-6-10-34 0-44 10 10 16 38 0 44M122 150v-36M122 114c-16-6-10-34 0-44 10 10 16 38 0 44M72 68v18M63 94q9-14 18 0zM36 92q18 26 36 12q18 14 36-12'
  return (
    <div className="mx-auto flex h-48 w-40 items-end justify-center rounded-t-full border border-dorado bg-champan/30 pb-3 text-bronce">
      <svg viewBox="0 0 144 160" className="w-36" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </div>
  )
}

export function Lacre({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="cera" cx=".35" cy=".3" r=".8">
          <stop stopColor="#efd9a0" /><stop offset=".55" stopColor="#bd9a52" /><stop offset="1" stopColor="#856527" />
        </radialGradient>
      </defs>
      <path fill="url(#cera)" d="M60 5C74 3 81 14 93 17C107 22 105 36 112 47C120 60 109 70 108 83C106 98 91 98 82 107C71 118 60 110 47 112C32 116 27 101 17 93C5 84 12 72 8 60C4 47 16 39 17 27C21 13 37 17 47 9C51 6 55 6 60 5Z" />
      <circle cx="60" cy="60" r="39" fill="none" stroke="#7d5e22" strokeWidth="2.500" opacity=".7" />
      <circle cx="60" cy="62" r="39" fill="none" stroke="#f6e3ae" strokeWidth="1" opacity=".8" />
      <text x="60" y="72" textAnchor="middle" fontFamily="Great Vibes" fontSize="31" fill="#5f4614">P&amp;C</text>
      <path d="M40 84q20 14 40 0" fill="none" stroke="#6f531c" />
    </svg>
  )
}
