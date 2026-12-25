import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { aCentavos, aTexto, pesos, type Categoria, type Fila, type Pago } from './calculos'

export type Enviar = (op: string, datos: object) => Promise<boolean>

/** Panel lateral en computadora, hoja inferior en celular. */
export function Panel({ titulo, cerrar, error, children }: { titulo: string; cerrar: () => void; error: string; children: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [cerrar])
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-end bg-tinta/50 md:items-stretch" onClick={cerrar}>
      <div role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className="papel max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl p-5 text-left md:max-h-none md:w-[420px] md:rounded-none">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[24px] font-semibold">{titulo}</h2>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="h-11 w-11 text-[26px]">×</button>
        </div>
        {error && <p role="alert" className="mb-3 border border-red-800/40 bg-red-100/60 px-3 py-2 text-[16px] text-red-900">{error}</p>}
        {children}
      </div>
    </div>
  )
}

function Campo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return <label className="block"><span className="versalitas">{nombre}</span>{children}</label>
}

export function FormConcepto({ inicial, categorias, enviar, listo, ocupado }: { inicial?: Fila; categorias: Categoria[]; enviar: Enviar; listo: () => void; ocupado: boolean }) {
  const [v, setV] = useState({
    nombre: inicial?.nombre ?? '', categoria: inicial?.categoria ?? categorias[0]?.id ?? '',
    presupuesto: aTexto(inicial?.presupuesto_centavos ?? ''), definitivo: aTexto(inicial?.definitivo_centavos ?? ''),
    proveedor: inicial?.proveedor ?? '', contacto: inicial?.contacto ?? '', limite: inicial?.limite ?? '',
    notas: inicial?.notas ?? '', tipo: inicial?.tipo ?? 'Estimado',
  })
  const [error, setError] = useState('')
  const campo = (k: keyof typeof v) => ({ value: v[k], className: 'campo', onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }) })
  async function guardar(e: FormEvent) {
    e.preventDefault()
    const presupuesto = aCentavos(v.presupuesto), definitivo = v.definitivo.trim() ? aCentavos(v.definitivo) : ''
    if (presupuesto === null || definitivo === null) return setError('Escribe los importes solo con números, por ejemplo 1500.50')
    setError('')
    const { presupuesto: _p, definitivo: _d, ...resto } = v
    if (await enviar('guardarConcepto', { ...resto, id: inicial?.id, presupuesto_centavos: presupuesto, definitivo_centavos: definitivo })) listo()
  }
  return (
    <form onSubmit={guardar} className="space-y-3">
      <Campo nombre="Concepto"><input required maxLength={80} {...campo('nombre')} /></Campo>
      <Campo nombre="Categoría"><select {...campo('categoria')}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo nombre="Presupuesto"><input required inputMode="decimal" {...campo('presupuesto')} /></Campo>
        <Campo nombre="Costo definitivo"><input inputMode="decimal" placeholder="Opcional" {...campo('definitivo')} /></Campo>
      </div>
      <Campo nombre="Tipo de gasto"><select {...campo('tipo')}><option>Estimado</option><option>Confirmado</option></select></Campo>
      <Campo nombre="Proveedor"><input maxLength={80} {...campo('proveedor')} /></Campo>
      <Campo nombre="Contacto del proveedor"><input maxLength={120} placeholder="Teléfono o correo" {...campo('contacto')} /></Campo>
      <Campo nombre="Fecha límite de pago"><input type="date" {...campo('limite')} /></Campo>
      <Campo nombre="Notas"><textarea rows={3} maxLength={500} {...campo('notas')} /></Campo>
      {error && <p role="alert" className="text-red-900">{error}</p>}
      <button className="boton w-full" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar concepto'}</button>
    </form>
  )
}

