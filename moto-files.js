const ML = window.MotoLog;
const byId = id => document.getElementById(id);
const form = byId('motoFileForm');
const fileInput = byId('motoFileInput');
const status = byId('motoFilesStatus');
const list = byId('motoFilesList');
const categories = byId('motoFileType');
const viewer = byId('motoFileViewer');
const content = byId('motoFileContent');
const viewerStatus = byId('motoFileViewerStatus');
const previous = byId('motoFilePrevious');
const next = byId('motoFileNext');
const zoom = byId('motoFileZoom');
const counter = byId('motoFilePage');
const unlock = byId('motoFileUnlock');
const password = byId('motoFilePassword');
const showPassword = byId('motoFileShowPassword');
const maxBytes = 20 * 1024 * 1024;
let database;
let currentView;
let listRevision = 0;

function openDatabase() {
  if (database) return database;
  database = new Promise((resolve, reject) => {
    const request = indexedDB.open('MotoLogFiles', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('documents', { keyPath: 'id' });
      store.createIndex('moto', 'moto');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => {
    database = undefined;
    throw error;
  });
  return database;
}

async function useDocuments(mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('documents', mode);
    const request = operation(tx.objectStore('documents'));
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error || new Error('Almacenamiento interrumpido.'));
  });
}

function make(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function makeButton(text, parent, click) {
  const button = make('button', text, parent);
  button.type = 'button';
  button.className = 'ghost';
  button.addEventListener('click', click);
  return button;
}

async function detectType(file) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const starts = (...signature) => signature.every((code, index) => bytes[index] === code);
  const ascii = new TextDecoder().decode(bytes);
  if (ascii.startsWith('%PDF-')) return 'application/pdf';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
  throw new Error('Elige un archivo PDF, JPG, PNG o WebP válido.');
}

async function renderFiles(store = ML.loadStore()) {
  const revision = ++listRevision;
  const moto = ML.getMoto(store);
  byId('motoFilesVehicle').textContent = [moto.meta.name, moto.meta.plate].filter(Boolean).join(' · ');
  list.replaceChildren();
  try {
    const key = ML.getMotoKey(store);
    const files = await useDocuments('readonly', docs => docs.index('moto').getAll(key));
    if (revision !== listRevision) return;
    if (!files.length) {
      make('li', 'Esta moto aún no tiene archivos guardados.', list);
      return;
    }
    files.sort((a, b) => b.created - a.created).forEach(doc => {
      const item = make('li', '', list);
      const info = make('div', '', item);
      const type = [...categories.options].find(option => option.value === doc.category);
      make('strong', type?.textContent || 'Otro documento', info);
      make('span', doc.name, info);
      const actions = make('div', '', item);
      makeButton('Abrir', actions, () => openDocument(doc));
      const remove = makeButton('Quitar', actions, async () => {
        if (!confirm('¿Quitar este archivo de MotoLog? Tu archivo original se conserva.')) return;
        remove.disabled = true;
        try {
          await useDocuments('readwrite', docs => docs.delete(doc.id));
          status.textContent = 'Archivo quitado.';
          await renderFiles();
        } catch {
          status.textContent = 'No se pudo quitar el archivo.';
          remove.disabled = false;
        }
      });
      remove.setAttribute('aria-label', `Quitar ${doc.name}`);
    });
  } catch {
    if (revision === listRevision) make('li', 'No se pudo acceder a los archivos guardados.', list);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file) {
    status.textContent = 'Elige un PDF o una foto para guardar.';
    fileInput.focus();
    return;
  }
  if (file.size > maxBytes) {
    status.textContent = 'El archivo supera los 20 MB.';
    return;
  }
  const category = categories.value;
  const submit = form.querySelector('button[type="submit"]');
  const key = ML.getMotoKey();
  submit.disabled = true;
  fileInput.disabled = true;
  status.textContent = 'Guardando archivo…';
  try {
    const type = await detectType(file);
    const store = ML.loadStore();
    if (ML.getMotoKey(store) !== key) throw new Error('Cambiaste de moto. Vuelve a elegir el archivo.');
    const { meta } = store.motos[key];
    await useDocuments('readwrite', docs => docs.add({
      id: crypto.randomUUID(), moto: key, category, name: file.name,
      created: Date.now(), data: file.slice(0, file.size, type)
    }));
    form.reset();
    status.textContent = `Archivo guardado para ${meta.name}.`;
    await renderFiles();
  } catch (error) {
    status.textContent = error.name === 'QuotaExceededError' ? 'No hay espacio para guardar el archivo.' : (error.message || 'No se pudo guardar el archivo.');
  } finally {
    submit.disabled = false;
    fileInput.disabled = false;
  }
});

