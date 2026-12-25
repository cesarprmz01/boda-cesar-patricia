/** @OnlyCurrentDoc */
/**
 * Confirmaciones con control de cupos. Gratis, dentro de Google Sheets.
 * Hojas:
 *   Familias:  token | familia | cupos
 *   Respuestas: fecha | clave | familia | nombre | correo | asiste
 *   Visitas:    fecha | dispositivo (código al azar, anónimo)
 */
/** Ejecutar una vez desde el editor: crea las hojas y sus encabezados. */
function preparar() {
  const libro = SpreadsheetApp.getActive();
  [['Respuestas', ['fecha', 'clave', 'familia', 'nombre', 'correo', 'asiste']], ['Familias', ['token', 'familia', 'cupos']]]
    .forEach(function (h) {
      if (!libro.getSheetByName(h[0])) libro.insertSheet(h[0]).appendRow(h[1]);
    });
}

function doGet(e) {
  const f = buscar(e.parameter.f);
  return json(f ? { ok: true, nombre: f.nombre, cupos: f.cupos } : { ok: false });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.accion === 'lista') return lista(d.clave, d.id);
    if (d.accion === 'presupuesto') return presupuesto(d);
    if (d.accion === 'visita') return visita(d.id, d.ip, d.equipo);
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
    // Si alguna persona (por nombre o correo) o este enlace ya confirmó, se avisa y no se duplica.
    const norma = function (v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    const correos = personas.map(function (p) { return norma(p.correo); }).filter(String);
    const nombres = personas.map(function (p) { return norma(limpio(p.nombre, 80)); });
    const filas = hoja.getDataRange().getValues();
    const coincide = function (r) {
      return (f && String(r[1]) === clave) || correos.indexOf(norma(r[4])) >= 0 || nombres.indexOf(norma(r[3])) >= 0;
    };
    if (filas.slice(1).some(function (r) { return r[5] === 'Sí' && coincide(r); })) return json({ ok: false, yaRegistrado: true });
    // Quien antes respondió que no, puede cambiar su respuesta.
    for (var i = filas.length - 1; i > 0; i--) if (coincide(filas[i])) hoja.deleteRow(i + 1);
    personas.forEach(function (p) {
      // El apóstrofo evita que un texto se interprete como fórmula.
      hoja.appendRow([new Date(), "'" + clave, f ? f.nombre : '', "'" + limpio(p.nombre, 80), "'" + limpio(p.correo, 120), d.asiste === true ? 'Sí' : 'No', "'" + codigo(d.id), "'" + soloIp(d.ip)]);
    });
    var enviado = false;
    // Si el correo falla, la confirmación ya quedó guardada.
    if (d.asiste === true) try { enviado = avisar(personas); } catch (err) { console.error(err); }
    return json({ ok: true, correo: enviado });
  } finally {
    lock.releaseLock();
  }
}

/** Acceso solo para los novios: regresa la respuesta de rechazo, o null si la clave es correcta. */
function negar(clave) {
  const real = PropertiesService.getScriptProperties().getProperty('CLAVE') || '';
  const cache = CacheService.getScriptCache();
  const fallos = Number(cache.get('fallos') || 0);
  if (fallos >= 10) return json({ ok: false, error: 'Demasiados intentos. Espera 10 minutos.' });
  if (real.length < 12 || clave !== real) {
    cache.put('fallos', String(fallos + 1), 600);
    return json({ ok: false, error: 'Clave incorrecta.' });
  }
  return null;
}