export function Pagos({ concepto, pagos, enviar, ocupado, borrar }: { concepto: Fila; pagos: Pago[]; enviar: Enviar; ocupado: boolean; borrar: (p: Pago) => void }) {
  const vacio = { id: '', importe: '', fecha: '', metodo: '', referencia: '', observaciones: '', comprobante: '' }
  const [v, setV] = useState(vacio)
  const [error, setError] = useState('')
  const campo = (k: keyof typeof v) => ({ value: v[k], className: 'campo', onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }) })
  async function guardar(e: FormEvent) {
    e.preventDefault()
    const importe = aCentavos(v.importe)
    if (!importe) return setError('Escribe un importe mayor a cero.')
    setError('')
    const { importe: _i, ...resto } = v
    if (await enviar('guardarPago', { ...resto, concepto: concepto.id, importe_centavos: importe })) setV(vacio)
  }
  return (
    <>
      <p>Costo {pesos(concepto.costo)}. Pagado {pesos(concepto.pagado)}. Falta <strong>{pesos(concepto.pendiente)}</strong>.</p>
      <ul className="my-3 divide-y divide-dorado/40">
        {pagos.map((p) => (
          <li key={p.id} className="py-2 text-[17px]">
            <div className="flex justify-between gap-2"><strong>{pesos(p.importe_centavos)}</strong><span>{p.fecha || 'Sin fecha'}</span></div>
            <p className="break-words text-bronce">{[p.metodo || 'Método sin registrar', p.referencia, p.observaciones].filter(Boolean).join(', ')}</p>
            {p.comprobante.startsWith('https://') && <a className="underline" href={p.comprobante} target="_blank" rel="noopener noreferrer">Ver comprobante</a>}
            <div className="flex gap-4">
              <button type="button" className="min-h-11 underline" onClick={() => setV({ id: p.id, importe: aTexto(p.importe_centavos), fecha: p.fecha, metodo: p.metodo, referencia: p.referencia, observaciones: p.observaciones, comprobante: p.comprobante })}>Editar</button>
              <button type="button" className="min-h-11 text-red-900 underline" onClick={() => borrar(p)}>Eliminar</button>
            </div>
          </li>
        ))}
        {!pagos.length && <li className="py-2 text-bronce">Todavía no hay pagos.</li>}
      </ul>
      <form onSubmit={guardar} className="space-y-3 border-t border-dorado pt-3">
        <h3 className="text-[20px] font-semibold">{v.id ? 'Editar pago' : 'Registrar pago'}</h3>
        <div className="grid grid-cols-2 gap-3">
          <Campo nombre="Importe"><input required inputMode="decimal" {...campo('importe')} /></Campo>
          <Campo nombre="Fecha"><input type="date" {...campo('fecha')} /></Campo>
        </div>
        <Campo nombre="Método"><select {...campo('metodo')}><option value="">Sin especificar</option><option>Efectivo</option><option>Transferencia</option><option>Tarjeta de débito</option><option>Tarjeta de crédito</option><option>Depósito</option></select></Campo>
        <Campo nombre="Referencia"><input maxLength={80} {...campo('referencia')} /></Campo>
        <Campo nombre="Observaciones"><input maxLength={300} {...campo('observaciones')} /></Campo>
        <Campo nombre="Enlace al comprobante"><input type="url" maxLength={300} placeholder="https:// (foto en tu Drive)" {...campo('comprobante')} /></Campo>
        {error && <p role="alert" className="text-red-900">{error}</p>}
        <button className="boton w-full" disabled={ocupado}>{ocupado ? 'Guardando…' : v.id ? 'Guardar cambios' : 'Registrar pago'}</button>
        {v.id && <button type="button" className="min-h-11 w-full underline" onClick={() => setV(vacio)}>Cancelar edición</button>}
      </form>
    </>
  )
}

export function Categorias({ categorias, enviar, ocupado, borrar }: { categorias: Categoria[]; enviar: Enviar; ocupado: boolean; borrar: (c: Categoria) => void }) {
  const [nueva, setNueva] = useState('')
  return (
    <>
      <ul className="divide-y divide-dorado/40">
        {categorias.map((c) => (
          <li key={`${c.id}-${c.nombre}`} className="flex items-center gap-2 py-1">
            {c.nombre === 'Otros' ? <span className="flex-1 py-2">Otros</span> : <>
              <input aria-label={`Nombre de ${c.nombre}`} className="campo flex-1" maxLength={40} defaultValue={c.nombre}
                onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== c.nombre) enviar('guardarCategoria', { id: c.id, nombre: n }) }} />
              <button type="button" className="min-h-11 text-red-900 underline" onClick={() => borrar(c)}>Eliminar</button>
            </>}
          </li>
        ))}
      </ul>
      <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await enviar('guardarCategoria', { nombre: nueva })) setNueva('') }}>
        <input aria-label="Nueva categoría" required maxLength={40} placeholder="Nueva categoría" className="campo" value={nueva} onChange={(e) => setNueva(e.target.value)} />
        <button className="boton" disabled={ocupado}>Agregar</button>
      </form>
    </>
  )
}
