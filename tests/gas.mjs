// Imitación mínima de Google Apps Script para probar el backend en la computadora.
import fs from 'node:fs'
export const CLAVE = 'clave-de-prueba-123'
export function crear(semilla = '') {
  const hojas = { Respuestas: [['h']], Familias: [['h']] }, props = { CLAVE }, cache = {}
  const texto = (v) => (typeof v === 'string' ? v.replace(/^'/, '') : v)
  const hoja = (n) => ({
    getDataRange: () => ({ getValues: () => hojas[n].map((r) => [...r]) }),
    appendRow: (r) => hojas[n].push(r.map(texto)),
    getLastRow: () => hojas[n].length,
    deleteRow: (i) => hojas[n].splice(i - 1, 1),
    getRange: (f, c, nf, nc) => ({
      setValues: (v) => v.forEach((r, i) => { hojas[n][f - 1 + i] = r.map(texto) }),
      clearContent: () => hojas[n].splice(f - 1, nf),
    }),
  })
  let id = 0
  const g = {
    SpreadsheetApp: { getActive: () => ({ getSheetByName: (n) => (hojas[n] ? hoja(n) : null), insertSheet: (n) => ((hojas[n] = []), hoja(n)) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k], setProperty: (k, v) => { props[k] = v } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k], put: (k, v) => { cache[k] = v } }) },
    ContentService: { MimeType: {}, createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }) },
    Utilities: { getUuid: () => `u${++id}-xxxxxxxxxxxx`, formatDate: (d) => d.toISOString().slice(0, 10) },
    MailApp: { getRemainingDailyQuota: () => 0, sendEmail() {} },
  }
  const raiz = new URL('..', import.meta.url)
  const codigo = ['apps-script/Code.gs', 'apps-script/Presupuesto.gs'].map((f) => fs.readFileSync(new URL(f, raiz), 'utf8')).join('\n') + '\n' + semilla
  const doPost = new Function(...Object.keys(g), `${codigo}\nreturn doPost`)(...Object.values(g))
  const post = (d) => doPost({ postData: { contents: JSON.stringify(d) } })
  return { hojas, post, api: (op, datos, clave = CLAVE) => post({ accion: 'presupuesto', clave, op, datos }) }
}
