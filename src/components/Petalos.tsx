const tonos = [['#fffaf0', '#e5d5bb'], ['#f1e3c6', '#cdb27c'], ['#e9d3bd', '#c9a789']]
// Posición, tamaño y ritmo repartidos de forma fija para que no se amontonen.
const petalos = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37 + 5) % 100,
  size: 12 + ((i * 7) % 11),
  dur: 9 + ((i * 5) % 8),
  delay: ((i * 13) % 17) * 0.35,
  tono: tonos[i % tonos.length],
}))

export default function Petalos() {
  return (
    <div className="petalos" aria-hidden="true">
      {petalos.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.15, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}>
          <i style={{ background: `radial-gradient(circle at 50% 90%, ${p.tono[1]}, ${p.tono[0]} 75%)`, animationDuration: `${p.dur / 3}s` }} />
        </span>
      ))}
    </div>
  )
}
