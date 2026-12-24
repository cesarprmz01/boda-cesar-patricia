import { config } from '../config'

export function crearMusica() {
  const a = new Audio(config.musica)
  a.loop = true
  a.preload = 'auto'
  return { tocar: () => a.play(), pausar: () => a.pause() }
}
