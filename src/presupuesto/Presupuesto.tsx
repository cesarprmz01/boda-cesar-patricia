import { useCallback, useEffect, useRef, useState } from 'react'
import { Reorder, useDragControls } from 'framer-motion'
import { config } from '../config'
import { aCentavos, aTexto, filas, hoyMx, pesos, resumen, type Categoria, type Datos, type Estado, type Fila, type Pago } from './calculos'
import { xlsx } from './exportar'
import { Categorias, FormConcepto, Pagos, Panel, type Enviar } from './Formularios'

const COLORES = ['#b49a65', '#6b7040', '#8d99a0', '#7a6030', '#a9ad7a', '#d3bf94', '#56606a', '#9c7a55', '#c6c2b4', '#4f5330', '#29241f']
const TONO: Record<Estado, string> = {
  'Sin pagar': 'bg-stone-200 text-stone-800', 'Pago parcial': 'bg-amber-100 text-amber-900',
  Liquidado: 'bg-lime-100 text-lime-900', Vencido: 'bg-red-100 text-red-900',
}
type Abierto = { tipo: 'concepto'; id?: string } | { tipo: 'pagos'; id: string } | { tipo: 'categorias' } | null
type Borrado = { pregunta: string; op: string; id: string } | null

export default function Presupuesto({ clave }: { clave: string }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [abierto, setAbierto] = useState<Abierto>(null)
  const [borrado, setBorrado] = useState<Borrado>(null)
  const [filtro, setFiltro] = useState({ categoria: '', proveedor: '', estado: '' })
  const enCurso = useRef(false)

  const enviar: Enviar = useCallback(async (op, carga) => {
    if (enCurso.current) { setError('Espera a que termine de guardar y vuelve a intentar.'); return false }
    enCurso.current = true
    setOcupado(true)
    setError('')
    try {
      const r = await (await fetch(config.confirmacion.servicio, { method: 'POST', body: JSON.stringify({ accion: 'presupuesto', clave, op, datos: carga }) })).json()
      // Un servidor sin actualizar trata la petición como una confirmación y responde «Puedes registrar…».
      if (!r.conceptos) { setError(!r.error || r.error.startsWith('Puedes registrar') ? 'El presupuesto todavía no está activado en el servidor.' : r.error); return false }
      setDatos(r)
      return true
    } catch {
      setError('No se pudo conectar. Revisa tu internet y actualiza antes de repetir el cambio.')
      return false
    } finally {
      enCurso.current = false
      setOcupado(false)
    }
  }, [clave])

  useEffect(() => { enviar('leer', {}) }, [enviar])

  if (!datos) return (
    <div className="mt-8">
      <p role="status">{error || 'Cargando presupuesto…'}</p>
      {error && <button className="boton mt-4" onClick={() => enviar('leer', {})}>Reintentar</button>}
    </div>
  )

  const r = resumen(datos)
  const todas = filas(datos)
  const categorias = r.categorias
  const conGasto = categorias.filter((c) => c.costo > 0)
  const proveedores = [...new Set(todas.map((f) => f.proveedor).filter(Boolean))].sort()
  const filtrando = !!(filtro.categoria || filtro.proveedor || filtro.estado)
  const visibles = todas.filter((f) => (!filtro.categoria || f.categoria === filtro.categoria) && (!filtro.proveedor || f.proveedor === filtro.proveedor) && (!filtro.estado || f.estado === filtro.estado))
  const actual = abierto && 'id' in abierto ? todas.find((f) => f.id === abierto.id) : undefined
  const nombreCat = (id: string) => categorias.find((c) => c.id === id)?.nombre ?? ''

  function excel() {
    const n = (c: number) => c / 100
    const bytes = xlsx([
      { nombre: 'Resumen', dinero: [1], filas: [['Indicador', 'Importe'], ['Presupuesto total', n(r.total)], ['Total pagado', n(r.pagado)], ['Saldo pendiente', n(r.pendiente)], [`Imprevistos (${datos!.imprevistos}%)`, n(r.fondo)], ['Presupuesto con imprevistos', n(r.totalConFondo)], ['Pendiente con imprevistos', n(r.pendienteConFondo)]] },
      { nombre: 'Conceptos', dinero: [2, 3, 4, 5], filas: [['Concepto', 'Categoría', 'Presupuesto', 'Costo', 'Pagado', 'Pendiente', 'Estado', 'Tipo', 'Fecha límite', 'Proveedor', 'Contacto', 'Notas'], ...todas.map((f) => [f.nombre, nombreCat(f.categoria), n(f.presupuesto_centavos), n(f.costo), n(f.pagado), n(f.pendiente), f.estado, f.tipo, f.limite, f.proveedor, f.contacto, f.notas])] },
      { nombre: 'Pagos', dinero: [1], filas: [['Concepto', 'Importe', 'Fecha', 'Método', 'Referencia', 'Observaciones', 'Comprobante'], ...datos!.pagos.map((p) => [todas.find((f) => f.id === p.concepto)?.nombre ?? '', n(p.importe_centavos), p.fecha, p.metodo, p.referencia, p.observaciones, p.comprobante])] },
    ])
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    a.download = 'Presupuesto boda.xlsx'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }

  let ang = 0
  const dona = conGasto.map((c) => {
    const desde = ang
    ang += (c.costo / r.total) * 100
    return `${COLORES[categorias.indexOf(c) % COLORES.length]} ${desde}% ${ang}%`
  }).join(', ')

  const pedirBorrar = {
    concepto: (f: Fila) => setBorrado({ pregunta: `¿Eliminar «${f.nombre}» y sus pagos?`, op: 'borrarConcepto', id: f.id }),
    pago: (p: Pago) => setBorrado({ pregunta: `¿Eliminar el pago de ${pesos(p.importe_centavos)}?`, op: 'borrarPago', id: p.id }),
    categoria: (c: Categoria) => setBorrado({ pregunta: `¿Eliminar «${c.nombre}»? Sus conceptos pasan a «Otros».`, op: 'borrarCategoria', id: c.id }),
  }
  const fila = (f: Fila, mover: boolean) => (
    <Concepto key={f.id} f={f} mover={mover} categorias={categorias} enviar={enviar}
      editar={() => { setError(''); setAbierto({ tipo: 'concepto', id: f.id }) }}
      pagar={() => { setError(''); setAbierto({ tipo: 'pagos', id: f.id }) }}
      borrar={() => pedirBorrar.concepto(f)}
      reordenar={(paso) => {
        const ids = todas.filter((x) => x.categoria === f.categoria).map((x) => x.id)
        const i = ids.indexOf(f.id), j = i + paso
        if (j < 0 || j >= ids.length) return
        ;[ids[i], ids[j]] = [ids[j], ids[i]]
        enviar('reordenar', { ids })
      }} />
  )

  return (
    <div className="mt-6 text-left">
      <div className="no-print">
        {error && !abierto && !borrado && <p role="alert" className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md border border-red-800/40 bg-red-100 px-3 py-2 text-red-900">{error} <button type="button" className="min-h-11 underline" onClick={() => setError('')}>Cerrar</button></p>}
        <p role="status" className="h-5 text-center text-[14px] text-bronce">{ocupado ? 'Guardando…' : ''}</p>

        <section aria-label="Resumen" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Tarjeta titulo="Presupuesto total" valor={pesos(r.total)} />
          <Tarjeta titulo="Total pagado" valor={pesos(r.pagado)} />
          <Tarjeta titulo="Saldo pendiente" valor={pesos(r.pendiente)} />
          <Tarjeta titulo={r.dias >= 0 ? 'Días para la boda' : 'Días desde la boda'} valor={String(Math.abs(r.dias))} />
          <div className="col-span-2 border border-dorado/60 bg-white/40 p-3">
            <p className="flex justify-between"><span>Liquidado</span><strong>{r.porcentaje.toFixed(1)}%</strong></p>
            <div role="progressbar" aria-label="Porcentaje liquidado" aria-valuenow={Math.round(r.porcentaje)} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-3 bg-champan"><div className="h-full bg-olivo" style={{ width: `${r.porcentaje}%` }} /></div>
          </div>
          <div className="col-span-2 border border-dorado/60 bg-white/40 p-3">
            <label className="flex items-center justify-between gap-2">Imprevistos %
              <input key={datos.imprevistos} inputMode="decimal" defaultValue={datos.imprevistos} className="w-20 border-b border-dorado bg-transparent text-right"
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                onBlur={async (e) => { const el = e.currentTarget, v = Number(el.value.replace(',', '.')); if (el.value.trim() === '' || Number.isNaN(v)) el.value = String(datos.imprevistos); else if (v !== datos.imprevistos && !(await enviar('ajustes', { imprevistos: v }))) el.value = String(datos.imprevistos) }} />
            </label>
            <p className="flex justify-between"><span>Fondo</span><strong>{pesos(r.fondo)}</strong></p>
          </div>
          <Tarjeta titulo="Total con imprevistos" valor={pesos(r.totalConFondo)} ancho />
          <Tarjeta titulo="Pendiente con imprevistos" valor={pesos(r.pendienteConFondo)} ancho />
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section>
            <h2 className="text-[22px] font-semibold">Gastos por categoría</h2>
            {r.total > 0 && <div aria-hidden className="mx-auto my-3 h-40 w-40 rounded-full" style={{ background: `conic-gradient(${dona})`, mask: 'radial-gradient(circle, transparent 46%, #000 47%)' }} />}
            <ul className="text-[16px]">
              {conGasto.map((c) => <li key={c.id} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0" style={{ background: COLORES[categorias.indexOf(c) % COLORES.length] }} /><span className="flex-1">{c.nombre}</span><span>{pesos(c.costo)}</span><span className="w-12 text-right text-bronce">{((c.costo / r.total) * 100).toFixed(0)}%</span></li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-[22px] font-semibold">Avance de pagos</h2>
            {conGasto.map((c) => (
              <div key={c.id} className="mt-2 text-[15px]">
                <p className="flex justify-between gap-2"><span>{c.nombre}</span><span className="text-bronce">{pesos(c.pagado)} de {pesos(c.costo)}</span></p>
                <div className="h-2 bg-champan"><div className="h-full bg-olivo" style={{ width: `${Math.min(100, (c.pagado / c.costo) * 100)}%` }} /></div>
              </div>
            ))}
          </section>
        </div>

        <section className="mt-6">
          <h2 className="text-[22px] font-semibold">Próximos pagos</h2>
          <ul className="divide-y divide-dorado/40">
            {r.proximos.slice(0, 6).map((f) => <li key={f.id} className="flex justify-between gap-2 py-1"><span>{f.nombre} <span className={f.estado === 'Vencido' ? 'text-red-900' : 'text-bronce'}>{f.estado === 'Vencido' ? 'venció' : 'vence'} {f.limite}</span></span><strong>{pesos(f.pendiente)}</strong></li>)}
            {!r.proximos.length && <li className="text-bronce">Agrega fechas límite a tus conceptos para verlos aquí.</li>}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-[26px] font-semibold">Conceptos</h2>
          <div className="flex flex-wrap gap-2">
            <button className="boton" onClick={() => { setError(''); setAbierto({ tipo: 'concepto' }) }}>Agregar concepto</button>
            <button className="boton boton-claro" onClick={() => { setError(''); setAbierto({ tipo: 'categorias' }) }}>Categorías</button>
            <button className="boton boton-claro" onClick={excel}>Excel</button>
            <button className="boton boton-claro" onClick={() => print()}>PDF</button>
            <button className="boton boton-claro" disabled={ocupado} onClick={() => enviar('leer', {})}>Actualizar</button>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <select aria-label="Filtrar por categoría" className="campo" value={filtro.categoria} onChange={(e) => setFiltro({ ...filtro, categoria: e.target.value })}><option value="">Todas las categorías</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
            <select aria-label="Filtrar por proveedor" className="campo" value={filtro.proveedor} onChange={(e) => setFiltro({ ...filtro, proveedor: e.target.value })}><option value="">Todos los proveedores</option>{proveedores.map((p) => <option key={p}>{p}</option>)}</select>
            <select aria-label="Filtrar por estado" className="campo" value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}><option value="">Todos los estados</option>{Object.keys(TONO).map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          {filtrando
            ? <ul>{visibles.map((f) => fila(f, false))}{!visibles.length && <li className="py-3 text-bronce">Ningún concepto coincide con el filtro.</li>}</ul>
            : categorias.map((c) => {
              const grupo = todas.filter((f) => f.categoria === c.id)
              return grupo.length ? <Grupo key={c.id} nombre={c.nombre} grupo={grupo} fila={fila} guardar={(ids) => enviar('reordenar', { ids })} /> : null
            })}
          {!todas.length && <p className="py-3 text-bronce">Todavía no hay conceptos. Agrega el primero.</p>}
        </section>
      </div>

      {/* Versión para imprimir o guardar como PDF */}
      <div className="solo-print">
        <h2>Presupuesto de boda, Patricia y César</h2>
        <p>Presupuesto {pesos(r.total)}. Pagado {pesos(r.pagado)}. Pendiente {pesos(r.pendiente)}. Imprevistos {datos.imprevistos}%: {pesos(r.fondo)}. Con imprevistos {pesos(r.totalConFondo)}.</p>
        <table><thead><tr><th>Concepto</th><th>Categoría</th><th>Costo</th><th>Pagado</th><th>Pendiente</th><th>Estado</th></tr></thead>
          <tbody>{todas.map((f) => <tr key={f.id}><td>{f.nombre}</td><td>{nombreCat(f.categoria)}</td><td>{pesos(f.costo)}</td><td>{pesos(f.pagado)}</td><td>{pesos(f.pendiente)}</td><td>{f.estado}</td></tr>)}</tbody></table>
      </div>

      {abierto?.tipo === 'concepto' && (
        <Panel titulo={actual ? 'Editar concepto' : 'Nuevo concepto'} cerrar={() => setAbierto(null)} error={error}>
          <FormConcepto inicial={actual} categorias={categorias} enviar={enviar} ocupado={ocupado} listo={() => setAbierto(null)} />
        </Panel>
      )}
      {abierto?.tipo === 'pagos' && actual && (
        <Panel titulo={`Pagos de ${actual.nombre}`} cerrar={() => setAbierto(null)} error={error}>
          <Pagos concepto={actual} pagos={datos.pagos.filter((p) => p.concepto === actual.id)} enviar={enviar} ocupado={ocupado} borrar={pedirBorrar.pago} />
        </Panel>
      )}
      {abierto?.tipo === 'categorias' && (
        <Panel titulo="Categorías" cerrar={() => setAbierto(null)} error={error}>
          <Categorias categorias={categorias} enviar={enviar} ocupado={ocupado} borrar={pedirBorrar.categoria} />
        </Panel>
      )}
      {borrado && (
        <Panel titulo="Confirmar" cerrar={() => setBorrado(null)} error={error}>
          <p className="mb-4">{borrado.pregunta}</p>
          <button className="boton w-full" disabled={ocupado} onClick={async () => { if (await enviar(borrado.op, { id: borrado.id })) setBorrado(null) }}>Sí, eliminar</button>
          <button className="boton boton-claro mt-2 w-full" onClick={() => setBorrado(null)}>Cancelar</button>
        </Panel>
      )}
    </div>
  )
}

function Tarjeta({ titulo, valor, ancho }: { titulo: string; valor: string; ancho?: boolean }) {
  return <div className={`border border-dorado/60 bg-white/40 p-3 ${ancho ? 'col-span-2' : ''}`}><p className="text-[15px] text-bronce">{titulo}</p><p className="text-[22px] font-semibold leading-tight">{valor}</p></div>
}

function Grupo({ nombre, grupo, fila, guardar }: { nombre: string; grupo: Fila[]; fila: (f: Fila, mover: boolean) => React.ReactNode; guardar: (ids: string[]) => Promise<boolean> }) {
  const firma = grupo.map((f) => f.id).join()
  const [orden, setOrden] = useState(firma.split(','))
  const ultimo = useRef(orden)
  useEffect(() => { const ids = firma.split(','); setOrden(ids); ultimo.current = ids }, [firma])
  const soltar = async () => {
    if (ultimo.current.join() !== firma && !(await guardar(ultimo.current))) setOrden(firma.split(','))
  }
  return (
    <div className="mt-4">
      <h3 className="border-b border-dorado text-[19px] font-semibold text-bronce">{nombre}</h3>
      <Reorder.Group axis="y" values={orden} onReorder={(v: string[]) => { ultimo.current = v; setOrden(v) }}>
        {orden.map((id) => { const f = grupo.find((x) => x.id === id); return f ? <Arrastrable key={id} id={id} soltar={soltar}>{fila(f, true)}</Arrastrable> : null })}
      </Reorder.Group>
    </div>
  )
}

function Arrastrable({ id, soltar, children }: { id: string; soltar: () => void; children: React.ReactNode }) {
  const control = useDragControls()
  return (
    <Reorder.Item value={id} dragListener={false} dragControls={control} onDragEnd={soltar} as="li">
      <div onPointerDown={(e) => { if ((e.target as HTMLElement).closest('[data-asa]')) control.start(e) }}>{children}</div>
    </Reorder.Item>
  )
}

function Concepto({ f, mover, categorias, enviar, editar, pagar, borrar, reordenar }: {
  f: Fila; mover: boolean; categorias: Categoria[]; enviar: Enviar
  editar: () => void; pagar: () => void; borrar: () => void; reordenar: (paso: number) => void
}) {
  const guardar = (cambio: object) => enviar('guardarConcepto', { ...f, ...cambio })
  const rapido = (k: 'presupuesto_centavos' | 'definitivo_centavos', etiqueta: string) => (
    <label className="text-[14px] text-bronce">{etiqueta}
      <input key={`${k}${f[k]}`} inputMode="decimal" defaultValue={aTexto(f[k])} placeholder="Igual" aria-label={`${etiqueta} de ${f.nombre}`}
        className="block w-full border-b border-dorado/60 bg-transparent text-[18px] text-tinta"
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={async (e) => {
          const el = e.currentTarget, v = k === 'definitivo_centavos' && !el.value.trim() ? '' : aCentavos(el.value)
          if (v === null || (v !== f[k] && !(await guardar({ [k]: v })))) el.value = aTexto(f[k])
        }} />
    </label>
  )
  return (
    <div className="my-2 border border-dorado/50 bg-marfil p-3 md:grid md:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_auto] md:items-center md:gap-3">
      <div className="flex items-start gap-2">
        {mover && <button type="button" data-asa aria-label={`Mover ${f.nombre} (arrastra o usa las flechas)`} className="h-11 w-8 shrink-0 cursor-grab touch-none text-[22px] text-dorado"
          onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); reordenar(e.key === 'ArrowUp' ? -1 : 1) } }}>⠿</button>}
        <div className="min-w-0 flex-1">
          <p className="break-words font-semibold leading-tight">{f.nombre}</p>
          <p className="text-[14px] text-bronce">{[f.tipo, f.proveedor, f.limite && `vence ${f.limite}`].filter(Boolean).join(', ')}</p>
          {f.notas && <p className="text-[14px] break-words">{f.notas}</p>}
          <span className={`inline-block rounded-full px-2 text-[13px] ${TONO[f.estado]}`}>{f.estado}</span>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-3 md:contents">
        {rapido('presupuesto_centavos', 'Presupuesto')}
        {rapido('definitivo_centavos', 'Definitivo')}
        <p className="text-[14px] text-bronce">Pagado<span className="block text-[18px] text-tinta">{pesos(f.pagado)}</span></p>
        <p className="text-[14px] text-bronce">Pendiente<span className="block text-[18px] text-tinta">{pesos(f.pendiente)}</span></p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 text-[16px] md:mt-0 md:w-44">
        <button className="min-h-11 font-semibold underline" onClick={pagar}>Pagos</button>
        <button className="min-h-11 underline" onClick={editar}>Editar</button>
        <button className="min-h-11 text-red-900 underline" onClick={borrar}>Eliminar</button>
        <select aria-label={`Categoría de ${f.nombre}`} className="min-h-11 w-full border-b border-dorado/60 bg-transparent md:w-full" value={f.categoria} onChange={(e) => guardar({ categoria: e.target.value })}>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>
      {f.pendiente > 0 && <Abono f={f} enviar={enviar} />}
    </div>
  )
}

