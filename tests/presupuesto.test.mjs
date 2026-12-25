import test from 'node:test'
import assert from 'node:assert/strict'
import { crear } from './gas.mjs'
import { aCentavos, filas, resumen } from '../src/presupuesto/calculos.ts'

// Datos inventados: los reales viven solo en el editor de Apps Script.
const SEMILLA = `function semillaPresupuesto() { return [['Lugar', 'Recepción', 1000, 100], ['Flores', 'Otros', 500, 0, 'nota']] }`

test('rechaza sin clave y bloquea intentos repetidos', () => {
  const { api } = crear(SEMILLA)
  assert.equal(api('leer', {}, 'mala-clave-000').error, 'Clave incorrecta.')
  for (let i = 0; i < 10; i++) api('leer', {}, 'mala-clave-000')
  assert.match(api('leer', {}).error, /Demasiados/)
})

test('la semilla carga una sola vez y no pisa cambios', () => {
  const { api } = crear(SEMILLA)
  let d = api('leer')
  assert.equal(d.categorias.length, 11)
  assert.equal(d.conceptos.length, 2)
  assert.equal(d.pagos.length, 1)
  assert.equal(d.pagos[0].fecha, '')
  assert.equal(d.pagos[0].metodo, '')
  d = api('guardarConcepto', { ...d.conceptos[0], nombre: 'Cambiado' })
  assert.equal(api('leer').conceptos[0].nombre, 'Cambiado')
  d.conceptos.forEach((c) => api('borrarConcepto', { id: c.id }))
  d = api('leer')
  assert.equal(d.conceptos.length, 0)
  assert.equal(d.pagos.length, 0)
})

test('los pagos recalculan totales y estados', () => {
  const { api } = crear(SEMILLA)
  let d = api('leer')
  assert.equal(resumen(d).pagado, 10000)
  assert.equal(resumen(d).fondo, 7500)
  d = api('guardarPago', { concepto: 'ini2', importe_centavos: 50000, fecha: '2026-12-24' })
  assert.equal(filas(d)[1].estado, 'Liquidado')
  const pago = d.pagos.at(-1)
  d = api('guardarPago', { ...pago, importe_centavos: 10001 })
  assert.equal(filas(d)[1].estado, 'Pago parcial')
  assert.equal(filas(d)[1].pendiente, 39999)
  d = api('borrarPago', { id: pago.id })
  assert.equal(filas(d)[1].estado, 'Sin pagar')
  d = api('guardarConcepto', { ...d.conceptos[1], limite: '2026-01-01' })
  assert.equal(filas(d, '2026-12-24')[1].estado, 'Vencido')
})

test('valida importes, fechas, enlaces y porcentaje', () => {
  const { api, hojas } = crear(SEMILLA)
  const c = api('leer').conceptos[0]
  for (const importe_centavos of [0, -1, 1.5, '100', 90001]) assert.equal(api('guardarPago', { concepto: c.id, importe_centavos }).ok, false)
  assert.equal(api('guardarPago', { concepto: c.id, importe_centavos: 100, fecha: '2026-02-30' }).ok, false)
  assert.equal(api('guardarPago', { concepto: c.id, importe_centavos: 100, comprobante: 'javascript:alert(1)' }).ok, false)
  assert.equal(api('guardarConcepto', { ...c, presupuesto_centavos: -5 }).ok, false)
  assert.equal(api('ajustes', { imprevistos: 101 }).ok, false)
  assert.equal(api('ajustes', { imprevistos: 10 }).imprevistos, 10)
  assert.equal(api('guardarConcepto', { ...c, nombre: '=1+1' }).conceptos[0].nombre, '=1+1')
  assert.equal(hojas.Conceptos[1][2], '=1+1') // guardado como texto, sin el apóstrofo visible
})

test('reordena, mueve y administra categorías sin perder conceptos', () => {
  const { api } = crear(SEMILLA)
  let d = api('leer')
  d = api('reordenar', { ids: ['ini2', 'ini1'] })
  assert.deepEqual(filas(d).map((f) => f.id), ['ini2', 'ini1'])
  d = api('guardarCategoria', { nombre: 'Viaje' })
  const viaje = d.categorias.at(-1)
  d = api('guardarConcepto', { ...d.conceptos[0], categoria: viaje.id })
  assert.equal(d.conceptos[0].categoria, viaje.id)
  d = api('borrarCategoria', { id: viaje.id })
  assert.equal(d.categorias.find((c) => c.id === d.conceptos[0].categoria).nombre, 'Otros')
  assert.equal(api('borrarCategoria', { id: 'cat11' }).ok, false)
})

test('lee importes escritos a la mexicana', () => {
  assert.equal(aCentavos('$1,234.50'), 123450)
  assert.equal(aCentavos('0.1'), 10)
  assert.equal(aCentavos('1.234'), null)
  assert.equal(aCentavos('-3'), null)
})

test('la invitación sigue confirmando y contando visitas', () => {
  const { post } = crear(SEMILLA)
  assert.equal(post({ accion: 'visita', id: 'a1', ip: '1.1.1.1', equipo: 'iPhone' }).ok, true)
  assert.equal(post({ asiste: true, id: 'a1', personas: [{ nombre: 'Ana', correo: 'ana@e.com' }] }).ok, true)
  const l = post({ accion: 'lista', clave: 'clave-de-prueba-123' })
  assert.equal(l.respuestas.length, 1)
  assert.equal(l.tabla[0].correo, 'ana@e.com')
})
