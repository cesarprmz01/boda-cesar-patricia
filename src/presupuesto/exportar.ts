// Excel (.xlsx) sin librerías: un ZIP sin compresión con el XML mínimo.
type Celda = string | number
export type Hoja = { nombre: string; filas: Celda[][]; dinero: number[] }

const esc = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const letra = (i: number) => String.fromCharCode(65 + i)
const tabla = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (b: Uint8Array) => { let c = ~0; for (const x of b) c = tabla[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }

function zip(archivos: [string, string][]): Uint8Array<ArrayBuffer> {
  const partes: Uint8Array[] = [], indice: Uint8Array[] = []
  let pos = 0
  const bloque = (n: number, campos: [number, number, number][]) => {
    const b = new Uint8Array(n), v = new DataView(b.buffer)
    campos.forEach(([o, bytes, x]) => (bytes === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true)))
    return b
  }
  for (const [nombre, xml] of archivos) {
    const n = new TextEncoder().encode(nombre), d = new TextEncoder().encode(xml), c = crc(d)
    const local = bloque(30, [[0, 4, 0x04034b50], [4, 2, 20], [12, 2, 33], [14, 4, c], [18, 4, d.length], [22, 4, d.length], [26, 2, n.length]])
    indice.push(bloque(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [14, 2, 33], [16, 4, c], [20, 4, d.length], [24, 4, d.length], [28, 2, n.length], [42, 4, pos]]), n)
    partes.push(local, n, d)
    pos += 30 + n.length + d.length
  }
  const largo = indice.reduce((s, x) => s + x.length, 0)
  const fin = bloque(22, [[0, 4, 0x06054b50], [8, 2, archivos.length], [10, 2, archivos.length], [12, 4, largo], [16, 4, pos]])
  const todo = [...partes, ...indice, fin]
  const salida = new Uint8Array(todo.reduce((s, x) => s + x.length, 0))
  todo.reduce((o, x) => (salida.set(x, o), o + x.length), 0)
  return salida
}

export function xlsx(hojas: Hoja[]) {
  const ns = 'http://schemas.openxmlformats.org'
  const hoja = (h: Hoja) => `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${ns}/spreadsheetml/2006/main"><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="12" width="18" customWidth="1"/></cols><sheetData>${h.filas.map((f, i) => `<row r="${i + 1}">${f.map((v, j) => {
    const ref = letra(j) + (i + 1)
    // Los textos van como texto en línea: nunca se interpretan como fórmulas.
    return typeof v === 'number' ? `<c r="${ref}"${h.dinero.includes(j) ? ' s="1"' : ''}><v>${v}</v></c>`
      : `<c r="${ref}" t="inlineStr"${i === 0 ? ' s="2"' : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`
  }).join('')}</row>`).join('')}</sheetData></worksheet>`
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${hojas.map((h, i) => `<sheet name="${esc(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${ns}/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="${ns}/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="164" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...hojas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, hoja(h)]),
  ])
}
