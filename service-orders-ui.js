import { readOrderPdf, compareMaintenance, buildReviewPrompt } from './service-orders.js';

const ML = window.MotoLog;
const fileInput = document.querySelector('#historyPdf');
const statusLine = document.querySelector('#historyPdfStatus');
const preview = document.querySelector('#historyPdfPreview');
const currency = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const orderLabel = status => status === 'En-Proceso' ? 'En proceso' : status;
const cleanPlate = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function findOrder(moto, order) {
  return moto.events.find(event => event.maintenance?.orderNumber === order.orderNumber &&
    (event.fecha === order.date || event.maintenance.serviceOrder?.documentNumber === order.documentNumber));
}

function showPreview(report, motoKey, sourceName) {
  const moto = ML.loadStore().motos[motoKey];
  if (!moto || (cleanPlate(moto.meta.plate) && cleanPlate(moto.meta.plate) !== report.plate)) {
    throw new Error(`El PDF corresponde a la placa ${report.plate}. Selecciona esa moto antes de importar.`);
  }
  preview.hidden = false;
  element('p', `Destino: ${moto.meta.name} · Placa del PDF: ${report.plate}. El informe no trae kilometraje.`, preview);
  const billed = report.orders.filter(order => order.status === 'Facturada').reduce((sum, order) => sum + order.total, 0);
  element('p', `${report.orders.length} órdenes · Facturado: ${currency.format(billed)}${report.reportedTotal !== null ? ` · Total general del PDF: ${currency.format(report.reportedTotal)}` : ''}`, preview);
  const selectedOrders = [];
  report.orders.forEach(order => {
    const existing = findOrder(moto, order);
    const detail = element('details', '', preview);
    element('summary', `Orden ${order.orderNumber} · ${order.date} · ${orderLabel(order.status)} · ${currency.format(order.total)}`, detail);
    const label = element('label', '', detail);
    const checkbox = element('input', '', label);
    checkbox.type = 'checkbox';
    checkbox.checked = !existing;
    checkbox.disabled = !!existing;
    label.append(existing ? ' Ya está guardada' : ' Incluir esta orden');
    selectedOrders.push({ order, checkbox });
    if (order.notes) element('p', order.notes, detail);
    const items = element('ul', '', detail);
    order.items.forEach(item => element('li', `${item.referencia} · ${item.nombre} × ${item.cantidad} · ${currency.format(item.total)}`, items));
    if (Math.abs(order.total - order.items.reduce((sum, item) => sum + item.total, 0)) > 0.01) {
      element('p', 'La suma de los renglones difiere del total impreso. Revisa la orden.', detail);
    }
  });
  const button = element('button', 'Guardar órdenes seleccionadas', preview);
  button.type = 'button';
  button.disabled = !selectedOrders.some(({ checkbox }) => checkbox.checked);
  preview.onchange = () => { button.disabled = !selectedOrders.some(({ checkbox }) => checkbox.checked); };
  button.onclick = () => {
    const store = ML.loadStore();
    const target = store.motos[motoKey];
    if (!target || ML.getMotoKey(store) !== motoKey || (cleanPlate(target.meta.plate) && cleanPlate(target.meta.plate) !== report.plate)) {
      statusLine.textContent = 'Cambió la moto seleccionada. Vuelve a abrir el PDF para confirmar el destino.';
      return;
    }
    const additions = selectedOrders.filter(({ order, checkbox }) => checkbox.checked && !findOrder(target, order));
    if (!additions.length) {
      statusLine.textContent = 'Las órdenes seleccionadas ya están guardadas.';
      return;
    }
    const created = new Date().toISOString();
    target.events.push(...additions.map(({ order }) => ({
      id: `work-order-${report.plate}-${order.orderNumber}-${order.documentNumber}`,
      tipo: 'mantenimiento', fecha: order.date, km: 0, created_at: created,
      descripcion: `Orden ${order.orderNumber} · ${order.title}`,
      costo: order.status === 'Facturada' ? order.total : null,
      maintenance: {
        mode: 'service_order', tipo: 'sin_clasificar', taller: '', checklist: {}, orderNumber: order.orderNumber,
        serviceOrder: {
          status: order.status, documentNumber: order.documentNumber, sourcePlate: report.plate,
          supportName: sourceName, items: order.items, total: order.total, technicianNotes: order.notes
        }
      }
    })));
    if (!target.meta.plate) target.meta.plate = report.plate;
    if (!ML.saveStore(store)) {
      statusLine.textContent = 'No se pudo guardar el historial. Los registros anteriores siguen disponibles.';
      return;
    }
    statusLine.textContent = `Se agregaron ${additions.length} órdenes. Puedes consultarlas en Historial.`;
    preview.hidden = true;
    preview.replaceChildren();
    ML.fullRender();
  };
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const motoKey = ML.getMotoKey(ML.loadStore());
  fileInput.disabled = true;
  preview.hidden = true;
  preview.replaceChildren();
  statusLine.textContent = 'Leyendo las órdenes del PDF…';
  try {
    const report = await readOrderPdf(file);
    showPreview(report, motoKey, file.name);
    statusLine.textContent = 'Revisa el destino y las órdenes seleccionadas.';
  } catch (error) {
    statusLine.textContent = `No se pudo importar. ${error.message}`;
  } finally {
    fileInput.value = '';
    fileInput.disabled = false;
  }
});

