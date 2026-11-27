/**
 * Venta de Garage · organizar fotos por producto
 *
 * Estructura en Drive:
 *   <carpeta principal>/Productos/<OBJETO>/            fotos y videos que se ven en la página
 *   <carpeta principal>/Productos/<OBJETO>/Archivado/  lo que NO se ve
 *
 * Menú "Venta de Garage" en el Sheet:
 *   1. Organizar carpetas (una sola vez): crea las carpetas y mueve cada foto a su Archivado.
 *   2. Sincronizar fotos: llena FOTO y VIDEO con lo que esté fuera de Archivado.
 *   3. Activar sincronización automática: corre la sincronización cada 10 minutos.
 *
 * Portada: el archivo cuyo nombre empiece con "portada" va primero. Si no hay, el orden es por nombre.
 * Videos: el primer video fuera de Archivado va a la columna VIDEO.
 */

// ID de tu carpeta principal en Drive: lo que aparece después de /folders/ en su link
const PRINCIPAL_ID = 'PEGA_AQUI_EL_ID_DE_TU_CARPETA';
const HOJA = 'VENTAS';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Venta de Garage')
    .addItem('Sincronizar fotos', 'sincronizar')
    .addSeparator()
    .addItem('Organizar carpetas (una sola vez)', 'organizar')
    .addItem('Activar sincronización automática', 'activarAuto')
    .addToUi();
}

function slug_(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Devuelve la subcarpeta; si hay duplicadas con el mismo nombre, las une en una sola.
function sub_(padre, nombre) {
  const it = padre.getFoldersByName(nombre);
  if (!it.hasNext()) return padre.createFolder(nombre);
  const keep = it.next();
  while (it.hasNext()) unir_(keep, it.next());
  return keep;
}

function unir_(keep, dup) {
  const fs = dup.getFiles();
  while (fs.hasNext()) fs.next().moveTo(keep);
  const ds = dup.getFolders();
  while (ds.hasNext()) {
    const d = ds.next();
    const ya = keep.getFoldersByName(d.getName());
    if (ya.hasNext()) unir_(ya.next(), d); else d.moveTo(keep);
  }
  dup.setTrashed(true); // queda vacía; va a la papelera, se puede recuperar
}

const VACIAS_ = ['de', 'del', 'la', 'el', 'con', 'o', 'y', 'mas', 'por', 'para', 'cm'];
function tokens_(s) { return slug_(s).split('-').filter(t => t && VACIAS_.indexOf(t) < 0); }

// Busca la fila cuyo OBJETO se parece más al prefijo del archivo (por palabras en común).
// Productos cuyo nombre en el Sheet cambió mucho respecto al nombre de las fotos.
const ALIAS_ = {
  // 'nombre-de-las-fotos': 'Nombre en el Sheet',
};

function buscar_(prefijo, filas) {
  const a = tokens_(ALIAS_[prefijo] || prefijo);
  let mejor = null, top = 0, top2 = 0;
  filas.forEach(f => {
    const b = f.tokens;
    const comunes = a.filter(t => b.indexOf(t) >= 0).length;
    const s1 = comunes / a.length, s2 = comunes / b.length;
    if (s1 > top || (s1 === top && s2 > top2)) { mejor = f; top = s1; top2 = s2; }
  });
  return top >= 0.6 ? mejor : null;
}

function hoja_() {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(HOJA) || ss.getSheets()[0];
}

function columnas_(sh) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => slug_(h));
  const col = n => head.findIndex(h => h === n) + 1;
  const c = {
    objeto: col('objeto'),
    foto: head.findIndex(h => h.includes('foto')) + 1,
    video: col('video'),
    portada: col('portada'),
    carpeta: col('carpeta'),
  };
  if (!c.carpeta) {
    c.carpeta = sh.getLastColumn() + 1;
    sh.getRange(1, c.carpeta).setValue('CARPETA');
  }
  return c;
}

function organizar() {
  const principal = DriveApp.getFolderById(PRINCIPAL_ID);
  const productos = sub_(principal, 'Productos');
  const anteriores = sub_(principal, '_anteriores');
  const sh = hoja_();
  const c = columnas_(sh);
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();

  const lista = [];
  filas.forEach((f, i) => {
    const nombre = String(f[c.objeto - 1]).trim();
    if (!nombre) return;
    const carpeta = sub_(productos, nombre);
    const arch = sub_(carpeta, 'Archivado');
    lista.push({ tokens: tokens_(nombre), arch: arch });
    sh.getRange(i + 2, c.carpeta).setValue(carpeta.getUrl());
  });

  let movidos = 0, viejos = 0;
  const sinCasa = [];
  const files = principal.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const n = f.getName();
    const m = n.match(/^(.+?)__/);
    if (m) {
      const fila = buscar_(m[1], lista);
      if (fila) { f.moveTo(fila.arch); movidos++; } else sinCasa.push(n);
    } else if (/^(r\d+|portada-)/i.test(n)) {
      f.moveTo(anteriores); viejos++;
    }
  }
  SpreadsheetApp.getUi().alert(
    `Listo: ${movidos} archivos en sus carpetas de Archivado, ${viejos} archivos viejos en _anteriores.` +
    (sinCasa.length ? `\nSin producto: ${sinCasa.slice(0, 10).join(', ')}` : ''));
}

function sincronizar() {
  const sh = hoja_();
  const c = columnas_(sh);
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const carpetas = sh.getRange(2, c.carpeta, n, 1).getValues();
  let cambios = 0;

  carpetas.forEach(([url], i) => {
    const m = String(url).match(/folders\/([\w-]+)/);
    if (!m) return;
    const fotos = [], videos = [];
    const it = DriveApp.getFolderById(m[1]).getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (f.isTrashed()) continue;
      const tipo = f.getMimeType();
      const item = { nombre: f.getName().toLowerCase(), link: `https://drive.google.com/file/d/${f.getId()}/view` };
      if (tipo.startsWith('image/')) fotos.push(item);
      else if (tipo.startsWith('video/')) videos.push(item);
    }
    if (!fotos.length && !videos.length) return; // carpeta vacía: no toca la fila
    const orden = (a, b) => (b.nombre.startsWith('portada') - a.nombre.startsWith('portada')) || a.nombre.localeCompare(b.nombre);
    fotos.sort(orden); videos.sort(orden);
    const fila = i + 2;
    sh.getRange(fila, c.foto).setValue(fotos.map(x => x.link).join(', '));
    if (c.video) sh.getRange(fila, c.video).setValue(videos.length ? videos[0].link : '');
    if (c.portada) sh.getRange(fila, c.portada).setValue('');
    cambios++;
  });
  return cambios;
}

function activarAuto() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sincronizar')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(10).create();
  SpreadsheetApp.getUi().alert('Listo: las fotos se sincronizan solas cada 10 minutos.');
}

function archivosDe_(carpeta) {
  const out = [];
  const add = (f, dentro) => { const it = f.getFiles(); while (it.hasNext()) out.push({ f: it.next(), arch: dentro }); };
  add(carpeta, false);
  const a = carpeta.getFoldersByName('Archivado');
  while (a.hasNext()) add(a.next(), true);
  return out;
}