async function renderPage(view, number) {
  if (view.rendering || currentView !== view) return;
  view.rendering = true;
  previous.disabled = next.disabled = true;
  viewerStatus.textContent = 'Abriendo página…';
  try {
    const page = await view.pdf.getPage(number);
    if (currentView !== view) return;
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(3, 1650 / Math.max(original.width, original.height)) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `Página ${number} de ${view.pdf.numPages}`);
    await page.render({ canvas, viewport }).promise;
    if (currentView !== view) return;
    content.replaceChildren(canvas);
    content.scrollTo(0, 0);
    view.page = number;
    counter.textContent = `${number} de ${view.pdf.numPages}`;
    viewerStatus.textContent = '';
    zoom.hidden = false;
  } catch {
    if (currentView === view) viewerStatus.textContent = 'No se pudo mostrar esta página del PDF.';
  } finally {
    view.rendering = false;
    if (currentView === view) {
      previous.disabled = view.page <= 1;
      next.disabled = view.page >= view.pdf.numPages;
    }
  }
}

function resetPasswordForm() {
  unlock.hidden = true;
  password.value = '';
  password.type = 'password';
  password.removeAttribute('aria-invalid');
  showPassword.setAttribute('aria-pressed', 'false');
  showPassword.textContent = 'Mostrar contraseña';
}

async function openDocument(doc) {
  const view = { page: 1 };
  currentView = view;
  resetPasswordForm();
  content.replaceChildren();
  content.classList.remove('is-zoomed');
  zoom.setAttribute('aria-pressed', 'false');
  zoom.textContent = 'Ampliar';
  previous.hidden = next.hidden = zoom.hidden = true;
  counter.textContent = '';
  viewerStatus.textContent = '';
  byId('motoFileViewerTitle').textContent = doc.name;
  viewer.showModal();
  if (doc.data.type !== 'application/pdf') {
    const photo = make('img', '', content);
    photo.alt = doc.name;
    view.url = URL.createObjectURL(doc.data);
    photo.addEventListener('load', () => { if (currentView === view) zoom.hidden = false; });
    photo.addEventListener('error', () => { if (currentView === view) viewerStatus.textContent = 'No se pudo mostrar esta imagen.'; });
    photo.src = view.url;
    return;
  }
  viewerStatus.textContent = 'Abriendo PDF…';
  try {
    const pdfjs = await import('./vendor/pdfjs/pdf.min.js');
    const data = await doc.data.arrayBuffer();
    if (currentView !== view) return;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.js', import.meta.url).href;
    view.task = pdfjs.getDocument({ data, isEvalSupported: false, useWasm: false });
    view.task.onPassword = (submitPassword, reason) => {
      if (currentView !== view) return;
      const wrong = reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD;
      view.submitPassword = submitPassword;
      unlock.hidden = false;
      password.setAttribute('aria-invalid', String(wrong));
      viewerStatus.textContent = wrong ? 'Contraseña incorrecta. Intenta de nuevo.' : 'Escribe la contraseña para abrir este PDF.';
      password.focus();
    };
    view.pdf = await view.task.promise;
    if (currentView !== view) return;
    previous.hidden = next.hidden = view.pdf.numPages < 2;
    await renderPage(view, 1);
  } catch (error) {
    if (currentView === view) {
      view.submitPassword = undefined;
      resetPasswordForm();
      viewerStatus.textContent = 'No se pudo abrir el PDF.';
    }
  }
}

unlock.addEventListener('submit', event => {
  event.preventDefault();
  const view = currentView;
  if (!view?.submitPassword || !password.value) return;
  const submit = view.submitPassword;
  const value = password.value;
  view.submitPassword = undefined;
  resetPasswordForm();
  viewerStatus.textContent = 'Abriendo PDF…';
  submit(value);
});
showPassword.addEventListener('click', () => {
  const visible = password.type === 'password';
  password.type = visible ? 'text' : 'password';
  showPassword.setAttribute('aria-pressed', String(visible));
  showPassword.textContent = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
});

previous.addEventListener('click', () => renderPage(currentView, currentView.page - 1));
next.addEventListener('click', () => renderPage(currentView, currentView.page + 1));
zoom.addEventListener('click', () => {
  const enlarged = content.classList.toggle('is-zoomed');
  zoom.textContent = enlarged ? 'Ajustar' : 'Ampliar';
  zoom.setAttribute('aria-pressed', String(enlarged));
});
viewer.addEventListener('close', () => {
  const view = currentView;
  currentView = undefined;
  resetPasswordForm();
  if (view?.url) URL.revokeObjectURL(view.url);
  view?.task?.destroy().catch(() => {});
  content.replaceChildren();
});

let shownMoto = ML.getMotoKey();
window.addEventListener('motolog:render', ({ detail }) => {
  const key = ML.getMotoKey(detail);
  if (shownMoto !== key) {
    shownMoto = key;
    form.reset();
    status.textContent = '';
  }
  renderFiles(detail);
});
window.addEventListener('motolog:moto-deleted', ({ detail }) => {
  if (!detail) return;
  useDocuments('readwrite', docs => {
    const cursor = docs.index('moto').openCursor(detail);
    cursor.onsuccess = () => {
      if (!cursor.result) return;
      cursor.result.delete();
      cursor.result.continue();
    };
  }).catch(() => {});
});
renderFiles();
