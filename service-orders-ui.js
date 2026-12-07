import { readOrderPdf, compareMaintenance, buildReviewPrompt, workshopQuestions, workshopPending } from './service-orders.js';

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
  element('p', `Destino: ${moto.meta.name} · Placa del PDF: ${report.plate}.`, preview);
  const billed = report.orders.filter(order => order.status === 'Facturada').reduce((sum, order) => sum + order.total, 0);
  element('p', `${report.orders.length} órdenes · Facturado: ${currency.format(billed)}${report.reportedTotal !== null ? ` · Total general del PDF: ${currency.format(report.reportedTotal)}` : ''}`, preview);
  const selectedOrders = [];
  const kmLabel = element('label', '', preview);
  kmLabel.className = 'check';
  const confirmKm = element('input', '', kmLabel);
  confirmKm.type = 'checkbox';
  kmLabel.append(' Confirmo que el número al final de cada orden es el kilometraje.');
  element('p', 'El informe muestra ese número sin etiqueta. Confírmalo solo si corresponde al odómetro. Las lecturas ya guardadas se conservan.', preview);
  report.orders.forEach(order => {
    const existing = findOrder(moto, order);
    const detail = element('details', '', preview);
    element('summary', `Orden ${order.orderNumber} · ${order.date} · ${orderLabel(order.status)} · ${currency.format(order.total)}`, detail);
    const label = element('label', '', detail);
    const checkbox = element('input', '', label);
    checkbox.type = 'checkbox';
    const reading = Number(order.documentNumber);
    const canFill = Number.isSafeInteger(reading) && reading > 0 && !existing?.km;
    checkbox.checked = !existing;
    checkbox.disabled = !!existing;
    label.append(existing ? (canFill ? ' Completar kilometraje de la orden guardada' : ' Ya está guardada') : ' Incluir esta orden');
    if (canFill) element('p', `Número al final de la orden: ${ML.fmtKm(reading)}`, detail);
    selectedOrders.push({ order, checkbox, existing, reading, canFill });
    if (order.notes) element('p', order.notes, detail);
    const items = element('ul', '', detail);
    order.items.forEach(item => element('li', `${item.referencia} · ${item.nombre} × ${item.cantidad} · ${currency.format(item.total)}`, items));
    if (Math.abs(order.total - order.items.reduce((sum, item) => sum + item.total, 0)) > 0.01) {
      element('p', 'La suma de los renglones difiere del total impreso. Revisa la orden.', detail);
    }
  });
  const button = element('button', 'Guardar órdenes seleccionadas', preview);
  button.type = 'button';
  const updateSelection = () => {
    for (const { checkbox, existing, canFill } of selectedOrders) {
      if (!existing) continue;
      checkbox.disabled = !canFill || !confirmKm.checked;
      if (checkbox.disabled) checkbox.checked = false;
    }
    button.disabled = !selectedOrders.some(({ checkbox }) => checkbox.checked);
  };
  confirmKm.addEventListener('change', () => {
    for (const { checkbox, existing, canFill } of selectedOrders) {
      if (existing && canFill) checkbox.checked = confirmKm.checked;
    }
  });
  preview.onchange = updateSelection;
  updateSelection();
  button.onclick = () => {
    const store = ML.loadStore();
    const target = store.motos[motoKey];
    if (!target || ML.getMotoKey(store) !== motoKey || (cleanPlate(target.meta.plate) && cleanPlate(target.meta.plate) !== report.plate)) {
      statusLine.textContent = 'Cambió la moto seleccionada. Vuelve a abrir el PDF para confirmar el destino.';
      return;
    }
    const additions = [];
    let completed = 0;
    const created = new Date().toISOString();
    for (const { order, checkbox, reading, canFill } of selectedOrders) {
      if (!checkbox.checked || checkbox.disabled) continue;
      const existing = findOrder(target, order);
      const km = confirmKm.checked && canFill ? reading : 0;
      if (!existing) additions.push({ order, km });
      else if (!existing.km && km) {
        existing.km = km;
        existing.updated_at = created;
        completed++;
      }
    }
    if (!additions.length && !completed) {
      statusLine.textContent = 'Las órdenes seleccionadas ya están guardadas.';
      return;
    }
    target.events.push(...additions.map(({ order, km }) => ({
      id: `work-order-${report.plate}-${order.orderNumber}-${order.documentNumber}`,
      tipo: 'mantenimiento', fecha: order.date, km, created_at: created,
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
    statusLine.textContent = [
      additions.length ? `Órdenes agregadas: ${additions.length}.` : '',
      completed ? `Lecturas completadas: ${completed}.` : '',
      'Puedes consultarlas en Historial.'
    ].filter(Boolean).join(' ');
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

async function copyText(text) {
  if (window.MotoLogAndroid) window.MotoLogAndroid.copyReview(text);
  else await navigator.clipboard.writeText(text);
}

function renderWorkshopFollowUp({ event, history, motoKey, followUp }) {
  const saved = event.workshopFollowUp || {};
  const byId = new Map(workshopQuestions(event, history).map(question => [question.id, question]));
  for (const [id, question] of Object.entries(saved.questions || {})) {
    if (!byId.has(id) && question?.text) byId.set(id, { id, title: question.title, text: question.text });
  }

  element('h3', 'Preguntas para el taller', followUp);
  element('p', 'Revisa las sugerencias, copia las pendientes y registra lo que te responda el taller.', followUp);
  const form = element('form', '', followUp);
  const rows = [...byId.values()].map(question => {
    const previous = saved.questions?.[question.id];
    const section = element('section', '', form);
    section.className = 'workshopQuestion';
    element('strong', question.title, section);
    element('p', question.text, section);
    const label = element('label', 'Estado ', section);
    const select = element('select', '', label);
    select.setAttribute('aria-label', `Estado: ${question.title}`);
    for (const [value, name] of [['pending', 'Por preguntar'], ['asked', 'En espera de respuesta'], ['answered', 'Resuelta']]) {
      const option = element('option', name, select);
      option.value = value;
    }
    select.value = previous?.state || 'pending';
    if (!select.value) select.value = 'pending';
    const details = element('details', '', section);
    element('summary', previous?.answer ? 'Ver o editar respuesta' : 'Anotar respuesta', details);
    const answer = element('textarea', '', details);
    answer.setAttribute('aria-label', `Respuesta: ${question.title}`);
    answer.rows = 2;
    answer.maxLength = 2000;
    answer.value = previous?.answer || '';
    return { question, select, answer };
  });
  const dateLabel = element('label', 'Volver a consultar el ', form);
  const date = element('input', '', dateLabel);
  date.type = 'date';
  date.value = saved.checkOn || '';
  element('p', 'La fecha aparece en Agenda y activa un aviso si tienes habilitadas las notificaciones de Android.', form);
  const actions = element('div', '', form);
  actions.className = 'actions';
  const copy = element('button', 'Copiar preguntas pendientes', actions);
  copy.type = 'button';
  copy.className = 'secondary';
  const save = element('button', 'Guardar seguimiento', actions);
  save.type = 'submit';
  const status = element('p', '', form);
  status.setAttribute('role', 'status');

  copy.onclick = async () => {
    const pending = rows.filter(row => row.select.value !== 'answered');
    if (!pending.length) {
      status.textContent = 'Todas las preguntas están resueltas.';
      return;
    }
    const orderLabel = event.maintenance?.orderNumber ? ` la orden ${event.maintenance.orderNumber}` : ' el mantenimiento';
    const message = `Hola, antes de cerrar${orderLabel} quisiera confirmar lo siguiente:\n\n` +
      pending.map(({ question }, index) => `${index + 1}. ${question.text}`).join('\n\n');
    try {
      await copyText(message);
      status.textContent = 'Preguntas copiadas.';
    } catch {
      const fallback = form.querySelector('[data-copy-questions]') || element('textarea', '', form);
      fallback.dataset.copyQuestions = '';
      fallback.readOnly = true;
      fallback.setAttribute('aria-label', 'Preguntas para copiar');
      fallback.value = message;
      fallback.select();
      status.textContent = 'Selecciona y copia el mensaje.';
    }
  };

  form.addEventListener('submit', submit => {
    submit.preventDefault();
    const store = ML.loadStore();
    const latest = store.motos[motoKey]?.events.find(entry => entry.id === event.id);
    if (!latest) {
      status.textContent = 'La orden ya no está disponible.';
      return;
    }
    const questions = Object.fromEntries(rows.map(({ question, select, answer }) => [
      question.id, { title: question.title, text: question.text, state: select.value, answer: answer.value.trim() }
    ]));
    latest.workshopFollowUp = { checkOn: date.value || null, questions };
    latest.updated_at = new Date().toISOString();
    if (!ML.saveStore(store)) {
      status.textContent = 'No se pudo guardar el seguimiento.';
      return;
    }
    status.textContent = workshopPending(latest)
      ? 'Seguimiento guardado en Agenda.'
      : 'Seguimiento guardado. Todas las preguntas quedaron resueltas.';
    ML.fullRender();
  });
}

function renderWorkshopAgenda(store) {
  const agenda = document.getElementById('workshopAgenda');
  if (!agenda) return;
  const entries = ML.getMoto(store).events.filter(event => event.tipo === 'mantenimiento' && workshopPending(event))
    .sort((a, b) => (a.workshopFollowUp?.checkOn || '9999').localeCompare(b.workshopFollowUp?.checkOn || '9999') || b.fecha.localeCompare(a.fecha));
  agenda.replaceChildren();
  if (!entries.length) {
    element('li', 'No tienes seguimientos pendientes para esta moto.', agenda);
    return;
  }
  for (const event of entries) {
    const row = element('li', '', agenda);
    const label = event.maintenance?.orderNumber ? `Orden ${event.maintenance.orderNumber}` : 'Mantenimiento';
    const button = element('button', `Revisar ${label}`, row);
    button.type = 'button';
    button.className = 'ghost';
    button.onclick = () => ML.openOrderDetailModal(event.id);
    const date = event.workshopFollowUp?.checkOn;
    const pending = event.workshopFollowUp ? `${workshopPending(event)} por resolver` : 'Orden abierta';
    const timing = date ? ` · ${date < ML.todayISO() ? 'Vencido desde' : 'Consultar el'} ${date}` : '';
    element('span', pending + timing, row);
  }
}

window.addEventListener('motolog:render', ({ detail }) => renderWorkshopAgenda(detail));
renderWorkshopAgenda(ML.loadStore());

window.addEventListener('motolog:order-detail', ({ detail }) => {
  const { event, history, container } = detail;
  renderWorkshopFollowUp(detail);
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
      await copyText(prompt);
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
