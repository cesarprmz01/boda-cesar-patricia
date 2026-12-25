/**
 * Presupuesto de la boda (solo novios). Importes SIEMPRE en centavos enteros.
 * Hojas: Categorias, Conceptos, Pagos, Ajustes. Los datos iniciales van en
 * Semilla.gs, que existe solo en el editor (no se publica en el repositorio).
 */
const TABLAS = {
  Categorias: ['id', 'nombre', 'orden'],
  Conceptos: ['id', 'categoria', 'nombre', 'presupuesto_centavos', 'definitivo_centavos', 'proveedor', 'contacto', 'limite', 'notas', 'tipo', 'orden'],
  Pagos: ['id', 'concepto', 'importe_centavos', 'fecha', 'metodo', 'referencia', 'observaciones', 'comprobante'],
  Ajustes: ['clave', 'valor']
};
const CATEGORIAS = ['Recepción', 'Música y entretenimiento', 'Ceremonia', 'Joyería', 'Vestimenta', 'Belleza',
  'Fotografía y video', 'Invitaciones', 'Alimentos y bebidas', 'Decoración y recuerdos', 'Otros'];
const NUMERICAS = ['orden', 'presupuesto_centavos', 'definitivo_centavos', 'importe_centavos'];

function presupuesto(d) {
  const negado = negar(d.clave);
  if (negado) return negado;
  try {
    migrar();
    const db = {};
    Object.keys(TABLAS).forEach(function (n) { db[n] = leer(n); });
    if (d.op !== 'leer') {
      const op = OPERACIONES[d.op];
      if (!op) throw new Error('Operación desconocida.');
      op(db, d.datos || {}).forEach(function (n) { escribir(n, db[n]); });
    }
    const ajuste = db.Ajustes.filter(function (a) { return a.clave === 'imprevistos'; })[0];
    return json({ ok: true, categorias: db.Categorias, conceptos: db.Conceptos, pagos: db.Pagos,
      imprevistos: ajuste ? Number(ajuste.valor) : 5 });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

/** Crea las hojas que falten y carga los datos iniciales una sola vez. */
function migrar() {
  const libro = SpreadsheetApp.getActive();
  const props = PropertiesService.getScriptProperties();
  Object.keys(TABLAS).forEach(function (n) {
    if (!libro.getSheetByName(n)) libro.insertSheet(n).appendRow(TABLAS[n]);
  });
  if (!leer('Categorias').length) {
    escribir('Categorias', CATEGORIAS.map(function (n, i) { return { id: 'cat' + (i + 1), nombre: n, orden: i }; }));
  }
  // La marca evita que se vuelvan a cargar, aunque borres o cambies conceptos.
  if (!props.getProperty('SEMILLA') && typeof semillaPresupuesto === 'function' && !leer('Conceptos').length) {
    const cats = leer('Categorias');
    const conceptos = [], pagos = [];
    semillaPresupuesto().forEach(function (s, i) {
      const cat = cats.filter(function (c) { return c.nombre === s[1]; })[0] || cats[cats.length - 1];
      const id = 'ini' + (i + 1);
      conceptos.push({ id: id, categoria: cat.id, nombre: s[0], presupuesto_centavos: s[2] * 100, definitivo_centavos: '',
        proveedor: '', contacto: '', limite: '', notas: s[4] || '', tipo: 'Estimado', orden: i });
      if (s[3]) pagos.push({ id: 'pago-' + id, concepto: id, importe_centavos: s[3] * 100, fecha: '', metodo: '',
        referencia: '', observaciones: 'Anticipo inicial', comprobante: '' });
    });
    escribir('Conceptos', conceptos);
    escribir('Pagos', pagos);
    props.setProperty('SEMILLA', '1');
  }
}

function leer(nombre) {
  const filas = SpreadsheetApp.getActive().getSheetByName(nombre).getDataRange().getValues().slice(1);
  return filas.filter(function (r) { return r[0] !== ''; }).map(function (r) {
    const o = {};
    TABLAS[nombre].forEach(function (col, i) {
      var v = r[i] === undefined ? '' : r[i];
      if (v instanceof Date) v = Utilities.formatDate(v, 'America/Mexico_City', 'yyyy-MM-dd');
      o[col] = NUMERICAS.indexOf(col) >= 0 ? (v === '' ? '' : Number(v)) : String(v);
    });
    return o;
  });
}

function escribir(nombre, objetos) {
  const hoja = SpreadsheetApp.getActive().getSheetByName(nombre);
  const cols = TABLAS[nombre];
  const antes = hoja.getLastRow();
  // El apóstrofo evita que un texto se interprete como fórmula o fecha.
  const filas = objetos.map(function (o) {
    return cols.map(function (c) { const v = o[c]; return typeof v === 'number' || v === '' || v === undefined ? (v === undefined ? '' : v) : "'" + v; });
  });
  if (filas.length) hoja.getRange(2, 1, filas.length, cols.length).setValues(filas);
  if (antes > filas.length + 1) hoja.getRange(filas.length + 2, 1, antes - filas.length - 1, cols.length).clearContent();
}

// ---------- Validaciones ----------
function texto(v, max) { return String(v === undefined || v === null ? '' : v).trim().slice(0, max); }
function requerido(v, max, campo) { const t = texto(v, max); if (!t) throw new Error('Falta ' + campo + '.'); return t; }
function centavos(v, campo) {
  if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || v < 0 || v > 100000000000) throw new Error('Importe no válido en ' + campo + '.');
  return v;
}
function fecha(v) {
  const t = texto(v, 10);
  if (!t) return '';
  const f = new Date(t + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || isNaN(f.getTime()) || f.toISOString().slice(0, 10) !== t) throw new Error('Fecha no válida.');
  return t;
}
function buscarId(filas, id, que) {
  const o = filas.filter(function (x) { return x.id === String(id); })[0];
  if (!o) throw new Error('Ya no existe ' + que + '. Actualiza la página.');
  return o;
}
function nuevoId() { return Utilities.getUuid().slice(0, 13); }
function costo(c) { return c.definitivo_centavos === '' ? c.presupuesto_centavos : c.definitivo_centavos; }
function siguiente(filas) { return filas.reduce(function (m, x) { return Math.max(m, x.orden + 1); }, 0); }

// Cada operación cambia `db` y regresa las hojas que hay que guardar.
const OPERACIONES = {
  guardarConcepto: function (db, x) {
    const actual = x.id ? buscarId(db.Conceptos, x.id, 'el concepto') : null;
    const c = {
      id: actual ? actual.id : nuevoId(),
      categoria: buscarId(db.Categorias, x.categoria, 'la categoría').id,
      nombre: requerido(x.nombre, 80, 'el nombre'),
      presupuesto_centavos: centavos(x.presupuesto_centavos, 'presupuesto'),
      definitivo_centavos: x.definitivo_centavos === '' || x.definitivo_centavos === null || x.definitivo_centavos === undefined ? '' : centavos(x.definitivo_centavos, 'costo definitivo'),
      proveedor: texto(x.proveedor, 80), contacto: texto(x.contacto, 120), limite: fecha(x.limite), notas: texto(x.notas, 500),
      tipo: x.tipo === 'Confirmado' ? 'Confirmado' : 'Estimado',
      orden: actual && actual.categoria === String(x.categoria) ? actual.orden : siguiente(db.Conceptos)
    };
    if (actual) db.Conceptos[db.Conceptos.indexOf(actual)] = c; else db.Conceptos.push(c);
    return ['Conceptos'];
  },
  borrarConcepto: function (db, x) {
    const c = buscarId(db.Conceptos, x.id, 'el concepto');
    db.Conceptos = db.Conceptos.filter(function (o) { return o !== c; });
    db.Pagos = db.Pagos.filter(function (p) { return p.concepto !== c.id; });
    return ['Conceptos', 'Pagos'];
  },
  reordenar: function (db, x) {
    (Array.isArray(x.ids) ? x.ids : []).forEach(function (id, i) { buscarId(db.Conceptos, id, 'el concepto').orden = i; });
    return ['Conceptos'];
  },
  guardarPago: function (db, x) {
    const actual = x.id ? buscarId(db.Pagos, x.id, 'el pago') : null;
    const c = buscarId(db.Conceptos, actual ? actual.concepto : x.concepto, 'el concepto');
    const importe = centavos(x.importe_centavos, 'importe');
    if (!importe) throw new Error('El importe debe ser mayor a cero.');
    const otros = db.Pagos.filter(function (p) { return p.concepto === c.id && p !== actual; })
      .reduce(function (s, p) { return s + p.importe_centavos; }, 0);
    if (otros + importe > costo(c)) throw new Error('El pago supera el costo del concepto. Actualiza primero el costo definitivo.');
    const comprobante = texto(x.comprobante, 300);
    if (comprobante && !/^https:\/\/\S+$/.test(comprobante)) throw new Error('El comprobante debe ser un enlace https://');
    const p = { id: actual ? actual.id : nuevoId(), concepto: c.id, importe_centavos: importe, fecha: fecha(x.fecha),
      metodo: texto(x.metodo, 40), referencia: texto(x.referencia, 80), observaciones: texto(x.observaciones, 300), comprobante: comprobante };
    if (actual) db.Pagos[db.Pagos.indexOf(actual)] = p; else db.Pagos.push(p);
    return ['Pagos'];
  },
  borrarPago: function (db, x) {
    const p = buscarId(db.Pagos, x.id, 'el pago');
    db.Pagos = db.Pagos.filter(function (o) { return o !== p; });
    return ['Pagos'];
  },
  guardarCategoria: function (db, x) {
    const nombre = requerido(x.nombre, 40, 'el nombre');
    const actual = x.id ? buscarId(db.Categorias, x.id, 'la categoría') : null;
    if (db.Categorias.some(function (c) { return c !== actual && c.nombre.toLowerCase() === nombre.toLowerCase(); })) throw new Error('Esa categoría ya existe.');
    if (actual && actual.nombre === 'Otros') throw new Error('«Otros» no se puede cambiar.');
    if (actual) actual.nombre = nombre; else db.Categorias.push({ id: nuevoId(), nombre: nombre, orden: siguiente(db.Categorias) });
    return ['Categorias'];
  },
  borrarCategoria: function (db, x) {
    const cat = buscarId(db.Categorias, x.id, 'la categoría');
    if (cat.nombre === 'Otros') throw new Error('«Otros» no se puede eliminar.');
    const otros = db.Categorias.filter(function (c) { return c.nombre === 'Otros'; })[0];
    // Sus conceptos no se pierden: pasan a «Otros».
    db.Conceptos.forEach(function (c) { if (c.categoria === cat.id) c.categoria = otros.id; });
    db.Categorias = db.Categorias.filter(function (c) { return c !== cat; });
    return ['Categorias', 'Conceptos'];
  },
  ajustes: function (db, x) {
    const v = x.imprevistos;
    if (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 100) throw new Error('El porcentaje debe estar entre 0 y 100.');
    db.Ajustes = [{ clave: 'imprevistos', valor: String(Math.round(v * 100) / 100) }];
    return ['Ajustes'];
  }
};