/** Abono rápido desde la tarjeta, con la fecha de hoy. Método y referencia se completan en «Pagos». */
function Abono({ f, enviar }: { f: Fila; enviar: Enviar }) {
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)
  return (
    <form className="mt-2 md:col-span-full" onSubmit={async (e) => {
      e.preventDefault()
      const importe = aCentavos(texto)
      if (!importe) return setAviso('Escribe un importe mayor a cero.')
      if (importe > f.pendiente) return setAviso(`Solo faltan ${pesos(f.pendiente)}. Si el costo subió, cambia el definitivo.`)
      setAviso('')
      setGuardando(true)
      if (await enviar('guardarPago', { concepto: f.id, importe_centavos: importe, fecha: hoyMx() })) {
        setTexto('')
        setAviso(`Abono de ${pesos(importe)} registrado.`)
      }
      setGuardando(false)
    }}>
      <div className="flex gap-2 md:max-w-sm">
        <input inputMode="decimal" value={texto} onChange={(e) => { setTexto(e.target.value); setAviso('') }} placeholder="Abono $" aria-label={`Abono para ${f.nombre}`}
          className="min-h-11 min-w-0 flex-1 border-b border-dorado bg-transparent text-[18px]" />
        <button className="boton" disabled={guardando || !texto.trim()}>{guardando ? 'Guardando…' : 'Abonar'}</button>
      </div>
      {aviso && <p role="status" className="text-[15px] text-bronce">{aviso}</p>}
    </form>
  )
}
