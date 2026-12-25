// Todo en centavos enteros para no arrastrar errores de decimales.
export type Categoria = { id: string; nombre: string; orden: number }
export type Concepto = {
  id: string; categoria: string; nombre: string; presupuesto_centavos: number; definitivo_centavos: number | ''
  proveedor: string; contacto: string; limite: string; notas: string; tipo: string; orden: number
}
export type Pago = {
  id: string; concepto: string; importe_centavos: number; fecha: string; metodo: string
  referencia: string; observaciones: string; comprobante: string
}
export type Datos = { categorias: Categoria[]; conceptos: Concepto[]; pagos: Pago[]; imprevistos: number }
export type Estado = 'Sin pagar' | 'Pago parcial' | 'Liquidado' | 'Vencido'
export type Fila = Concepto & { costo: number; pagado: number; pendiente: number; estado: Estado }

export const BODA = '2027-01-30'
export const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
export const dias = (desde: string, hasta: string) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86400000)

const formato = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
export const pesos = (c: number) => formato.format(c / 100)
export const aTexto = (c: number | '') => (c === '' ? '' : (c / 100).toFixed(2).replace(/\.00$/, ''))

/** "1,234.50" o "$1234" a centavos. Regresa null si no es un importe válido. */
export function aCentavos(texto: string): number | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(texto.replace(/[$,\s]/g, ''))
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null
}

export function filas(d: Datos, hoy = hoyMx()): Fila[] {
  const abonos = new Map<string, number>()
  d.pagos.forEach((p) => abonos.set(p.concepto, (abonos.get(p.concepto) ?? 0) + p.importe_centavos))
  return d.conceptos.map((c) => {
    const costo = c.definitivo_centavos === '' ? c.presupuesto_centavos : c.definitivo_centavos
    const pagado = abonos.get(c.id) ?? 0
    const estado: Estado = pagado >= costo ? 'Liquidado' : c.limite && c.limite < hoy ? 'Vencido' : pagado ? 'Pago parcial' : 'Sin pagar'
    return { ...c, costo, pagado, pendiente: Math.max(costo - pagado, 0), estado }
  }).sort((a, b) => a.orden - b.orden)
}

export function resumen(d: Datos, hoy = hoyMx()) {
  const f = filas(d, hoy)
  const suma = (k: 'costo' | 'pagado' | 'pendiente') => f.reduce((s, x) => s + x[k], 0)
  const total = suma('costo'), pagado = suma('pagado'), pendiente = suma('pendiente')
  const fondo = Math.round((total * d.imprevistos) / 100)
  return {
    total, pagado, pendiente, fondo, totalConFondo: total + fondo, pendienteConFondo: pendiente + fondo,
    porcentaje: total ? Math.min(100, ((total - pendiente) / total) * 100) : 0,
    dias: dias(hoy, BODA),
    categorias: [...d.categorias].sort((a, b) => a.orden - b.orden).map((c) => {
      const g = f.filter((x) => x.categoria === c.id)
      return { ...c, costo: g.reduce((s, x) => s + x.costo, 0), pagado: g.reduce((s, x) => s + x.pagado, 0), pendiente: g.reduce((s, x) => s + x.pendiente, 0) }
    }),
    proximos: f.filter((x) => x.limite && x.pendiente > 0).sort((a, b) => a.limite.localeCompare(b.limite)),
  }
}