/** Lista para los novios. La clave vive en Propiedades del script (CLAVE), nunca en la web. */
function lista(clave, id) {
  const negado = negar(clave);
  if (negado) return negado;
  const filas = SpreadsheetApp.getActive().getSheetByName('Respuestas').getDataRange().getValues().slice(1);
  // Quien entra con la clave queda marcado como admin (también sus visitas anteriores).
  const props = PropertiesService.getScriptProperties();
  const admins = JSON.parse(props.getProperty('ADMINS') || '[]');
  if (codigo(id) && admins.indexOf(codigo(id)) < 0) {
    admins.push(codigo(id));
    props.setProperty('ADMINS', JSON.stringify(admins));
  }
  const visitas = hojaVisitas().getDataRange().getValues().slice(1);
  const ids = {};
  visitas.forEach(function (r) { ids[r[1]] = true; });
  // Cruce: el código del celular con el correo con el que se confirmó desde él.
  const correos = {};
  filas.forEach(function (r) { if (r[6] && !correos[r[6]]) correos[r[6]] = String(r[4]); });
  const grupos = {};
  visitas.forEach(function (r) {
    if (!r[2]) return; // visitas anteriores al aviso: solo cuentan en el total
    const k = r[1] || r[2];
    if (!grupos[k]) grupos[k] = { id: r[1], ips: {}, veces: 0, fechas: [] };
    grupos[k].ips[r[2]] = true;
    grupos[k].veces++;
    grupos[k].fechas.unshift(r[0]); // la más reciente primero
    grupos[k].ip = String(r[2]);
    if (r[3]) grupos[k].tipo = String(r[3]);
  });
  // Primero por celular (seguro). Si no, por IP (probable: una red Wi-Fi la comparten varios).
  const tabla = Object.keys(grupos).map(function (k) {
    const g = grupos[k];
    var correo = correos[g.id] || '';
    if (!correo) {
      const posibles = filas.filter(function (r) { return r[7] && g.ips[r[7]]; }).map(function (r) { return String(r[4]); })
        .filter(function (c, i, todos) { return c && todos.indexOf(c) === i; });
      if (posibles.length) correo = posibles.join(', ') + ' (probable)';
    }
    return { correo: correo, tipo: admins.indexOf(String(g.id)) >= 0 ? 'Admin' : 'Guest', equipo: ((g.tipo || 'Equipo') + ' ' + String(g.id).slice(0, 4)).trim(), ip: g.ip, veces: g.veces, fechas: g.fechas.slice(0, 200) };
  }).sort(function (a, b) { return b.veces - a.veces; });
  return json({ ok: true,
    respuestas: filas.map(function (r) {
      return { fecha: r[0], nombre: String(r[3]), correo: String(r[4]), asiste: r[5] === 'Sí' };
    }),
    tabla: tabla,
    visitas: { total: visitas.length, dispositivos: Object.keys(ids).length, ultima: visitas.length ? visitas[visitas.length - 1][0] : null }
  });
}

/** Cuenta una apertura de la invitación, sin datos de la persona. */
function visita(id, ip, equipo) {
  hojaVisitas().appendRow([new Date(), "'" + codigo(id), "'" + (soloIp(ip) || '-'), "'" + String(equipo || '').replace(/[^A-Za-z]/g, '').slice(0, 10)]);
  return json({ ok: true });
}

function soloIp(ip) {
  return String(ip || '').replace(/[^0-9a-f.:]/gi, '').slice(0, 45);
}

