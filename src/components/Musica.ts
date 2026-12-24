import { config } from '../config'

/** Archivo configurado o, si no hay, un arpegio suave generado en el navegador. */
export function crearMusica() {
  if (config.musica) {
    const a = new Audio(config.musica)
    a.loop = true
    return { tocar: () => void a.play().catch(() => {}), pausar: () => a.pause() }
  }
  const notas = [261.6, 329.6, 392, 523.3, 220, 261.6, 329.6, 440, 174.6, 220, 261.6, 349.2, 196, 246.9, 293.7, 392]
  let ctx: AudioContext | undefined, reloj: number | undefined, paso = 0
  const nota = () => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime
    o.frequency.value = notas[paso++ % notas.length] * 2
    g.gain.setValueAtTime(0.05, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.8)
    o.connect(g).connect(ctx!.destination)
    o.start(t); o.stop(t + 1.9)
  }
  return {
    tocar() { ctx ??= new AudioContext(); void ctx.resume(); clearInterval(reloj); reloj = window.setInterval(nota, 520) },
    pausar() { clearInterval(reloj) },
  }
}