window.addEventListener('motolog:order-detail', ({ detail: { event, history, container } }) => {
  element('h3', 'Comparación con el historial', container);
  const order = event.maintenance?.serviceOrder;
  if (order?.status && order.status !== 'Facturada') {
    element('p', 'La orden sigue abierta. Confirma con el taller cuáles trabajos se realizaron y qué valor se facturó.', container);
  }
  const matches = compareMaintenance(event, history);
  if (matches.length) {
    const list = element('ul', '', container);
    matches.forEach(({ item, previous, previousItem, days, km }) => {
      element('li', `${item.nombre} · Orden ${previous.maintenance.orderNumber || 'sin número'} del ${previous.fecha} · ${days} días${km === null ? '' : ` · ${km.toLocaleString('es-CO')} km`} · Unitario anterior ${currency.format(previousItem.valorUnitario)}, actual ${currency.format(item.valorUnitario)}.`, list);
    });
    element('p', 'Si el cambio ya se había hecho, pregunta qué desgaste o medición motivó repetirlo y si aplica garantía.', container);
  } else {
    element('p', 'Sin coincidencias de código o nombre con órdenes anteriores registradas. Pide al taller el diagnóstico y el soporte de los cargos que quieras aclarar.', container);
  }
  if (!event.km) element('p', 'Kilometraje sin registrar. La comparación usa fechas.', container);
  const prompt = buildReviewPrompt(event, history);
  const model = globalThis.LanguageModel;
  if (model) {
    const options = {
      expectedInputs: [{ type: 'text', languages: ['es'] }],
      expectedOutputs: [{ type: 'text', languages: ['es'] }]
    };
    const analyze = element('button', 'Analizar con IA del navegador', container);
    analyze.type = 'button';
    analyze.hidden = true;
    model.availability(options).then(availability => {
      analyze.hidden = availability === 'unavailable';
    }).catch(() => {});
    const reply = element('p', '', container);
    reply.className = 'reviewReply';
    reply.setAttribute('role', 'status');
    analyze.onclick = async () => {
      analyze.disabled = true;
      reply.textContent = 'Preparando el análisis en este dispositivo…';
      let session;
      try {
        session = await model.create(options);
        reply.textContent = await session.prompt(prompt);
      } catch {
        reply.textContent = 'No se pudo generar el análisis en el navegador. Puedes copiar la consulta para ChatGPT.';
      } finally {
        session?.destroy();
        analyze.disabled = false;
      }
    };
  }
  const button = element('button', 'Copiar consulta para ChatGPT', container);
  button.type = 'button';
  const message = element('p', '', container);
  message.setAttribute('role', 'status');
  button.onclick = async () => {
    try {
      if (window.MotoLogAndroid) window.MotoLogAndroid.copyReview(prompt);
      else await navigator.clipboard.writeText(prompt);
      message.textContent = 'Consulta copiada. Pégala en ChatGPT para revisar el diagnóstico, los cargos y las preguntas para el taller.';
    } catch {
      const area = element('textarea', '', container);
      area.value = prompt;
      area.readOnly = true;
      area.setAttribute('aria-label', 'Consulta para ChatGPT');
      area.select();
      message.textContent = 'Selecciona y copia la consulta.';
    }
  };
});