function codigo(id) {
  return String(id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
}

function hojaVisitas() {
  const libro = SpreadsheetApp.getActive();
  var hoja = libro.getSheetByName('Visitas');
  if (!hoja) { hoja = libro.insertSheet('Visitas'); hoja.appendRow(['fecha', 'dispositivo', 'ip', 'equipo']); }
  return hoja;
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

// Correo que recibe copia de cada confirmación. Se escribe solo en el editor: este repositorio es público.
const COPIA = '';

/** Correo de confirmación con las personas registradas y los datos de la boda. */
function avisar(personas) {
  // Solo letras en los nombres: así nadie puede usar el formulario para mandar enlaces ajenos.
  const nombres = personas.map(function (p) {
    return String(p.nombre || '').replace(/[^A-Za-zÀ-ÿ' -]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  });
  const correos = personas.map(function (p) { return String(p.correo || '').trim().toLowerCase().slice(0, 120); })
    .filter(function (c, i, todos) { return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(c) && todos.indexOf(c) === i; });
  if (!correos.length || MailApp.getRemainingDailyQuota() < correos.length + (COPIA ? 1 : 0)) return false;
  const texto = [
    '¡Gracias por confirmar tu asistencia!',
    '',
    'Personas registradas:',
    nombres.map(function (n) { return '• ' + n; }).join('\n'),
    '',
    'Boda de Patricia y César',
    'Sábado 30 de enero de 2027',
    '',
    'Ceremonia religiosa · 16:00',
    'Templo del Señor de la Misericordia, La Loma de Valladolid, Aguascalientes',
    'https://www.google.com/maps/search/?api=1&query=22.012028,-102.309056',
    '',
    'Recepción · 18:00',
    'Tendenza Terraza/Jardín, San Miguel de Díaz 140, Jesús María, Ags.',
    'https://www.google.com/maps/search/?api=1&query=Tendenza+Terraza+Jardin+San+Miguel+de+Diaz+140+Jesus+Maria',
    '',
    'Cena 18:15 · Baile 20:00',
    'Código de vestimenta: libre',
    '',
    'Invitación: https://cesarprmz01.github.io/boda-cesar-patricia/',
    '',
    '¡Te esperamos!'
  ].join('\n');
  correos.forEach(function (c, i) {
    const opciones = { name: 'Patricia y César', htmlBody: plantilla(nombres) };
    if (i === 0 && COPIA) opciones.bcc = COPIA; // una sola copia por confirmación
    MailApp.sendEmail(c, 'Tu asistencia a la boda de Patricia y César', texto, opciones);
  });
  return true;
}

/** Diseño del correo. */
function plantilla(nombres) {
  const web = 'https://cesarprmz01.github.io/boda-cesar-patricia/';
  const serif = "font-family:'Cormorant Garamond',Georgia,serif;color:#29241F;";
  const script = "font-family:'Great Vibes','Snell Roundhand',Georgia,serif;font-weight:400;color:#29241F;";
  const regla = '<div style="width:70px;border-top:1px solid #B49A65;margin:26px auto"></div>';
  function lugar(titulo, hora, sitio, dir, mapa) {
    return regla + '<div style="font-size:24px;color:#8a7140">' + titulo + '</div><div style="font-size:34px">' + hora + '</div>' +
      '<div style="font-size:19px;font-weight:bold">' + sitio + '</div><div style="font-size:17px">' + dir + '</div>' +
      '<div style="margin-top:14px"><a href="' + mapa + '" style="display:inline-block;border:1px solid #B49A65;border-radius:30px;padding:10px 24px;color:#29241F;text-decoration:none;font-size:16px">Cómo llegar</a></div>';
  }
  return '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Great+Vibes&display=swap" rel="stylesheet">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E5D5BB"><tr><td align="center" style="padding:24px 10px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F8F4EB" style="max-width:520px;border:1px solid #B49A65">' +
    '<tr><td align="center" style="padding:30px 22px;text-align:center;line-height:1.45;' + serif + '">' +
    '<h1 style="' + script + 'font-size:46px;line-height:1.1;margin:8px 0 4px">Patricia &amp; César</h1>' +
    '<div style="font-size:20px">Sábado 30 de enero de 2027</div>' + regla +
    '<div style="font-size:22px">¡Gracias por confirmar tu asistencia!</div>' +
    '<div style="margin-top:18px;font-size:17px;color:#8a7140">Lugares reservados para</div>' +
    nombres.map(function (n) { return '<div style="font-size:24px;font-weight:bold">' + n + '</div>'; }).join('') +
    lugar('Ceremonia religiosa', '16:00', 'Templo del Señor de la Misericordia', 'La Loma de Valladolid, Aguascalientes', 'https://www.google.com/maps/search/?api=1&amp;query=22.012028,-102.309056') +
    lugar('Recepción', '18:00', 'Tendenza Terraza/Jardín', 'San Miguel de Díaz 140, Jesús María, Ags.', 'https://www.google.com/maps/search/?api=1&amp;query=Tendenza+Terraza+Jardin+San+Miguel+de+Diaz+140+Jesus+Maria') +
    regla + '<div style="font-size:19px">Cena 18:15 &nbsp;|&nbsp; Baile 20:00<br>Código de vestimenta: libre</div>' +
    '<div style="margin-top:26px"><a href="' + web + '" style="display:inline-block;background:#29241F;border-radius:30px;padding:13px 30px;color:#F8F4EB;text-decoration:none;font-size:17px">Ver invitación</a></div>' +
    '<div style="' + script + 'font-size:36px;margin-top:28px">¡Te esperamos!</div>' +
    '</td></tr></table></td></tr></table>';
}
