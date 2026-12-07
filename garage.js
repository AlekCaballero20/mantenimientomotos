(() => {
  'use strict';

  const log = window.MotoLog;
  const android = window.MotoLogAndroid;
  const dueList = document.querySelector('#garageDue');
  const urgentList = document.querySelector('#urgentDue');
  const expirySummary = document.querySelector('#expirySummary');
  const motoSelect = document.querySelector('#motoSelect');
  const formatDate = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  const documents = { soat: 'SOAT', rtm: 'Tecnomecánica', imp: 'Impuesto' };

  function agendaFor(key, moto) {
    const km = log.getCurrentKm(moto.events);
    const today = new Date();
    const entries = Object.entries(documents).map(([id, name]) => {
      const date = moto.docs[id];
      const status = log.docStatus(date);
      return { id: JSON.stringify([key, 'doc', id]), key, name, date, days: status.days,
        status: status.status, tab: 'tabDocumentos' };
    });

    for (const reminder of moto.reminders) {
      if (!reminder?.name) continue;
      const next = log.computeReminderNext(reminder, km, today);
      if (!next.next_date && next.next_km === null) continue;
      entries.push({ id: JSON.stringify([key, 'maintenance', reminder.id]), key, name: reminder.name,
        date: next.next_date, days: next.due_in_days, targetKm: next.next_km,
        km: next.due_in_km, status: next.status, tab: 'tabRecordatorios' });
    }
    for (const event of moto.events) {
      const followUp = event.workshopFollowUp;
      if (!followUp?.checkOn || !Object.values(followUp.questions || {}).some(question => question.state !== 'answered')) continue;
      const date = followUp.checkOn;
      const timing = log.docStatus(date);
      if (timing.days == null) continue;
      const number = event.maintenance?.orderNumber;
      entries.push({ id: JSON.stringify([key, 'workshop', event.id]), key,
        name: number ? `Taller · Orden ${number}` : 'Seguimiento del taller',
        date, days: timing.days, status: timing.status, tab: 'tabRecordatorios', orderId: event.id });
    }
    return entries;
  }

  function badge(entry) {
    if (entry.status === 'sin') return 'Sin fecha';
    if (entry.days < 0 || entry.km < 0) return 'Vencido';
    if (entry.days === 0) return 'Vence hoy';
    if (entry.days === 1) return 'Vence mañana';
    if (entry.km === 0) return 'Kilometraje alcanzado';
    const couldShowKm = Number.isFinite(entry.km) && (entry.days == null || entry.km <= 200 && entry.days > 15);
    if (couldShowKm) return `${log.fmtKm(entry.km)} km restantes`;
    return entry.days == null ? 'Registra el kilometraje' : `Faltan ${entry.days} días`;
  }

  function renderCards(list, entries, showMoto = false) {
    list.replaceChildren(...entries.map(entry => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'garageDue__button';
      button.dataset.status = entry.days === 0 && entry.status !== 'vencido' ? 'hoy' : entry.status;
      const title = document.createElement('strong');
      title.textContent = entry.name;
      const detail = document.createElement('small');
      detail.textContent = [
        showMoto ? entry.moto : '',
        entry.date && entry.status !== 'sin' ? formatDate.format(new Date(entry.date + 'T12:00:00')) : '',
        entry.targetKm != null ? `${log.fmtKm(entry.targetKm)} km` : ''
      ].filter(Boolean).join(' · ');
      const timing = document.createElement('span');
      timing.textContent = badge(entry);
      button.append(title, timing);
      if (detail.textContent) button.append(detail);
      button.addEventListener('click', () => {
        if (motoSelect.value !== entry.key) {
          motoSelect.value = entry.key;
          motoSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (entry.orderId) log.openOrderDetailModal(entry.orderId);
        else log.activateTabById(entry.tab, true);
      });
      item.append(button);
      return item;
    }));
  }

  function render(store) {
    const selected = log.getMotoKey(store);
    const all = Object.entries(store.motos).flatMap(([key, moto]) =>
      agendaFor(key, moto).map(entry => ({ ...entry, moto: moto.meta.name })));
    const rank = entry => entry.status === 'vencido' ? 0 : entry.days === 0 ? 1
      : entry.status === 'pronto' ? 2 : entry.status === 'sin' ? 3 : 4;
    all.sort((a, b) => rank(a) - rank(b)
      || (a.days ?? Infinity) - (b.days ?? Infinity)
      || (a.km ?? Infinity) - (b.km ?? Infinity));
    const entries = all.filter(entry => entry.key === selected);
    const docs = all.filter(entry => entry.tab === 'tabDocumentos');
    const urgent = docs.filter(entry => entry.days != null && entry.days <= 30);
    const overdue = urgent.filter(entry => entry.days < 0).length;
    const today = urgent.filter(entry => entry.days === 0).length;
    const soon = urgent.length - overdue - today;
    const missing = docs.filter(entry => entry.status === 'sin').length;
    expirySummary.textContent = [
      overdue && `${overdue} ${overdue === 1 ? 'vencido' : 'vencidos'}`,
      today && `${today} ${today === 1 ? 'vence' : 'vencen'} hoy`,
      soon && `${soon} en los próximos 30 días`,
      missing && `${missing} sin fecha`
    ].filter(Boolean).join(' · ') || 'Sin vencimientos en los próximos 30 días';
    expirySummary.closest('section').dataset.tone = overdue || today ? 'critical' : soon ? 'soon' : 'normal';
    renderCards(urgentList, urgent, true);
    renderCards(dueList, entries.slice(0, 6));
    renderCards(document.querySelector('#agendaDocuments'), entries.filter(entry => entry.tab === 'tabDocumentos'));

    if (!android) return;
    const notifications = all.filter(entry => (entry.date && entry.days != null) ||
        (entry.km != null && entry.km <= 200)).map(entry => ({
        id: entry.id, name: entry.name, moto: entry.moto, date: entry.date,
        targetKm: entry.targetKm ?? null, km: entry.km ?? null,
        kind: entry.tab === 'tabDocumentos' ? 'doc' : 'maintenance'
      }));
    android.syncReminders(JSON.stringify(notifications));
  }

  window.addEventListener('motolog:render', event => render(event.detail));

  const status = document.querySelector('#androidReminderStatus');
  const button = document.querySelector('#androidReminderButton');
  const garageStatus = document.querySelector('#garageNotificationStatus');
  if (android) {
    document.documentElement.classList.add('is-android');
    function update() {
      const enabled = android.notificationsEnabled();
      const next = android.nextReminderCheck?.();
      garageStatus.textContent = enabled ? 'Avisos de Android activos' : 'Activa los avisos de Android desde Agenda';
      status.textContent = enabled
        ? `Activos. Revisión de la mañana a partir de las 7:00 a. m.${next ? ` Próxima: ${formatDate.format(new Date(next + 'T12:00:00'))}.` : ''} Documentos: 30, 15, 7 y 1 día antes, el día del vencimiento y cada semana si siguen vencidos.`
        : 'Actívalos para recibir recordatorios de todas tus motos con la app cerrada.';
      button.textContent = enabled ? 'Programar prueba' : 'Activar avisos';
    }
    button.addEventListener('click', () => {
      const enabled = android.notificationsEnabled();
      android.requestNotification();
      if (enabled) status.textContent = 'Prueba programada. Ve a Inicio y espera el aviso. Android puede demorar la entrega.';
    });
    window.addEventListener('motolog:permission', () => {
      update();
      render(log.loadStore());
    });
    window.addEventListener('motolog:open-agenda', () => {
      log.activateTabById('tabDashboard', true);
      expirySummary.closest('section').scrollIntoView({ block: 'start' });
    });
    update();
  } else {
    garageStatus.textContent = 'Usa MotoLog para Android si quieres recibir avisos con la app cerrada.';
    status.textContent = 'Esta versión web muestra los vencimientos al abrirla. Para recibir avisos con la app cerrada, usa el APK de MotoLog.';
    button.hidden = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) render(log.loadStore());
    });
  }

  render(log.loadStore());

  if (!android && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      try {
        if (new URLSearchParams(location.search).get('nosw') === '1'
            || localStorage.getItem('motolog_nosw') === '1') return;
        navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(console.warn);
      } catch (error) {
        console.warn('MotoLog: service worker', error);
      }
    });
  }
})();
