/**
 * Confirmaciones con control de cupos. Gratis, dentro de Google Sheets.
 * Hojas:
 *   Familias:  token | familia | cupos
 *   Respuestas: fecha | clave | familia | nombre | correo | asiste
 */
function doGet(e) {
  const f = buscar(e.parameter.f);
  return json(f ? { ok: true, nombre: f.nombre, cupos: f.cupos } : { ok: false });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const f = d.f ? buscar(d.f) : null;
    if (d.f && !f) return json({ ok: false, error: 'Este enlace no es válido.' });
    const max = f ? f.cupos : 6;
    const personas = Array.isArray(d.personas) ? d.personas : [];
    if (!personas.length || personas.length > max) return json({ ok: false, error: 'Puedes registrar hasta ' + max + ' persona(s).' });
    const limpio = function (v, n) { return String(v || '').trim().slice(0, n); };
    const correo = limpio(personas[0].correo, 120).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(correo) || personas.some(function (p) { return !limpio(p.nombre, 80); })) {
      return json({ ok: false, error: 'Revisa los nombres y el correo.' });
    }
    const clave = f ? f.token : correo;
    const hoja = SpreadsheetApp.getActive().getSheetByName('Respuestas');
    // Una nueva respuesta reemplaza la anterior del mismo enlace o correo.
    const filas = hoja.getDataRange().getValues();
    for (var i = filas.length - 1; i > 0; i--) if (String(filas[i][1]) === clave) hoja.deleteRow(i + 1);
    personas.forEach(function (p) {
      // El apóstrofo evita que un texto se interprete como fórmula.
      hoja.appendRow([new Date(), "'" + clave, f ? f.nombre : '', "'" + limpio(p.nombre, 80), "'" + limpio(p.correo, 120), d.asiste === true ? 'Sí' : 'No']);
    });
    return json({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function buscar(token) {
  if (!token) return null;
  const filas = SpreadsheetApp.getActive().getSheetByName('Familias').getDataRange().getValues().slice(1);
  const r = filas.find(function (x) { return String(x[0]) === String(token); });
  return r ? { token: String(r[0]), nombre: String(r[1]), cupos: Number(r[2]) } : null;
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
