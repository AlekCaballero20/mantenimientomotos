/* =============================================================================
  app.core.js — MotoLog (LocalStorage) v4 PRO++ — Core (FIX: no revive motos)
  -----------------------------------------------------------------------------
  Contiene: DOM refs, estado, storage, utils, tabs, form, guardar, reminders,
  docs, dashboard, historial, fullRender (pero NO init/bindings UI).
============================================================================= */

(() => {
  'use strict';

  /* =========================
     DOM helpers
  ========================= */
  const qs  = (s, root=document) => root.querySelector(s);
  const qsa = (s, root=document) => Array.from(root.querySelectorAll(s));
  const on  = (el, ev, fn, opts) => { if(el) el.addEventListener(ev, fn, opts); };

  /* =========================
     DOM refs (core)
  ========================= */
  const motoSelect     = qs('#motoSelect');
  const buttons        = qsa('.actions button');

  const formSection    = qs('#eventForm');        // <form>
  const formInner      = qs('#eventFormInner');   // wrapper del form
  const formTitle      = qs('#formTitle');
  const formTypeBadge  = qs('#formTypeBadge');
  const guardarBtn     = qs('#guardar');
  const cancelarBtn    = qs('#cancelar');

  // Base inputs
  const $fecha = qs('#fecha');
  const $km    = qs('#km');
  const $desc  = qs('#descripcion');
  const $costo = qs('#costo');

  /* =========================
     DOM refs (subforms)
  ========================= */
  const subGasolina      = qs('#subformGasolina');
  const subMantenimiento = qs('#subformMantenimiento');
  const subRepuesto      = qs('#subformRepuesto');     // (puede no existir)
  const subSintoma       = qs('#subformSintoma');      // (puede no existir)

  // Gasolina
  const $fuelLitros      = qs('#fuelLitros');
  const $fuelPrecioLitro = qs('#fuelPrecioLitro');
  const $fuelEstacion    = qs('#fuelEstacion');

  // Mantenimiento (opcionales)
  const $mntTipo   = qs('#mntTipo');    // (puede no existir)
  const $mntTaller = qs('#mntTaller');  // (puede no existir)
  const $mntModeQuick = qs('#mntModeQuick');
  const $mntModeOrder = qs('#mntModeOrder');
  const $serviceOrderFields = qs('#serviceOrderFields');
  const $serviceOrderItems = qs('#serviceOrderItems');
  const $btnAddOrderItem = qs('#btnAddOrderItem');
  const $serviceOrderTotal = qs('#serviceOrderTotal');
  const $mntOrderNumber = qs('#mntOrderNumber');
  const $mntTechnician = qs('#mntTechnician');
  const $mntWarrantyDays = qs('#mntWarrantyDays');
  const $mntWarrantyUntil = qs('#mntWarrantyUntil');
  const $mntSupportName = qs('#mntSupportName');
  const $mntSupportUrl = qs('#mntSupportUrl');
  const $mntCustomerNotes = qs('#mntCustomerNotes');
  const $mntTechnicianNotes = qs('#mntTechnicianNotes');
  const $mntPersonalNotes = qs('#mntPersonalNotes');
  const $orderAiText = qs('#orderAiText');
  const $btnApplyOrderText = qs('#btnApplyOrderText');
  const $btnCopyOrderPrompt = qs('#btnCopyOrderPrompt');

  const $chkAceite       = qs('#chkAceite');
  const $chkFiltroAire   = qs('#chkFiltroAire');
  const $chkFiltroAceite = qs('#chkFiltroAceite');
  const $chkFrenos       = qs('#chkFrenos');
  const $chkCadena       = qs('#chkCadena');
  const $chkLuces        = qs('#chkLuces');

  // Repuesto (puede no existir)
  const $repCategoria     = qs('#repCategoria');
  const $repNombre        = qs('#repNombre');
  const $repMarca         = qs('#repMarca');
  const $repRef           = qs('#repRef');
  const $repGarantiaFecha = qs('#repGarantiaFecha');
  const $repGarantiaKm    = qs('#repGarantiaKm');

  // Síntoma (puede no existir)
  const $sinCategoria = qs('#sinCategoria');
  const $sinSeveridad = qs('#sinSeveridad');
  const $sinRepite    = qs('#sinRepite');

  /* =========================
     DOM refs (tabs)
  ========================= */
  const tabs     = qsa('.tab');
  const tabpanes = qsa('.tabpane');

  /* =========================
     DOM refs (dashboard)
  ========================= */
  const $kmActual          = qs('#kmActual');
  const $kpiLastEvent      = qs('#kpiLastEvent');
  const $kpiReminders      = qs('#kpiReminders');
  const $kpiFuelPerf       = qs('#kpiFuelPerf');
  const $kpiCostPerKm      = qs('#kpiCostPerKm');
  const $kpiSpendMonth     = qs('#kpiSpendMonth');
  const $kpiSpendMonthHint = qs('#kpiSpendMonthHint');
  const $dashboardTitle    = qs('#dashboardTitle');
  const $dashboardSubtitle = qs('#dashboardSubtitle');
  const $fuelPanelTitle    = qs('#fuelPanelTitle');
  const $fuelPanelBody     = qs('#fuelPanelBody');
  const $fuelPanelStats    = qs('#fuelPanelStats');
  const $fuelPanelList     = qs('#fuelPanelList');
  const $recentActivityList = qs('#recentActivityList');
  const $alertsList        = qs('#alertsList');
  const $dashboardMotoPhoto = qs('#dashboardMotoPhoto');
  const $dashboardMotoFallback = qs('#dashboardMotoFallback');
  const $dashboardMotoMeta = qs('#dashboardMotoMeta');
  const $financePanelBody = qs('#financePanelBody');
  const $financePanelStats = qs('#financePanelStats');
  const $budgetMeter = qs('#budgetMeter');
  const $costBreakdown = qs('#costBreakdown');
  const $maintenancePanelBody = qs('#maintenancePanelBody');
  const $maintenanceList = qs('#maintenanceList');
  const $healthScore = qs('#healthScore');

  /* =========================
     DOM refs (docs cards)
  ========================= */
  const $soatEstado = qs('#soatEstado');
  const $rtmEstado  = qs('#rtmEstado');
  const $impEstado  = qs('#impEstado');

  const $soatChip = qs('#soatChip');
  const $rtmChip  = qs('#rtmChip');
  const $impChip  = qs('#impChip');

  const $soatHasta = qs('#soatHasta');
  const $rtmHasta  = qs('#rtmHasta');
  const $impHasta  = qs('#impHasta');

  const $btnEditDocs  = qs('#btnEditDocs');
  const $btnEditDocs2 = qs('#btnEditDocs2');
  const $btnEditImp   = qs('#btnEditImp');

  const $docsModal   = qs('#docsModal');
  const $docsOverlay = qs('#docsOverlay');
  const $docsClose   = qs('#docsClose');
  const $docsSave    = qs('#docsSave');
  const $docsCancel  = qs('#docsCancel');
  const $soatDate    = qs('#soatDate');
  const $rtmDate     = qs('#rtmDate');
  const $impDate     = qs('#impDate');

  /* =========================
     DOM refs (reminders)
  ========================= */
  const $remindersBody  = qs('#remindersBody');
  const $btnAddReminder = qs('#btnAddReminder');
  const $btnRecommendedPlan = qs('#btnRecommendedPlan');

  /* =========================
     DOM refs (historial)
  ========================= */
  const historyBody = qs('#historyBody');
  const $filterTipo = qs('#filterTipo');
  const $searchTxt  = qs('#searchText'); // index nuevo
  const $orderDetailOverlay = qs('#orderDetailOverlay');
  const $orderDetailModal = qs('#orderDetailModal');
  const $orderDetailClose = qs('#orderDetailClose');
  const $orderDetailBody = qs('#orderDetailBody');
  const $orderDetailSub = qs('#orderDetailSub');
  const $orderDetailEdit = qs('#orderDetailEdit');
  const $orderDetailAddNote = qs('#orderDetailAddNote');

  /* =========================
     Toast + StatusBar
  ========================= */
  const $toastRegion = qs('#toastRegion');
  const $statusText  = qs('#statusText');
  const $statusBar   = qs('#statusBar');

  /* =========================
     Extras del index
  ========================= */
  const $fabAdd     = qs('#fabAdd');
  const $btnMenu    = qs('#btnMenu');
  const $btnExport  = qs('#btnExport');
  const $btnImport  = qs('#btnImport');
  const $importFile = qs('#importFile');

  // Modal motos (agregar)
  const $motoModal   = qs('#motoModal');
  const $motoOverlay = qs('#motoOverlay');
  const $motoClose   = qs('#motoClose');
  const $motoCancel  = qs('#motoCancel');
  const $motoSave    = qs('#motoSave');
  const $motoName    = qs('#motoName');
  const $motoKey     = qs('#motoKey');

  // ✅ eliminar moto (modal confirm)
  const $delMotoOverlay  = qs('#delMotoOverlay');
  const $delMotoModal    = qs('#delMotoModal');
  const $delMotoName     = qs('#delMotoName');
  const $delMotoClose    = qs('#delMotoClose');
  const $delMotoCancel   = qs('#delMotoCancel');
  const $delMotoConfirm  = qs('#delMotoConfirm');

  // Quick actions
  const $quickActions = qsa('button[data-go]');

  /* =========================
     Estado
  ========================= */
  let currentType = null;
  let editingEventId = null;
  let openOrderEventId = null;

  /* =========================
     Storage
  ========================= */
  const STORAGE_KEY = 'motoLogDataV2'; // mantenemos para no perder data

  function uid(){
    return (globalThis.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random().toString(16).slice(2);
  }

  function clone(obj){ return JSON.parse(JSON.stringify(obj)); }

  function defaultStore(){
    const baseReminders = [
      { id: uid(), name: 'Cambio de aceite',            every_km: 3000, every_days: null, last_km: null, last_date: null },
      { id: uid(), name: 'Lubricar/ajustar cadena',     every_km:  500, every_days: null, last_km: null, last_date: null },
      { id: uid(), name: 'Revisión frenos',             every_km: 3000, every_days: null, last_km: null, last_date: null },
      { id: uid(), name: 'Filtro de aire (revisión)',   every_km: 3000, every_days: null, last_km: null, last_date: null },
      { id: uid(), name: 'Bujía (revisión/cambio)',     every_km: 9000, every_days: null, last_km: null, last_date: null },
      { id: uid(), name: 'Líquido de frenos',           every_km: null, every_days: 730,  last_km: null, last_date: null },
      { id: uid(), name: 'Aceite suspensión delantera', every_km: 20000, every_days: null, last_km: null, last_date: null }
    ];

    const emptyDocs = { soat: null, rtm: null, imp: null };

    return {
      version: 5,
      updated_at: null,
      selected_moto: 'apache200',
      motos: {
        apache200: { meta:{ id:'apache200', name:'Apache 200', cc:200, plate:'' }, events: [], docs: { ...emptyDocs }, reminders: clone(baseReminders) },
        apache180: { meta:{ id:'apache180', name:'Apache 180', cc:180, plate:'' }, events: [], docs: { ...emptyDocs }, reminders: clone(baseReminders) }
      }
    };
  }

  function safeLocalStorageGet(key){
    try { return localStorage.getItem(key); }
    catch { return null; }
  }
  function safeLocalStorageSet(key, val){
    try { localStorage.setItem(key, val); return true; }
    catch { return false; }
  }

  function normalizeMotoKey(k){
    return (k ?? '')
      .toString()
      .trim()
      .toLowerCase()
      .replace(/\s+/g,'')
      .replace(/[^a-z0-9_-]/g,'');
  }

  function normalizeName(s){
    return (s ?? '')
      .toString()
      .trim()
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/\s+/g,' ')
      .replace(/[^a-z0-9 ]/g,'')
      .trim();
  }

  function localISO(date){
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0,10);
  }

  function todayISO(){ return localISO(new Date()); }

  function ensureMotoShape(m, keyFallback=null){
    if(!m || typeof m !== 'object') return null;

    if(!Array.isArray(m.events)) m.events = [];
    if(!m.docs) m.docs = { soat:null, rtm:null, imp:null };
    if(!Array.isArray(m.reminders)){
      m.reminders = clone(defaultStore().motos.apache200.reminders);
    }

    m.docs.soat ??= null;
    m.docs.rtm  ??= null;
    m.docs.imp  ??= null;

    m.meta = m.meta || {};
    m.meta.id ||= keyFallback || uid();
    m.meta.name ||= 'Moto';
    m.meta.cc = (m.meta.cc === '' || m.meta.cc === undefined) ? null : (Number(m.meta.cc) || m.meta.cc || null);
    m.meta.plate ||= '';
    m.meta.brand ||= '';
    m.meta.model ||= '';
    m.meta.year = m.meta.year ? (Number(m.meta.year) || null) : null;
    m.meta.tankLiters = m.meta.tankLiters ? (Number(m.meta.tankLiters) || null) : null;
    m.meta.oilSpec ||= '';
    m.meta.tirePressure ||= '';
    m.meta.monthlyBudget = m.meta.monthlyBudget ? (Number(m.meta.monthlyBudget) || null) : null;
    m.meta.photoDataUrl ||= '';

    // sanear eventos
    m.events = (m.events || [])
      .filter(e => e && typeof e === 'object')
      .map(e => ({
        ...e,
        id: e.id || uid(),
        tipo: e.tipo || 'mantenimiento',
        fecha: e.fecha || todayISO(),
        km: isFinite(Number(e.km)) ? Number(e.km) : (Number(e.km) || 0),
        descripcion: (e.descripcion ?? '').toString(),
        costo: (e.costo === '' || e.costo == null) ? null : (isFinite(Number(e.costo)) ? Number(e.costo) : null),
        created_at: e.created_at || new Date().toISOString()
      }));

    // ordenar asc por fecha/km
    m.events.sort((a,b)=>{
      if((a.fecha||'') !== (b.fecha||'')) return (a.fecha||'').localeCompare(b.fecha||'');
      return (a.km||0) - (b.km||0);
    });

    return m;
  }

  /* =============================================================================
     ✅ ensureStoreShape (FIX anti-zombies + dedupe)
     - NO reinyecta apache200/apache180 si el usuario los borró
     - Solo crea defaults cuando el store viene vacío/primer arranque
     - Deduplica motos con el mismo nombre (ej: "Apache 200" duplicada)
  ============================================================================= */
  function ensureStoreShape(store){
    // 0) si viene nada
    if(!store || typeof store !== 'object'){
      return defaultStore();
    }

    // 1) Migración v1: { apache200:[], apache180:[] }
    if(store.apache200 || store.apache180){
      const v1 = store;
      const s = defaultStore();
      s.motos.apache200.events = Array.isArray(v1.apache200) ? v1.apache200 : [];
      s.motos.apache180.events = Array.isArray(v1.apache180) ? v1.apache180 : [];
      return s;
    }

    // 2) estructura base
    if(!store.motos || typeof store.motos !== 'object'){
      // si no hay motos, creamos defaults
      return defaultStore();
    }

    // 3) normalizar keys + meta.id consistente
    const fixedMotos = {};
    for(const [k,v] of Object.entries(store.motos)){
      const nk = normalizeMotoKey(k) || normalizeMotoKey(v?.meta?.id) || uid();
      if(!v || typeof v !== 'object') continue;
      v.meta = v.meta || {};
      v.meta.id = v.meta.id || nk;
      fixedMotos[nk] = v;
    }
    store.motos = fixedMotos;

    // 4) si el usuario dejó el store sin motos (o quedó vacío tras import raro)
    //    SOLO en ese caso regeneramos defaults. Esto evita resurrecciones.
    const motoKeys = Object.keys(store.motos);
    if(motoKeys.length === 0){
      const base = defaultStore();
      store.motos = base.motos;
      store.selected_moto = base.selected_moto;
      store.version = 5;
      return store;
    }

    // 5) ensureMotoShape para cada moto
    for(const [k,v] of Object.entries(store.motos)){
      store.motos[k] = ensureMotoShape(v, k) || ensureMotoShape(clone(defaultStore().motos.apache200), k);
    }

    // 6) ✅ DEDUPE por nombre (evita “Apache 200” repetida con keys distintas)
    //    Criterio: mismo nombre normalizado -> se queda la que tenga más eventos; la otra se fusiona (eventos+docs)
    const byName = new Map(); // nameNorm -> key
    for(const k of Object.keys(store.motos)){
      const nameNorm = normalizeName(store.motos[k]?.meta?.name || k) || k;
      if(!byName.has(nameNorm)){
        byName.set(nameNorm, k);
        continue;
      }

      const keepKey = byName.get(nameNorm);
      const a = store.motos[keepKey];
      const b = store.motos[k];

      const aCount = (a?.events?.length || 0);
      const bCount = (b?.events?.length || 0);

      const winnerKey = (bCount > aCount) ? k : keepKey;
      const loserKey  = (winnerKey === k) ? keepKey : k;

      const winner = store.motos[winnerKey];
      const loser  = store.motos[loserKey];

      // Fusionar eventos (por id, sin duplicar)
      const seen = new Set((winner.events || []).map(e => e.id));
      (loser.events || []).forEach(e => {
        if(!e || !e.id) return;
        if(seen.has(e.id)) return;
        seen.add(e.id);
        winner.events.push(e);
      });

      // Re-ordenar
      winner.events.sort((x,y)=>{
        if((x.fecha||'') !== (y.fecha||'')) return (x.fecha||'').localeCompare(y.fecha||'');
        return (x.km||0) - (y.km||0);
      });

      // Fusionar docs (preferir los que existan)
      winner.docs = winner.docs || { soat:null, rtm:null, imp:null };
      loser.docs = loser.docs || { soat:null, rtm:null, imp:null };
      winner.docs.soat = winner.docs.soat || loser.docs.soat || null;
      winner.docs.rtm  = winner.docs.rtm  || loser.docs.rtm  || null;
      winner.docs.imp  = winner.docs.imp  || loser.docs.imp  || null;

      // Fusionar reminders: mantener winner, pero si está vacío, usar loser
      if(!Array.isArray(winner.reminders) || winner.reminders.length === 0){
        winner.reminders = Array.isArray(loser.reminders) ? loser.reminders : clone(defaultStore().motos.apache200.reminders);
      }

      // Garantizar meta
      winner.meta = winner.meta || {};
      winner.meta.name = winner.meta.name || loser.meta?.name || 'Moto';

      // Borrar duplicado
      delete store.motos[loserKey];

      // actualizar mapa si cambió el winner
      byName.set(nameNorm, winnerKey);

      // si selected apuntaba al loser, muévelo
      const selNorm = normalizeMotoKey(store.selected_moto || '');
      if(selNorm && selNorm === loserKey){
        store.selected_moto = winnerKey;
      }
    }

    // 7) selected moto válido
    const sel = normalizeMotoKey(store.selected_moto || motoSelect?.value || '');
    const anyKey = Object.keys(store.motos)[0];
    store.selected_moto = (sel && store.motos[sel]) ? sel : anyKey;

    // 8) version marker
    store.version = 5;

    return store;
  }

  function loadStore(){
    const raw = safeLocalStorageGet(STORAGE_KEY);
    if(!raw) return defaultStore();
    try{
      return ensureStoreShape(JSON.parse(raw));
    } catch {
      return defaultStore();
    }
  }

  function toast(msg, tone='ok', ms=2200){
    if(!$toastRegion){
      console[tone === 'bad' ? 'error' : tone === 'warn' ? 'warn' : 'log']('[MotoLog]', msg);
      return;
    }
    const el = document.createElement('div');
    el.className = `toast toast--${tone}`;
    el.innerHTML = safeText(msg);
    $toastRegion.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 240);
    }, ms);
  }

  function setStatus(text, tone='ok', ms=null){
    if(!$statusText || !$statusBar) return;
    $statusText.textContent = text;
    $statusBar.dataset.tone = tone;
    if(ms){
      clearTimeout(setStatus._t);
      setStatus._t = setTimeout(() => {
        $statusText.textContent = 'Listo';
        $statusBar.dataset.tone = 'ok';
      }, ms);
    }
  }

  function saveStore(store){
    // Siempre saneamos antes de guardar (sin reinyectar defaults por la fuerza)
    const clean = ensureStoreShape(store);
    clean.version = 5;
    clean.updated_at = new Date().toISOString();
    const ok = safeLocalStorageSet(STORAGE_KEY, JSON.stringify(clean));
    if(!ok){
      toast('No se pudo guardar. Storage bloqueado (incógnito/permisos).', 'bad', 4200);
      setStatus('Error guardando (storage bloqueado)', 'bad');
    } else {
      setStatus('Guardado ✅', 'ok', 1100);
    }
    if(ok){
      try{ globalThis.MotoLogCloud?.queueSync?.(clean); } catch {}
    }
    return ok;
  }

  function getMotoKey(store=null){
    const s = store || loadStore();
    const fromSelect = normalizeMotoKey(motoSelect?.value || '');
    if(fromSelect && s.motos && s.motos[fromSelect]) return fromSelect;

    const sel = normalizeMotoKey(s.selected_moto || '');
    if(sel && s.motos && s.motos[sel]) return sel;

    const firstKey = Object.keys(s.motos || {})[0] || 'apache200';
    return firstKey;
  }

  function getMoto(store){
    const key = getMotoKey(store);
    if(store.motos && store.motos[key]) return store.motos[key];
    const firstKey = Object.keys(store.motos || {})[0] || 'apache200';
    return store.motos[firstKey];
  }

  /* =========================
     Utils
  ========================= */
  function parseISO(dateStr){
    if(!dateStr) return null;
    const d = new Date(dateStr + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }

  function daysBetween(a, b){
    const midnight = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return (midnight(b) - midnight(a)) / 86400000;
  }

  function money(n){
    if(n === null || n === undefined || n === '') return '';
    const num = Number(n);
    if(!isFinite(num)) return '';
    try{
      return num.toLocaleString('es-CO', { style:'currency', currency:'COP', maximumFractionDigits:0 });
    } catch {
      return '$' + Math.round(num);
    }
  }

  function safeText(s){
    return (s ?? '').toString().replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function humanType(t){
    return ({
      gasolina:'Gasolina',
      mantenimiento:'Mantenimiento',
      repuesto:'Repuesto',
      sintoma:'Síntoma',
      odometro:'Kilometraje'
    }[t] || t || 'Evento');
  }

  function setHidden(el, hidden){
    if(!el) return;
    el.classList.toggle('hidden', !!hidden);
    el.toggleAttribute?.('hidden', !!hidden);
  }

  function debounce(fn, wait=180){
    let t = null;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function fmtKm(n){
    return isFinite(Number(n)) ? Number(n).toLocaleString('es-CO') : '—';
  }

  function isServiceOrderMode(){
    return !!($mntModeOrder && $mntModeOrder.checked);
  }

  function makeOrderItemRow(seed={}){
    const row = document.createElement('div');
    row.className = 'orderItem';
    row.innerHTML = `
      <div class="orderItem__grid">
        <label>Categoria<select data-order-field="categoria"><option value="servicio">Servicio</option><option value="repuesto">Repuesto</option><option value="insumo">Insumo</option><option value="mano_obra">Mano de obra</option><option value="documento">Documento</option><option value="otro">Otro</option></select></label>
        <label>Sistema<select data-order-field="sistema"><option value="general">General</option><option value="motor">Motor</option><option value="frenos">Frenos</option><option value="transmision">Transmision</option><option value="suspension">Suspension</option><option value="electrico">Electrico</option><option value="llantas">Llantas</option><option value="direccion">Direccion</option><option value="documentos">Documentos</option><option value="otro">Otro</option></select></label>
        <label>Codigo / referencia<input data-order-field="referencia" type="text" /></label>
        <label>Nombre / descripcion<input data-order-field="nombre" type="text" /></label>
        <label>Cantidad<input data-order-field="cantidad" type="number" min="0" step="0.01" value="1" /></label>
        <label>Valor unitario<input data-order-field="valorUnitario" type="number" min="0" step="1" value="0" /></label>
        <label>Total<input data-order-field="total" type="text" readonly value="$0" /></label>
        <label>Marca<input data-order-field="marca" type="text" /></label>
        <label>Garantia hasta<input data-order-field="garantiaHasta" type="date" /></label>
        <label>Garantia km<input data-order-field="garantiaKm" type="number" min="0" step="1" /></label>
        <label class="check orderItem__check"><input data-order-field="actualizaRecordatorio" type="checkbox" />Actualiza recordatorio</label>
      </div>
      <button class="ghost orderItem__remove" type="button" data-order-remove>Eliminar item</button>
    `;
    Object.entries(seed || {}).forEach(([key, value]) => {
      const input = qs(`[data-order-field="${key}"]`, row);
      if(!input) return;
      if(input.type === 'checkbox') input.checked = !!value;
      else if(value !== null && value !== undefined) input.value = value;
    });
    return row;
  }

  function updateServiceOrderTotal(){
    if(!$serviceOrderItems) return 0;
    let total = 0;
    qsa('.orderItem', $serviceOrderItems).forEach(row => {
      const qty = Number(qs('[data-order-field="cantidad"]', row)?.value || 0) || 0;
      const unit = Number(qs('[data-order-field="valorUnitario"]', row)?.value || 0) || 0;
      const lineTotal = Math.round(qty * unit);
      const totalInput = qs('[data-order-field="total"]', row);
      if(totalInput) totalInput.value = money(lineTotal) || '$0';
      total += lineTotal;
    });
    if($serviceOrderTotal) $serviceOrderTotal.textContent = `Total: ${money(total) || '$0'}`;
    if(isServiceOrderMode() && $costo && !$costo.value) $costo.placeholder = total ? `Calculado: ${money(total)}` : 'Calculado por items';
    return total;
  }

  function addServiceOrderItem(seed={}){
    if(!$serviceOrderItems) return;
    $serviceOrderItems.appendChild(makeOrderItemRow(seed));
    updateServiceOrderTotal();
  }

  function toggleMaintenanceMode(){
    const serviceMode = isServiceOrderMode();
    if($serviceOrderFields) $serviceOrderFields.hidden = !serviceMode;
    if(serviceMode && $serviceOrderItems && !qsa('.orderItem', $serviceOrderItems).length) addServiceOrderItem();
    updateServiceOrderTotal();
  }

  function resetServiceOrderForm(){
    const status = qs('#mntOrderStatus');
    if(status) status.value = '';
    if($mntModeQuick) $mntModeQuick.checked = true;
    if($mntModeOrder) $mntModeOrder.checked = false;
    [$mntOrderNumber,$mntTechnician,$mntWarrantyDays,$mntWarrantyUntil,$mntSupportName,$mntSupportUrl,$mntCustomerNotes,$mntTechnicianNotes,$mntPersonalNotes].forEach(el => { if(el) el.value = ''; });
    if($serviceOrderItems) $serviceOrderItems.innerHTML = '';
    toggleMaintenanceMode();
  }

  const ORDER_AI_PROMPT = `Lee esta orden de servicio de moto y responde SOLO JSON válido, sin markdown. Usa este formato: {"orden":"","fecha":"AAAA-MM-DD","km":0,"taller":"","tecnico":"","garantiaDias":null,"descripcion":"resumen corto","notasCliente":"","notasTecnico":"","items":[{"categoria":"repuesto|servicio|insumo|mano_obra|otro","sistema":"frenos|motor|transmision|suspension|electrico|llantas|direccion|general","referencia":"","nombre":"","cantidad":1,"valorUnitario":0,"marca":""}]}. Conserva valores y nombres exactos de la orden.`;

  function applyAiOrderText(){
    const raw = ($orderAiText?.value || '').trim().replace(/^```(?:json)?\s*|\s*```$/gi, '');
    if(!raw) return toast('Pega primero la respuesta de la IA.', 'warn', 2400);
    let data;
    try { data = JSON.parse(raw); } catch { return toast('El texto debe ser JSON válido. Usa “Copiar instrucciones” y pide a la IA que responda solo JSON.', 'warn', 4200); }
    if(!data || typeof data !== 'object') return toast('No encontré datos de una orden.', 'warn');
    if($mntOrderNumber) $mntOrderNumber.value = data.orden || data.orderNumber || '';
    if($fecha && (data.fecha || data.date)) $fecha.value = data.fecha || data.date;
    if($km && Number(data.km || data.kilometraje)) $km.value = Number(data.km || data.kilometraje);
    if($mntTaller) $mntTaller.value = data.taller || '';
    if($mntTechnician) $mntTechnician.value = data.tecnico || data.technician || '';
    if($mntWarrantyDays && data.garantiaDias != null) $mntWarrantyDays.value = data.garantiaDias;
    if($desc && data.descripcion) $desc.value = data.descripcion;
    if($mntCustomerNotes) $mntCustomerNotes.value = data.notasCliente || data.customerNotes || '';
    if($mntTechnicianNotes) $mntTechnicianNotes.value = data.notasTecnico || data.technicianNotes || '';
    if($serviceOrderItems){
      $serviceOrderItems.innerHTML = '';
      (Array.isArray(data.items) ? data.items : []).forEach(item => addServiceOrderItem({ ...item, categoria:item.categoria || 'servicio', sistema:item.sistema || 'general' }));
    }
    updateServiceOrderTotal();
    toast('Orden aplicada. Revísala y guarda cuando esté correcta.', 'ok', 2600);
  }

  function readServiceOrderItems(){
    if(!$serviceOrderItems) return [];
    return qsa('.orderItem', $serviceOrderItems).map(row => {
      const val = (name) => qs(`[data-order-field="${name}"]`, row)?.value || '';
      const cantidad = Number(val('cantidad')) || 0;
      const valorUnitario = Number(val('valorUnitario')) || 0;
      return {
        categoria: val('categoria') || 'servicio',
        sistema: val('sistema') || 'general',
        referencia: val('referencia').trim(),
        nombre: val('nombre').trim(),
        cantidad,
        valorUnitario,
        total: Math.round(cantidad * valorUnitario),
        marca: val('marca').trim(),
        garantiaHasta: val('garantiaHasta') || null,
        garantiaKm: val('garantiaKm') ? (Number(val('garantiaKm')) || null) : null,
        actualizaRecordatorio: !!qs('[data-order-field="actualizaRecordatorio"]', row)?.checked
      };
    }).filter(item => item.nombre || item.referencia || item.total > 0);
  }

  /* =========================
     Tabs
  ========================= */
  function activateTabById(id, focusMain=false){
    tabs.forEach(b=>{
      const active = (b.dataset.tab === id);
      b.classList.toggle('is-active', active);
      if(active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
      if(b.getAttribute('role') === 'tab'){
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      }
    });
    tabpanes.forEach(p => p.classList.toggle('is-active', p.id === id));
    if(focusMain){
      setTimeout(()=>{ try{ qs('#mainContent')?.focus(); }catch{} }, 0);
    }
  }

  function initTabs(){
    if(!tabs.length) return;
    tabs.forEach(btn=>{
      on(btn, 'click', ()=>{
        const id = btn.dataset.tab;
        activateTabById(id, true);
      });
    });
  }

  /* =========================
     Form: abrir/cerrar/subforms
  ========================= */
  function showFormForType(type, preserveEdit=false){
    const repForm = qs('#subformRepuesto');
    const symForm = qs('#subformSintoma');
    if(!preserveEdit) {
      editingEventId = null;
      if(guardarBtn) guardarBtn.textContent = 'Guardar';
    }
    currentType = type;

    if(formTitle) formTitle.textContent = editingEventId ? `Editar ${humanType(type)}` : `Nuevo ${humanType(type)}`;
    if(formTypeBadge) formTypeBadge.textContent = humanType(type);

    if($fecha && !$fecha.value) $fecha.value = todayISO();
    if($km && !$km.value){
      const knownKm = getCurrentKm(getMoto(loadStore()).events || []);
      if(knownKm) $km.value = knownKm;
    }
    if(formSection) setHidden(formSection, false);

    if($costo){
      $costo.hidden = type === 'odometro';
      const label = qs('label[for="costo"]');
      if(label) label.hidden = $costo.hidden;
    }
    if(subGasolina)      subGasolina.hidden      = (type !== 'gasolina');
    if(subMantenimiento) subMantenimiento.hidden = (type !== 'mantenimiento');
    if(subRepuesto || repForm) (subRepuesto || repForm).hidden = (type !== 'repuesto');
    if(subSintoma || symForm)  (subSintoma || symForm).hidden  = (type !== 'sintoma');

    setStatus(`Registrando: ${humanType(type)}`, 'ok', 1200);
    try{ window.dispatchEvent(new CustomEvent('motolog:form-type', { detail:{ type } })); } catch {}
    setTimeout(() => { try { $km?.focus(); } catch {} }, 0);
  }

  function closeForm(){
    const fuelFullTank = qs('#fuelFullTank');
    const repCategoria = $repCategoria || qs('#repCategoria');
    const repNombre = $repNombre || qs('#repNombre');
    const repMarca = $repMarca || qs('#repMarca');
    const repRef = $repRef || qs('#repRef');
    const repGarantiaFecha = $repGarantiaFecha || qs('#repGarantiaFecha');
    const repGarantiaKm = $repGarantiaKm || qs('#repGarantiaKm');
    const sinCategoria = $sinCategoria || qs('#sinCategoria');
    const sinSeveridad = $sinSeveridad || qs('#sinSeveridad');
    const sinRepite = $sinRepite || qs('#sinRepite');
    if(formSection) setHidden(formSection, true);

    if($fecha) $fecha.value = '';
    if($km)    $km.value = '';
    if($desc)  $desc.value = '';
    if($costo) $costo.value = '';

    if($fuelLitros) $fuelLitros.value = '';
    if($fuelPrecioLitro) $fuelPrecioLitro.value = '';
    if($fuelEstacion) $fuelEstacion.value = '';
    if(fuelFullTank) fuelFullTank.checked = false;

    if($mntTipo) $mntTipo.value = 'preventivo';
    if($mntTaller) $mntTaller.value = '';
    [$chkAceite,$chkFiltroAire,$chkFiltroAceite,$chkFrenos,$chkCadena,$chkLuces].forEach(x=>{ if(x) x.checked=false; });
    resetServiceOrderForm();

    if(repCategoria) repCategoria.value = 'motor';
    if(repNombre) repNombre.value = '';
    if(repMarca) repMarca.value = '';
    if(repRef) repRef.value = '';
    if(repGarantiaFecha) repGarantiaFecha.value = '';
    if(repGarantiaKm) repGarantiaKm.value = '';

    if(sinCategoria) sinCategoria.value = 'motor';
    if(sinSeveridad) sinSeveridad.value = '3';
    if(sinRepite) sinRepite.checked = false;

    editingEventId = null;
    if(guardarBtn) guardarBtn.textContent = 'Guardar';
    currentType = null;
    setStatus('Listo', 'ok', 900);
    try{ window.dispatchEvent(new CustomEvent('motolog:form-cleared')); } catch {}
  }

  /* =========================
     Guardar evento
  ========================= */
  function buildEventFromForm(){
    const fuelFullTank = qs('#fuelFullTank');
    const repForm = subRepuesto || qs('#subformRepuesto');
    const symForm = subSintoma || qs('#subformSintoma');
    const repCategoria = $repCategoria || qs('#repCategoria');
    const repNombre = $repNombre || qs('#repNombre');
    const repMarca = $repMarca || qs('#repMarca');
    const repRef = $repRef || qs('#repRef');
    const repGarantiaFecha = $repGarantiaFecha || qs('#repGarantiaFecha');
    const repGarantiaKm = $repGarantiaKm || qs('#repGarantiaKm');
    const sinCategoria = $sinCategoria || qs('#sinCategoria');
    const sinSeveridad = $sinSeveridad || qs('#sinSeveridad');
    const sinRepite = $sinRepite || qs('#sinRepite');
    const fecha = $fecha ? $fecha.value : '';
    const kmRaw = $km ? $km.value : '';
    const km    = Number(kmRaw);
    const descripcionRaw = $desc ? $desc.value.trim() : '';
    const costoVal = $costo ? $costo.value : '';
    let costo = costoVal !== '' ? (Number(costoVal) || null) : null;
    let descripcion = descripcionRaw || '';
    if(!descripcion){
      descripcion = ({
        gasolina: 'Tanqueo',
        mantenimiento: 'Mantenimiento',
        repuesto: 'Repuesto',
        sintoma: 'Síntoma',
        odometro: 'Actualización del odómetro'
      })[currentType] || '';
    }

    if(!currentType) return { error:'Selecciona un tipo de evento.' };
    if(!fecha) return { error:'La fecha es obligatoria.' };
    const existing = editingEventId ? (getMoto(loadStore()).events || []).find(e => e.id === editingEventId) : null;
    const unknownImportedKm = kmRaw === '' && existing?.maintenance?.serviceOrder?.sourcePlate && !existing.km;
    if((!isFinite(km) || km <= 0) && !unknownImportedKm) return { error:'El kilometraje debe ser un número mayor a 0.' };
    if(!descripcion) return { error:'La descripción es obligatoria.' };

    const base = {
      id: existing?.id || uid(),
      tipo: currentType,
      fecha,
      km,
      descripcion,
      costo: currentType === 'odometro' ? null : costo,
      ...(existing?.workshopFollowUp ? { workshopFollowUp: existing.workshopFollowUp } : {}),
      created_at: existing?.created_at || new Date().toISOString(),
      updated_at: existing ? new Date().toISOString() : undefined
    };

    if(currentType === 'gasolina'){
      const litrosVal = $fuelLitros ? $fuelLitros.value : '';
      const precioVal = $fuelPrecioLitro ? $fuelPrecioLitro.value : '';
      const litros = litrosVal !== '' ? (Number(litrosVal) || null) : null;
      const precio_litro = precioVal !== '' ? (Number(precioVal) || null) : null;
      const estacion = $fuelEstacion ? $fuelEstacion.value.trim() : '';
      if(!litros || litros <= 0) return { error:'Para gasolina, agrega al menos los litros.' };
      if(costo === null && litros && precio_litro) costo = Math.round(litros * precio_litro);
      descripcion = descripcionRaw || [
        'Tanqueo',
        estacion ? `en ${estacion}` : '',
        litros ? `(${litros} L)` : ''
      ].filter(Boolean).join(' ');
      base.descripcion = descripcion;
      base.costo = costo;
      base.fuel = { litros, precio_litro, estacion, full_tank: !!fuelFullTank?.checked };
    }

    if(currentType === 'mantenimiento'){
      const tipo_mnt = $mntTipo ? $mntTipo.value : 'preventivo';
      const taller = $mntTaller ? $mntTaller.value.trim() : '';
      const mode = isServiceOrderMode() ? 'service_order' : 'quick';
      const checklist = {
        aceite: !!($chkAceite && $chkAceite.checked),
        filtro_aire: !!($chkFiltroAire && $chkFiltroAire.checked),
        filtro_aceite: !!($chkFiltroAceite && $chkFiltroAceite.checked),
        frenos: !!($chkFrenos && $chkFrenos.checked),
        cadena: !!($chkCadena && $chkCadena.checked),
        luces: !!($chkLuces && $chkLuces.checked),
      };
      const items = [
        checklist.aceite ? 'aceite' : '',
        checklist.filtro_aceite ? 'filtro aceite' : '',
        checklist.filtro_aire ? 'filtro aire' : '',
        checklist.cadena ? 'cadena' : '',
        checklist.frenos ? 'frenos' : '',
        checklist.luces ? 'luces' : ''
      ].filter(Boolean);
      descripcion = descripcionRaw || (
        items.length
          ? `Mantenimiento ${tipo_mnt}: ${items.join(', ')}`
          : `Mantenimiento ${tipo_mnt}${taller ? ` en ${taller}` : ''}`
      );
      base.descripcion = descripcion;
      base.maintenance = { mode, tipo: tipo_mnt, taller, checklist };

      if(mode === 'service_order'){
        const orderItems = readServiceOrderItems();
        const orderTotal = orderItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
        if(!orderItems.length) return { error:'Agrega al menos un item a la orden de servicio.' };
        const previousOrder = existing?.maintenance?.serviceOrder;
        const status = qs('#mntOrderStatus')?.value || '';
        const total = previousOrder?.sourcePlate && orderTotal === previousOrder.items.reduce((sum, item) => sum + item.total, 0)
          ? previousOrder.total : orderTotal;
        base.costo = status === 'Pendiente' || status === 'En-Proceso' ? null : costoVal === '' ? total || null : costo;
        base.maintenance.tecnico = $mntTechnician ? $mntTechnician.value.trim() : '';
        base.maintenance.orderNumber = $mntOrderNumber ? $mntOrderNumber.value.trim() : '';
        base.maintenance.serviceOrder = {
          ...previousOrder,
          status,
          items: orderItems,
          total,
          customerNotes: $mntCustomerNotes ? $mntCustomerNotes.value.trim() : '',
          technicianNotes: $mntTechnicianNotes ? $mntTechnicianNotes.value.trim() : '',
          personalNotes: $mntPersonalNotes ? $mntPersonalNotes.value.trim() : '',
          warrantyDays: $mntWarrantyDays && $mntWarrantyDays.value ? (Number($mntWarrantyDays.value) || null) : null,
          warrantyUntil: $mntWarrantyUntil ? ($mntWarrantyUntil.value || null) : null,
          supportName: $mntSupportName ? $mntSupportName.value.trim() : '',
          supportUrl: $mntSupportUrl ? $mntSupportUrl.value.trim() : ''
        };
        descripcion = descripcionRaw || [
          'Orden de servicio',
          base.maintenance.orderNumber ? `#${base.maintenance.orderNumber}` : '',
          taller ? `en ${taller}` : '',
          `${orderItems.length} items`
        ].filter(Boolean).join(' ');
        base.descripcion = descripcion;
      }
    }

    if(currentType === 'repuesto'){
      const hasPartUI = !!(repNombre || repForm);
      if(hasPartUI){
        const categoria = repCategoria ? repCategoria.value : 'motor';
        const nombre = repNombre ? repNombre.value.trim() : '';
        const marca = repMarca ? repMarca.value.trim() : '';
        const ref = repRef ? repRef.value.trim() : '';
        const garantia_fecha = repGarantiaFecha ? (repGarantiaFecha.value || null) : null;
        const garantiaKmVal = repGarantiaKm ? repGarantiaKm.value : '';
        const garantia_km = garantiaKmVal !== '' ? (Number(garantiaKmVal) || null) : null;

        if(repNombre && !nombre) return { error:'En repuesto, escribe el nombre del repuesto.' };
        descripcion = descripcionRaw || [
          'Repuesto',
          nombre || categoria,
          marca ? `marca ${marca}` : ''
        ].filter(Boolean).join(' · ');
        base.descripcion = descripcion;
        base.part = { categoria, nombre, marca, ref, garantia_fecha, garantia_km };
      } else {
        base.part = null;
      }
    }

    if(currentType === 'sintoma'){
      const hasSymUI = !!(sinCategoria || sinSeveridad || symForm);
      if(hasSymUI){
        const categoria = sinCategoria ? sinCategoria.value : 'motor';
        const severidad = sinSeveridad ? Number(sinSeveridad.value) : 3;
        const repite = !!(sinRepite && sinRepite.checked);
        descripcion = descripcionRaw || `Sintoma ${categoria}${repite ? ' recurrente' : ''} · severidad ${severidad}`;
        base.descripcion = descripcion;
        base.symptom = { categoria, severidad, repite };
      } else {
        base.symptom = null;
      }
    }

    return { event: base };
  }

  function setReminderLast(store, motoKey, reminderName, km, fecha){
    const m = store.motos[motoKey];
    if(!m || !m.reminders) return;
    const r = m.reminders.find(x => (x.name || '').toLowerCase() === reminderName.toLowerCase());
    if(!r) return;
    r.last_km = isFinite(km) ? km : r.last_km;
    r.last_date = fecha || r.last_date;
  }

  function updateKnownReminderFromText(store, motoKey, text, km, fecha){
    const s = (text || '').toString().toLowerCase();
    if(!s) return;
    if(/aceite/.test(s)) setReminderLast(store, motoKey, 'Cambio de aceite', km, fecha);
    if(/filtro\s*aire/.test(s)) setReminderLast(store, motoKey, 'Filtro de aire (revisión)', km, fecha);
    if(/cadena/.test(s)) setReminderLast(store, motoKey, 'Lubricar/ajustar cadena', km, fecha);
    if(/freno|pastill|zapat|disco/.test(s)) setReminderLast(store, motoKey, 'Revisión frenos', km, fecha);
    if(/buj[ií]a/.test(s)) setReminderLast(store, motoKey, 'Bujía', km, fecha);
    if(/llanta|neumatic/.test(s)) setReminderLast(store, motoKey, 'Llantas', km, fecha);
    if(/rodamiento/.test(s)) setReminderLast(store, motoKey, 'Rodamientos', km, fecha);
  }

  function pushEvent(event){
    const store = loadStore();
    const motoKey = getMotoKey(store);
    const moto = store.motos[motoKey];

    const existingIndex = (moto.events || []).findIndex(e => e.id === event.id);
    if(existingIndex >= 0) moto.events[existingIndex] = event;
    else moto.events.push(event);

    moto.events.sort((a,b)=>{
      if((a.fecha||'') !== (b.fecha||'')) return (a.fecha||'').localeCompare(b.fecha||'');
      return (a.km||0) - (b.km||0);
    });

    if(event.tipo === 'mantenimiento' && event.maintenance?.checklist){
      const ck = event.maintenance.checklist;
      if(ck.aceite) setReminderLast(store, motoKey, 'Cambio de aceite', event.km, event.fecha);
      if(ck.cadena) setReminderLast(store, motoKey, 'Lubricar/ajustar cadena', event.km, event.fecha);
      if(ck.frenos) setReminderLast(store, motoKey, 'Revisión frenos', event.km, event.fecha);
      if(ck.filtro_aire) setReminderLast(store, motoKey, 'Filtro de aire (revisión)', event.km, event.fecha);
      if(ck.filtro_aceite) setReminderLast(store, motoKey, 'Cambio de aceite', event.km, event.fecha);
    }

    if(event.tipo === 'mantenimiento' && event.maintenance?.checklist){
      const ck = event.maintenance.checklist;
      updateKnownReminderFromText(store, motoKey, Object.keys(ck).filter(k => ck[k]).join(' '), event.km, event.fecha);
      (event.maintenance.serviceOrder?.items || []).forEach(item => {
        if(item.actualizaRecordatorio) updateKnownReminderFromText(store, motoKey, [item.nombre, item.referencia, item.sistema, item.categoria].join(' '), event.km, event.fecha);
      });
    }

    if(event.tipo === 'repuesto' && event.part && /pastill|zapat|disco|freno/i.test(event.part.nombre || '')){
      setReminderLast(store, motoKey, 'Revisión frenos', event.km, event.fecha);
    }

    store.selected_moto = motoKey;
    saveStore(store);
  }

  function editEvent(eventId, addNote=false){
    const event = (getMoto(loadStore()).events || []).find(e => e.id === eventId);
    if(!event) return toast('No encontré el reporte para editar.', 'warn');
    editingEventId = event.id;
    showFormForType(event.tipo, true);
    if($fecha) $fecha.value = event.fecha || '';
    if($km) $km.value = event.km || '';
    if($costo) $costo.value = event.costo ?? '';
    if($desc) $desc.value = event.descripcion || '';
    if(event.tipo === 'mantenimiento'){
      const m = event.maintenance || {};
      if($mntTipo) $mntTipo.value = m.tipo || 'preventivo';
      if($mntTaller) $mntTaller.value = m.taller || '';
      const checks = m.checklist || {};
      [[ $chkAceite,'aceite'],[$chkFiltroAire,'filtro_aire'],[$chkFiltroAceite,'filtro_aceite'],[$chkFrenos,'frenos'],[$chkCadena,'cadena'],[$chkLuces,'luces']].forEach(([el,key]) => { if(el) el.checked=!!checks[key]; });
      if(m.mode === 'service_order'){
        if($mntModeOrder) $mntModeOrder.checked = true;
        toggleMaintenanceMode();
        const so = m.serviceOrder || {};
        const status = qs('#mntOrderStatus');
        if(status) status.value = so.status || '';
        if($mntOrderNumber) $mntOrderNumber.value = m.orderNumber || '';
        if($mntTechnician) $mntTechnician.value = m.tecnico || '';
        if($mntWarrantyDays) $mntWarrantyDays.value = so.warrantyDays ?? '';
        if($mntWarrantyUntil) $mntWarrantyUntil.value = so.warrantyUntil || '';
        if($mntSupportName) $mntSupportName.value = so.supportName || '';
        if($mntSupportUrl) $mntSupportUrl.value = so.supportUrl || '';
        if($mntCustomerNotes) $mntCustomerNotes.value = so.customerNotes || '';
        if($mntTechnicianNotes) $mntTechnicianNotes.value = so.technicianNotes || '';
        if($mntPersonalNotes) $mntPersonalNotes.value = so.personalNotes || '';
        if($serviceOrderItems){ $serviceOrderItems.innerHTML=''; (so.items || []).forEach(item => addServiceOrderItem(item)); }
        updateServiceOrderTotal();
      }
    }
    if(addNote && $mntPersonalNotes){
      if($mntModeOrder) $mntModeOrder.checked = true;
      toggleMaintenanceMode();
      $mntPersonalNotes.focus();
    }
    if(guardarBtn) guardarBtn.textContent = 'Guardar cambios';
    activateTabById('tabRegistrar', true);
  }

  /* =========================
     Recordatorios
  ========================= */
  function computeReminderNext(r, currentKm, today){
    const out = { next_km:null, next_date:null, status:'ok', due_in_km:null, due_in_days:null };

    if(Number.isFinite(r.due_km)){
      out.next_km = r.due_km;
      if(currentKm !== null) out.due_in_km = r.due_km - currentKm;
    } else if(r.every_km && Number.isFinite(currentKm) && r.last_km != null){
      const base = (r.last_km ?? currentKm);
      out.next_km = base + r.every_km;
      out.due_in_km = out.next_km - currentKm;
    }

    const fixedDate = parseISO(r.due_date);
    const baseDate = parseISO(r.last_date);
    if(fixedDate){
      out.next_date = r.due_date;
      out.due_in_days = daysBetween(today, fixedDate);
    } else if(r.every_days && baseDate){
      const nextDate = new Date(baseDate.getTime());
      nextDate.setDate(nextDate.getDate() + r.every_days);
      out.next_date = localISO(nextDate);
      out.due_in_days = daysBetween(today, nextDate);
    }

    const soonKm = 200;
    const soonDays = 15;

    let isOver = false;
    let isSoon = false;

    if(out.due_in_km !== null){
      if(out.due_in_km < 0) isOver = true;
      else if(out.due_in_km <= soonKm) isSoon = true;
    }
    if(out.due_in_days !== null){
      if(out.due_in_days < 0) isOver = true;
      else if(out.due_in_days <= soonDays) isSoon = true;
    }

    out.status = isOver ? 'vencido' : isSoon ? 'pronto' :
      out.next_date || out.next_km !== null ? 'ok' : 'sin';
    return out;
  }

  function installRecommendedPlan(){
    const store = loadStore();
    const key = getMotoKey(store);
    const moto = store.motos[key];
    const currentKm = getCurrentKm(moto.events) ?? null;
    const baseDate = todayISO();
    const plan = [
      ['Cambio de aceite',3000,null],
      ['Lubricar/ajustar cadena',500,null],
      ['Revision de frenos',3000,null],
      ['Filtro de aire',3000,null],
      ['Bujia',9000,null],
      ['Revision de llantas',1000,30],
      ['Kit de arrastre',12000,null],
      ['Liquido de frenos',null,730],
      ['Bateria',null,365],
      ['Refrigerante',null,730],
      ['Aceite suspension delantera',20000,null]
    ];
    const existing = new Set((moto.reminders || []).map(r => normalizeName(r.name)));
    let added = 0;
    plan.forEach(([name,everyKm,everyDays]) => {
      if(existing.has(normalizeName(name))) return;
      moto.reminders.push({id:uid(),name,every_km:everyKm,every_days:everyDays,last_km:currentKm,last_date:baseDate});
      added += 1;
    });
    saveStore(store);
    fullRender();
    toast(added ? `${added} cuidados agregados al plan.` : 'El plan motero ya estaba completo.', 'ok', 2200);
  }

  function statusChip(status, label){
    const cls =
      status === 'vencido' ? 'chip chip--bad' :
      status === 'pronto'  ? 'chip chip--warn' :
      status === 'ok'      ? 'chip chip--ok' :
      'chip';
    return `<span class="${cls}">${safeText(label)}</span>`;
  }

  function renderReminders(store){
    if(!$remindersBody) return;

    const moto = getMoto(store);
    const events = moto.events || [];
    const currentKm = getCurrentKm(events);
    const today = new Date();

    if(!moto.reminders || !moto.reminders.length){
      $remindersBody.innerHTML = `<tr><td colspan="5" class="muted">No hay recordatorios.</td></tr>`;
      return;
    }

    const rows = moto.reminders.map(r=>{
      const calc = computeReminderNext(r, currentKm, today);
      let venceTxt = '—';
      if(calc.next_date && calc.next_km){
        const kmUrg = (calc.due_in_km ?? 999999);
        const dUrg  = (calc.due_in_days ?? 999999);
        venceTxt = (dUrg <= 15 || dUrg < kmUrg/20) ? calc.next_date : `${fmtKm(calc.next_km)} km`;
      } else if(calc.next_date){
        venceTxt = calc.next_date;
      } else if(calc.next_km){
        venceTxt = `${fmtKm(calc.next_km)} km`;
      }

      const label =
        calc.status === 'vencido' ? 'VENCIDO' :
        calc.status === 'pronto'  ? 'PRONTO'  :
        calc.status === 'sin' ? 'SIN BASE' : 'OK';

      return { r, calc, venceTxt, label };
    });

    const order = { vencido:0, pronto:1, ok:2 };
    rows.sort((a,b)=>{
      const ao = order[a.calc.status] ?? 9;
      const bo = order[b.calc.status] ?? 9;
      if(ao !== bo) return ao - bo;
      return (a.r.name || '').localeCompare(b.r.name || '');
    });

    // ⚠️ No ponemos onclick directo en tbody (se pisa). Usamos delegación UNA vez.
    $remindersBody.innerHTML = rows.map(({r, calc, venceTxt, label})=>{
      const kmInfo =
        calc.due_in_km !== null ? `${calc.due_in_km} km` :
        calc.due_in_days !== null ? `${calc.due_in_days} d` :
        '—';

      return `
        <tr>
          <td>${statusChip(calc.status, label)}</td>
          <td>${safeText(r.name || '')}${r.desc ? `<small class="reminderNote">${safeText(r.desc)}</small>` : ''}</td>
          <td>${safeText(venceTxt)}</td>
          <td>${safeText(kmInfo)}</td>
          <td class="tdActions">
            ${r.due_date || Number.isFinite(r.due_km) ? `<button class="ghost" type="button" data-action="edit-reminder" data-rem-id="${safeText(r.id)}">Editar</button>` : ''}
            <button class="ghost" type="button" data-rem-id="${safeText(r.id)}" data-action="mark">${r.due_date || Number.isFinite(r.due_km) ? "Completar" : "Registrar hecho"}</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Delegación estable (no se pisa en cada render)
  if($remindersBody && !$remindersBody.__bound){
    $remindersBody.__bound = true;
    $remindersBody.addEventListener('click', (e) => {
      const btn = e.target.closest?.('button[data-action="mark"]');
      if(!btn) return;
      const id = btn.getAttribute('data-rem-id');
      if(!id) return;

      const s = loadStore();
      const motoKey = getMotoKey(s);
      const m = s.motos[motoKey];
      const r = (m.reminders || []).find(x => x.id === id);
      if(!r) return;

      const kmNow = getCurrentKm(m.events) ?? null;
      if(r.due_date || Number.isFinite(r.due_km)){
        if(!confirm(`¿Completar «${r.name}»?`)) return;
        m.reminders = m.reminders.filter(item => item !== r);
      } else {
        r.last_km = kmNow;
        r.last_date = todayISO();
      }

      if(!saveStore(s)) return;
      toast('Recordatorio marcado ✅', 'ok', 1500);
      fullRender();
    });
  }

  /* =========================
     Documentos
  ========================= */
  function docStatus(dateISO){
    if(!dateISO) return { status:'sin', label:'SIN', days:null };
    const today = new Date();
    const d = parseISO(dateISO);
    if(!d) return { status:'sin', label:'SIN', days:null };

    const diff = daysBetween(today, d);
    const soon = 15;

    if(diff < 0) return { status:'vencido', label:'VENCIDO', days:diff };
    if(diff <= soon) return { status:'pronto', label:`PRONTO (${diff}d)`, days:diff };
    return { status:'ok', label:`OK (${diff}d)`, days:diff };
  }

  function setMiniMeta(el, statusObj){
    if(!el) return;
    el.textContent = statusObj.label;
  }

  function setChip(el, status, label){
    if(!el) return;
    el.className =
      status === 'vencido' ? 'chip chip--bad' :
      status === 'pronto'  ? 'chip chip--warn' :
      status === 'ok'      ? 'chip chip--ok' :
      'chip';
    el.textContent = label;
  }

  function renderDocs(store){
    const moto = getMoto(store);
    const docs = moto.docs || {};

    if($soatHasta) $soatHasta.textContent = docs.soat || '—';
    if($rtmHasta)  $rtmHasta.textContent  = docs.rtm  || '—';
    if($impHasta)  $impHasta.textContent  = docs.imp  || '—';

    const so = docStatus(docs.soat);
    const rt = docStatus(docs.rtm);
    const im = docStatus(docs.imp);

    setMiniMeta($soatEstado, so);
    setMiniMeta($rtmEstado,  rt);
    setMiniMeta($impEstado,  im);

    setChip($soatChip, so.status, so.label);
    setChip($rtmChip,  rt.status, rt.label);
    setChip($impChip,  im.status, im.label);
  }

  function openDocsModal(){
    if(!$docsModal) return;

    const store = loadStore();
    const moto = getMoto(store);
    const docs = moto.docs || {};

    if($soatDate) $soatDate.value = docs.soat || '';
    if($rtmDate)  $rtmDate.value  = docs.rtm  || '';
    if($impDate)  $impDate.value  = docs.imp  || '';

    setHidden($docsOverlay, false);
    $docsModal.classList.remove('hidden');
    $docsModal.setAttribute('aria-hidden','false');

    setTimeout(() => { try { $soatDate?.focus(); } catch {} }, 0);
  }

  function closeDocsModal(){
    if(!$docsModal) return;
    $docsModal.classList.add('hidden');
    $docsModal.setAttribute('aria-hidden','true');
    setHidden($docsOverlay, true);
  }

  function saveDocsFromModal(){
    const store = loadStore();
    const motoKey = getMotoKey(store);
    const moto = store.motos[motoKey];

    moto.docs = moto.docs || {};
    moto.docs.soat = ($soatDate && $soatDate.value) ? $soatDate.value : null;
    moto.docs.rtm  = ($rtmDate  && $rtmDate.value)  ? $rtmDate.value  : null;
    moto.docs.imp  = ($impDate  && $impDate.value)  ? $impDate.value  : null;

    store.selected_moto = motoKey;
    saveStore(store);
    closeDocsModal();
    toast('Documentos guardados ✅', 'ok', 1700);
    fullRender();
  }

  /* =========================
     Dashboard
  ========================= */
  function getCurrentKm(events){
    if(!events || !events.length) return null;
    for(let index = events.length - 1; index >= 0; index--){
      const km = Number(events[index].km);
      if(Number.isFinite(km) && km > 0) return km;
    }
    return null;
  }

  function renderFuelPerf(events){
    const fuels = (events || []).filter(e => e.tipo === 'gasolina' && e.fuel && e.fuel.litros && isFinite(e.km));
    fuels.sort((a,b)=> (a.fecha||'').localeCompare(b.fecha||'') || (a.km||0)-(b.km||0));
    if(fuels.length < 2) return null;

    const last = fuels[fuels.length - 1];
    const prev = fuels[fuels.length - 2];
    const deltaKm = Number(last.km) - Number(prev.km);
    const liters = Number(last.fuel.litros);
    if(deltaKm > 0 && liters > 0) return deltaKm / liters;
    return null;
  }

  function eventDateTs(event){
    return parseISO(event?.fecha)?.getTime() || 0;
  }

  function sumNums(list){
    return (list || []).reduce((acc, n) => acc + (isFinite(Number(n)) ? Number(n) : 0), 0);
  }

  function avgNums(list){
    const nums = (list || []).filter(n => isFinite(Number(n))).map(Number);
    if(!nums.length) return null;
    return sumNums(nums) / nums.length;
  }

  function resolveEventCost(event){
    if(event?.costo !== null && event?.costo !== undefined && event?.costo !== ''){
      const cost = Number(event.costo);
      if(isFinite(cost)) return cost;
    }
    const liters = Number(event?.fuel?.litros);
    const pricePerLiter = Number(event?.fuel?.precio_litro);
    if(liters > 0 && pricePerLiter > 0) return liters * pricePerLiter;
    return null;
  }

  function getFuelEvents(events){
    return (events || [])
      .filter(e => e.tipo === 'gasolina' && e.fuel && Number(e.fuel.litros) > 0 && isFinite(Number(e.km)))
      .slice()
      .sort((a,b)=> (a.fecha||'').localeCompare(b.fecha||'') || (a.km||0)-(b.km||0));
  }

  function getFuelIntervals(events){
    const fuels = getFuelEvents(events);
    const out = [];
    for(let i=1; i<fuels.length; i += 1){
      const prev = fuels[i - 1];
      const curr = fuels[i];
      const deltaKm = Number(curr.km) - Number(prev.km);
      const liters = Number(curr.fuel?.litros);
      const totalCost = resolveEventCost(curr);
      if(!(deltaKm > 0) || !(liters > 0)) continue;
      out.push({
        from: prev,
        to: curr,
        delta_km: deltaKm,
        liters,
        total_cost: totalCost,
        km_per_l: deltaKm / liters,
        cost_per_km: totalCost && totalCost > 0 ? totalCost / deltaKm : null
      });
    }
    return out;
  }

  function computeFuelInsights(events){
    const fuels = getFuelEvents(events);
    const intervals = getFuelIntervals(events);
    const recentIntervals = intervals.slice(-5);
    const lastFuel = fuels[fuels.length - 1] || null;
    const lastInterval = intervals[intervals.length - 1] || null;

    const now = new Date();
    const last30 = new Date(now.getTime());
    last30.setDate(last30.getDate() - 30);
    const last30Ts = last30.getTime();

    const fuels30 = fuels.filter(e => eventDateTs(e) >= last30Ts);
    const spend30 = sumNums(fuels30.map(resolveEventCost));
    const liters30 = sumNums(fuels30.map(e => e.fuel?.litros));
    const stationRows = {};
    intervals.forEach(row => {
      const station = (row.to.fuel?.estacion || '').trim();
      if(!station) return;
      stationRows[station] ||= [];
      stationRows[station].push(row.km_per_l);
    });
    const bestStation = Object.entries(stationRows)
      .map(([name,values]) => ({name,avg:avgNums(values),loads:values.length}))
      .sort((a,b) => (b.avg || 0) - (a.avg || 0))[0] || null;
    const previousAverage = intervals.length > 1 ? avgNums(intervals.slice(-4,-1).map(x => x.km_per_l)) : null;
    const efficiencyChange = lastInterval && previousAverage ? ((lastInterval.km_per_l - previousAverage) / previousAverage) * 100 : null;

    return {
      fuels,
      intervals,
      recentIntervals,
      lastFuel,
      lastInterval,
      avgKmPerL: avgNums(recentIntervals.map(x => x.km_per_l)),
      avgCostPerKm: avgNums(recentIntervals.map(x => x.cost_per_km)),
      bestKmPerL: recentIntervals.length ? Math.max(...recentIntervals.map(x => x.km_per_l)) : null,
      bestStation,
      efficiencyChange,
      spend30,
      liters30,
      loads30: fuels30.length
    };
  }

  function computeSpendInsights(events){
    const now = new Date();
    const last30 = new Date(now.getTime());
    last30.setDate(last30.getDate() - 30);
    const last30Ts = last30.getTime();
    const recent = (events || []).filter(e => eventDateTs(e) >= last30Ts);

    return {
      total30: sumNums(recent.map(resolveEventCost)),
      fuel30: sumNums(recent.filter(e => e.tipo === 'gasolina').map(resolveEventCost)),
      maintenance30: sumNums(recent.filter(e => e.tipo === 'mantenimiento').map(resolveEventCost))
    };
  }

  function computeFinanceInsights(events){
    const now = new Date();
    const monthKey = now.toISOString().slice(0,7);
    const yearKey = now.toISOString().slice(0,4);
    const withCost = (events || []).map(e => ({ event:e, cost:Number(resolveEventCost(e)) || 0 })).filter(x => x.cost > 0);
    const month = withCost.filter(x => (x.event.fecha || '').slice(0,7) === monthKey);
    const year = withCost.filter(x => (x.event.fecha || '').slice(0,4) === yearKey);
    const byType = {};
    month.forEach(({event,cost}) => { byType[event.tipo || 'otro'] = (byType[event.tipo || 'otro'] || 0) + cost; });
    const kms = (events || []).map(e => Number(e.km)).filter(n => isFinite(n) && n > 0);
    const trackedKm = kms.length > 1 ? Math.max(...kms) - Math.min(...kms) : 0;
    const lifetime = sumNums(withCost.map(x => x.cost));
    return {
      month:sumNums(month.map(x => x.cost)),
      year:sumNums(year.map(x => x.cost)),
      lifetime,
      trackedKm,
      totalCostPerKm:trackedKm > 0 ? lifetime / trackedKm : null,
      byType:Object.entries(byType).sort((a,b) => b[1] - a[1])
    };
  }

  function renderMotoProfile(moto){
    const meta = moto?.meta || {};
    if($dashboardMotoPhoto){
      if(meta.photoDataUrl){
        $dashboardMotoPhoto.src = meta.photoDataUrl;
        $dashboardMotoPhoto.classList.remove('hidden');
        $dashboardMotoFallback?.classList.add('hidden');
      } else {
        $dashboardMotoPhoto.removeAttribute('src');
        $dashboardMotoPhoto.classList.add('hidden');
        $dashboardMotoFallback?.classList.remove('hidden');
      }
    }
    if($dashboardMotoMeta){
      const main = [meta.brand, meta.model, meta.year, meta.cc ? `${meta.cc} cc` : '', meta.plate ? `Placa ${meta.plate}` : ''].filter(Boolean);
      const tech = [meta.oilSpec ? `Aceite ${meta.oilSpec}` : '', meta.tirePressure ? `Llantas ${meta.tirePressure}` : ''].filter(Boolean);
      $dashboardMotoMeta.textContent = main.join(' · ') || 'Completa la ficha técnica y agrega una foto';
      $dashboardMotoMeta.title = tech.join(' · ');
    }
  }

  function renderFinancePanel(moto, events){
    if(!$financePanelStats || !$budgetMeter || !$costBreakdown) return;
    const info = computeFinanceInsights(events);
    const budget = Number(moto?.meta?.monthlyBudget) || 0;
    if($financePanelBody){
      $financePanelBody.textContent = info.month
        ? `Este mes llevas ${money(info.month)}. En ${new Date().getFullYear()} has invertido ${money(info.year)}.`
        : 'Aún no hay gastos este mes. Cada registro con costo aparecerá aquí.';
    }
    $financePanelStats.innerHTML = [
      {label:'Este mes',value:money(info.month) || '$0'},
      {label:'Este año',value:money(info.year) || '$0'},
      {label:'Inversión registrada',value:money(info.lifetime) || '$0'},
      {label:'Costo total por km',value:info.totalCostPerKm ? `${money(Math.round(info.totalCostPerKm))}/km` : 'Faltan km'}
    ].map(x => `<div class="statPill"><span class="statPill__label">${x.label}</span><span class="statPill__value">${x.value}</span></div>`).join('');
    if(budget > 0){
      const pct = Math.round((info.month / budget) * 100);
      const tone = pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : 'ok';
      $budgetMeter.dataset.tone = tone;
      $budgetMeter.innerHTML = `<div class="budgetMeter__top"><span>Presupuesto ${money(budget)}</span><strong>${pct}% usado</strong></div><div class="budgetMeter__track"><div class="budgetMeter__fill" style="width:${Math.min(100,pct)}%"></div></div>`;
    } else {
      $budgetMeter.dataset.tone = 'ok';
      $budgetMeter.innerHTML = `<div class="emptyState">Define un presupuesto mensual para saber si vas dentro del plan.</div>`;
    }
    const max = info.byType[0]?.[1] || 1;
    const labels = {gasolina:'Gasolina',mantenimiento:'Mantenimiento',repuesto:'Repuestos',sintoma:'Diagnóstico'};
    $costBreakdown.innerHTML = info.byType.length ? info.byType.map(([type,value]) => `<div class="costRow"><span>${safeText(labels[type] || humanType(type))}</span><div class="costRow__bar"><span style="width:${Math.max(4,Math.round(value/max*100))}%"></span></div><strong>${money(value)}</strong></div>`).join('') : '';
  }

  function maintenanceDueText(calc){
    const parts = [];
    if(calc.due_in_km !== null) parts.push(calc.due_in_km < 0 ? `pasado ${fmtKm(Math.abs(calc.due_in_km))} km` : `faltan ${fmtKm(calc.due_in_km)} km`);
    if(calc.due_in_days !== null) parts.push(calc.due_in_days < 0 ? `pasado ${Math.abs(calc.due_in_days)} días` : `faltan ${calc.due_in_days} días`);
    return parts.join(' · ') || 'Registra la última revisión para calcular el ciclo';
  }

  function renderMaintenancePanel(moto, events){
    if(!$maintenanceList || !$healthScore) return;
    const currentKm = getCurrentKm(events) ?? 0;
    const rows = (moto.reminders || []).map(r => ({r,calc:computeReminderNext(r,currentKm,new Date())}));
    const rank = {vencido:0,pronto:1,ok:2};
    rows.sort((a,b) => (rank[a.calc.status]??3) - (rank[b.calc.status]??3));
    const overdue = rows.filter(x => x.calc.status === 'vencido').length;
    const soon = rows.filter(x => x.calc.status === 'pronto').length;
    const urgentSymptoms = (events || []).filter(e => e.tipo === 'sintoma' && Number(e.symptom?.severidad) >= 4).slice(-3).length;
    const expiredDocs = ['soat','rtm','imp'].filter(k => docStatus(moto.docs?.[k]).status === 'vencido').length;
    const score = Math.max(0, 100 - overdue*15 - soon*6 - urgentSymptoms*8 - expiredDocs*12);
    const tone = score < 60 ? 'bad' : score < 82 ? 'warn' : 'ok';
    $healthScore.textContent = `${score}%`;
    $healthScore.dataset.tone = tone;
    if($maintenancePanelBody) $maintenancePanelBody.textContent = overdue ? `${overdue} cuidado${overdue===1?'':'s'} vencido${overdue===1?'':'s'}. Atiéndelo primero.` : soon ? `${soon} cuidado${soon===1?'':'s'} próximo${soon===1?'':'s'}.` : 'Los ciclos configurados están al día.';
    $maintenanceList.innerHTML = rows.length ? rows.slice(0,5).map(({r,calc}) => `<div class="maintenanceItem" data-status="${calc.status}"><i class="maintenanceItem__dot"></i><div><strong>${safeText(r.name)}</strong><span>${safeText(maintenanceDueText(calc))}</span></div><div class="maintenanceItem__state">${calc.status === 'vencido' ? 'Vencido' : calc.status === 'pronto' ? 'Próximo' : calc.status === 'sin' ? 'Sin base' : 'Al día'}</div></div>`).join('') : `<div class="emptyState">Agrega ciclos de mantenimiento para recibir recomendaciones.</div>`;
  }

  function computeServiceOrderStats(events){
    const now = new Date();
    const monthKey = now.toISOString().slice(0,7);
    const last90 = new Date(now.getTime());
    last90.setDate(last90.getDate() - 90);
    const byType = {};
    const bySystem = {};
    const interventions = {};
    const top = [];
    let monthTotal = 0;
    let last90Total = 0;
    let lastMaintenance = null;

    (events || []).forEach(e => {
      const cost = Number(resolveEventCost(e)) || 0;
      if((e.fecha || '').slice(0,7) === monthKey) monthTotal += cost;
      if(eventDateTs(e) >= last90.getTime()) last90Total += cost;
      if(cost > 0) top.push(e);
      if(e.tipo === 'mantenimiento'){
        lastMaintenance = !lastMaintenance || (e.fecha || '').localeCompare(lastMaintenance.fecha || '') >= 0 ? e : lastMaintenance;
        const type = e.maintenance?.tipo || 'sin tipo';
        byType[type] = (byType[type] || 0) + cost;
        (e.maintenance?.serviceOrder?.items || []).forEach(item => {
          const system = item.sistema || 'general';
          bySystem[system] = (bySystem[system] || 0) + (Number(item.total) || 0);
          interventions[system] = (interventions[system] || 0) + 1;
        });
      } else if(e.tipo){
        byType[e.tipo] = (byType[e.tipo] || 0) + cost;
      }
    });

    top.sort((a,b) => (resolveEventCost(b) || 0) - (resolveEventCost(a) || 0));
    const sortPairs = (obj) => Object.entries(obj).sort((a,b) => b[1] - a[1]);
    return { monthTotal, last90Total, byType:sortPairs(byType), bySystem:sortPairs(bySystem), top:top.slice(0,5), lastMaintenance, interventions:sortPairs(interventions) };
  }

  function renderFuelPanel(events, moto=null){
    if(!$fuelPanelTitle || !$fuelPanelBody || !$fuelPanelStats || !$fuelPanelList) return;

    const insights = computeFuelInsights(events);

    if(!insights.fuels.length){
      $fuelPanelTitle.textContent = 'Gasolina con contexto';
      $fuelPanelBody.textContent = 'Guarda tu primera carga y aqui empezaremos a medir gasto, ritmo y costo por kilometro.';
      $fuelPanelStats.innerHTML = `<div class="emptyState">Todavia no hay cargas registradas.</div>`;
      $fuelPanelList.innerHTML = '';
      return;
    }

    const lastFuel = insights.lastFuel;
    const lastInterval = insights.lastInterval;
    const lastStation = lastFuel?.fuel?.estacion || 'Sin estacion';

    if(lastInterval){
      $fuelPanelTitle.textContent = 'Combustible bajo control';
      $fuelPanelBody.textContent = `Desde la ultima carga recorriste ${fmtKm(lastInterval.delta_km)} km. El promedio reciente va en ${lastInterval.km_per_l.toFixed(1)} km/L y ${lastInterval.cost_per_km ? money(Math.round(lastInterval.cost_per_km)) : 'sin costo/km'} por km.`;
      if(insights.efficiencyChange !== null && insights.efficiencyChange <= -15){
        $fuelPanelBody.textContent += ` El rendimiento bajó ${Math.abs(Math.round(insights.efficiencyChange))}%: revisa presión de llantas, cadena y filtro de aire.`;
      }
    } else {
      $fuelPanelTitle.textContent = 'Primera carga registrada';
      $fuelPanelBody.textContent = 'Con la siguiente carga ya podremos medir kilometros por litro y costo por kilometro.';
    }

    const autonomy = insights.avgKmPerL && Number(moto?.meta?.tankLiters) > 0 ? insights.avgKmPerL * Number(moto.meta.tankLiters) : null;
    $fuelPanelStats.innerHTML = [
      { label:'Cargas 30 dias', value: String(insights.loads30 || 0) },
      { label:'Litros 30 dias', value: insights.liters30 ? `${insights.liters30.toFixed(1)} L` : '—' },
      { label:'Mejor rendimiento', value: insights.bestKmPerL ? `${insights.bestKmPerL.toFixed(1)} km/L` : '—' },
      { label:'Autonomia estimada', value: autonomy ? `${Math.round(autonomy)} km/tanque` : 'Agrega capacidad' },
      { label:'Mejor estacion', value: insights.bestStation ? safeText(insights.bestStation.name) : 'Faltan datos' },
      { label:'Ultima estacion', value: safeText(lastStation) }
    ].map(item => `
      <div class="statPill">
        <span class="statPill__label">${item.label}</span>
        <span class="statPill__value">${item.value}</span>
      </div>
    `).join('');

    const recentRows = insights.recentIntervals.slice(-3).reverse();
    if(!recentRows.length){
      $fuelPanelList.innerHTML = `<li class="emptyState">Falta una carga mas para calcular distancia recorrida y rendimiento.</li>`;
      return;
    }

    $fuelPanelList.innerHTML = recentRows.map(row => `
      <li>
        <div class="activityList__top">
          <p class="activityList__title">${safeText(row.to.fecha || '')}</p>
          <strong>${row.km_per_l.toFixed(1)} km/L</strong>
        </div>
        <div class="activityList__meta">${fmtKm(row.delta_km)} km recorridos · ${row.liters.toFixed(2)} L</div>
        <div class="activityList__trail">${row.total_cost ? `${money(Math.round(row.total_cost))} · ` : ''}${row.cost_per_km ? `${money(Math.round(row.cost_per_km))}/km` : 'sin costo por km'}</div>
      </li>
    `).join('');
  }

  function renderRecentActivity(events){
    if(!$recentActivityList) return;
    const stats = computeServiceOrderStats(events);

    const recent = (events || [])
      .slice()
      .sort((a,b)=> (b.fecha||'').localeCompare(a.fecha||'') || (b.km||0) - (a.km||0))
      .slice(0, 4);

    if(!recent.length){
      $recentActivityList.innerHTML = `<li class="emptyState">Todavia no hay movimientos registrados para esta moto.</li>`;
      return;
    }

    $recentActivityList.innerHTML = recent.map(event => `
      <li>
        <div class="activityList__top">
          <p class="activityList__title">${safeText(humanType(event.tipo))}</p>
          <strong>${safeText(event.fecha || '—')}</strong>
        </div>
        <div class="activityList__meta">${event.km ? fmtKm(event.km) + ' km' : 'Kilometraje sin registrar'}${resolveEventCost(event) ? ` · ${money(Math.round(resolveEventCost(event)))}` : ''}</div>
        <div class="activityList__trail">${safeText((event.descripcion || '').slice(0, 110) || 'Sin descripcion')}</div>
      </li>
    `).join('') + `
      <li class="serviceStats">
        <div class="activityList__top"><p class="activityList__title">Gastos y ordenes</p><strong>${money(stats.monthTotal) || '$0'} mes</strong></div>
        <div class="activityList__meta">Ultimos 90 dias: ${money(stats.last90Total) || '$0'}</div>
        <div class="activityList__trail">Por tipo: ${stats.byType.slice(0,3).map(([k,v]) => `${safeText(k)} ${money(v)}`).join(' · ') || 'sin datos'}</div>
        <div class="activityList__trail">Por sistema: ${stats.bySystem.slice(0,4).map(([k,v]) => `${safeText(k)} ${money(v)}`).join(' · ') || 'sin items de orden'}</div>
        <div class="activityList__trail">Top gastos: ${stats.top.map(e => `${safeText(e.fecha)} ${money(resolveEventCost(e))}`).join(' · ') || 'sin costos'}</div>
        <div class="activityList__trail">Ultimo mantenimiento: ${stats.lastMaintenance ? `${safeText(stats.lastMaintenance.fecha)} · ${safeText(stats.lastMaintenance.maintenance?.tipo || 'mantenimiento')}` : 'sin mantenimientos'}</div>
        <div class="activityList__trail">Sistemas mas intervenidos: ${stats.interventions.slice(0,4).map(([k,v]) => `${safeText(k)} (${v})`).join(' · ') || 'sin datos'}</div>
      </li>
    `;
  }

  function renderAlerts(store){
    if(!$alertsList) return;

    const moto = getMoto(store);
    const events = moto.events || [];
    const currentKm = getCurrentKm(events);
    const today = new Date();

    const alerts = [];
    const fuelTrend = computeFuelInsights(events);
    if(fuelTrend.efficiencyChange !== null && fuelTrend.efficiencyChange <= -15){
      alerts.push({level:'pronto',text:`El rendimiento de gasolina bajó ${Math.abs(Math.round(fuelTrend.efficiencyChange))}% frente a cargas anteriores.`});
    }

    const docs = moto.docs || {};
    [
      { key:'SOAT', date: docs.soat },
      { key:'RTM', date: docs.rtm },
      { key:'Impuesto', date: docs.imp }
    ].forEach(d=>{
      const st = docStatus(d.date);
      if(st.status === 'vencido') alerts.push({ level:'vencido', text:`${d.key} vencido (${d.date || '—'}).` });
      else if(st.status === 'pronto') alerts.push({ level:'pronto', text:`${d.key} pronto a vencer: ${d.date}.` });
    });

    (moto.reminders || []).forEach(r=>{
      const calc = computeReminderNext(r, currentKm, today);
      if(calc.status === 'vencido'){
        alerts.push({ level:'vencido', text:`${r.name} vencido.` });
      } else if(calc.status === 'pronto'){
        let extra = '';
        if(calc.due_in_km !== null) extra = `en ${calc.due_in_km} km`;
        else if(calc.due_in_days !== null) extra = `en ${calc.due_in_days} días`;
        alerts.push({ level:'pronto', text:`${r.name} pronto (${extra}).` });
      }
    });

    const parts = (events || []).filter(e=>e.tipo==='repuesto' && e.part);
    parts.forEach(e=>{
      const gf = e.part?.garantia_fecha;
      const gk = e.part?.garantia_km;

      if(gf){
        const st = docStatus(gf);
        if(st.status === 'vencido') alerts.push({ level:'vencido', text:`Garantía vencida: ${e.part.nombre || 'repuesto'} (fecha ${gf}).` });
        if(st.status === 'pronto')  alerts.push({ level:'pronto',  text:`Garantía por vencer: ${e.part.nombre || 'repuesto'} (fecha ${gf}).` });
      }
      if(gk && currentKm !== null){
        
const diff = Number(gk) - Number(currentKm);
        if(isFinite(diff)){
          if(diff < 0) alerts.push({ level:'vencido', text:`Garantía km vencida: ${e.part.nombre || 'repuesto'} (hasta ${fmtKm(gk)} km).` });
          else if(diff <= 200) alerts.push({ level:'pronto', text:`Garantía km pronto: ${e.part.nombre || 'repuesto'} (faltan ${diff} km).` });
        }
      }
    });

    if(!alerts.length){
      $alertsList.innerHTML = `<li class="muted">Sin alertas por ahora</li>`;
      return;
    }

    const order = { vencido:0, pronto:1, ok:2 };
    alerts.sort((a,b)=> (order[a.level]??9) - (order[b.level]??9));

    $alertsList.innerHTML = alerts.slice(0,8).map(a=>{
      const cls = a.level === 'vencido' ? 'alert alert--bad' : 'alert alert--warn';
      return `<li class="${cls}">${safeText(a.text)}</li>`;
    }).join('');
  }

  function renderDashboard(store){
    const moto = getMoto(store);
    const events = moto.events || [];
    const fuelInsights = computeFuelInsights(events);
    const spendInsights = computeSpendInsights(events);
    const orderStats = computeServiceOrderStats(events);
    const financeInsights = computeFinanceInsights(events);

    if($dashboardTitle){
      $dashboardTitle.textContent = moto?.meta?.name || 'MotoLog';
    }

    if($dashboardSubtitle){
      if(events.length){
        const lastDashEvent = events[events.length - 1];
        $dashboardSubtitle.textContent = `${events.length} ${events.length === 1 ? 'registro' : 'registros'}. Ultimo movimiento: ${humanType(lastDashEvent.tipo)} el ${lastDashEvent.fecha} · ${lastDashEvent.km ? fmtKm(lastDashEvent.km) + " km" : "kilometraje sin registrar"}.`;
      } else {
        $dashboardSubtitle.textContent = 'Aun no hay historial. Empieza por gasolina, mantenimiento o un sintoma y el panel te ira mostrando patrones.';
      }
    }

    const currentKm = getCurrentKm(events);
    if($kmActual) $kmActual.textContent = currentKm ? fmtKm(currentKm) : '—';

    if($kpiLastEvent){
      if(events.length){
        const last = events[events.length - 1];
        $kpiLastEvent.textContent = `${humanType(last.tipo)} · ${last.fecha}`;
      } else {
        $kpiLastEvent.textContent = '—';
      }
    }

    if($kpiReminders){
      const today = new Date();
      const rows = (moto.reminders || []).map(r => computeReminderNext(r, currentKm, today));
      const active = rows.filter(x => x.status === 'vencido' || x.status === 'pronto').length;
      $kpiReminders.textContent = String(active);
    }

    if($kpiFuelPerf){
      const perf = renderFuelPerf(events);
      $kpiFuelPerf.textContent = perf ? perf.toFixed(1) : '—';
    }

    if($kpiCostPerKm){
      $kpiCostPerKm.textContent = fuelInsights.avgCostPerKm ? money(Math.round(fuelInsights.avgCostPerKm)) : 'â€”';
      if(!fuelInsights.avgCostPerKm) $kpiCostPerKm.textContent = '--';
    }

    if($kpiSpendMonth){
      $kpiSpendMonth.textContent = spendInsights.total30 ? money(Math.round(spendInsights.total30)) : 'â€”';
      if(!spendInsights.total30) $kpiSpendMonth.textContent = '--';
    }

    if($kpiSpendMonthHint){
      $kpiSpendMonthHint.textContent = spendInsights.fuel30
        ? `gasolina ${money(Math.round(spendInsights.fuel30))}`
        : 'sin gastos recientes';
    }

    if($kpiSpendMonth) $kpiSpendMonth.textContent = orderStats.monthTotal ? money(Math.round(orderStats.monthTotal)) : '--';
    if($kpiSpendMonthHint) $kpiSpendMonthHint.textContent = `90 dias ${money(Math.round(orderStats.last90Total || 0)) || '$0'}`;

    if($kpiSpendMonth) $kpiSpendMonth.textContent = financeInsights.month ? money(Math.round(financeInsights.month)) : '$0';
    if($kpiSpendMonthHint) $kpiSpendMonthHint.textContent = moto.meta?.monthlyBudget ? `de ${money(moto.meta.monthlyBudget)} presupuestados` : 'define un presupuesto';

    renderMotoProfile(moto);
    renderFuelPanel(events, moto);
    renderFinancePanel(moto, events);
    renderMaintenancePanel(moto, events);
    renderRecentActivity(events);
    renderAlerts(store);
  }

  /* =========================
     Historial
  ========================= */
  function buildDetailLine(e){
    let extra = '';

    if(e.tipo === 'gasolina' && e.fuel){
      const litros = e.fuel.litros ? `${e.fuel.litros} L` : '';
      const est = e.fuel.estacion ? ` · ${e.fuel.estacion}` : '';
      extra = [litros].filter(Boolean).join('') + est;
    }

    if(e.tipo === 'mantenimiento' && e.maintenance){
      if(e.maintenance.mode === 'service_order'){
        const so = e.maintenance.serviceOrder || {};
        const items = Array.isArray(so.items) ? so.items : [];
        const systems = [...new Set(items.map(item => item.sistema).filter(Boolean))];
        return `
          <div class="orderSummary">
            <strong>${safeText(e.maintenance.taller || 'Orden de servicio')}</strong>
            <span>Orden ${safeText(e.maintenance.orderNumber || 'sin numero')} · ${safeText(so.status?.replace('-', ' ') || 'Sin confirmar')} · ${items.length} ítems · ${money(so.total ?? e.costo ?? 0) || '$0'}</span>
            <span>Sistemas: ${safeText(systems.join(', ') || 'general')}</span>
          </div>
        `;
      }
      const t = e.maintenance.tipo ? e.maintenance.tipo : '';
      const tall = e.maintenance.taller ? ` · ${e.maintenance.taller}` : '';
      extra = (t ? t : '') + tall;
    }

    if(e.tipo === 'repuesto'){
      if(e.part){
        const cat = e.part.categoria ? e.part.categoria : '';
        const n = e.part.nombre ? e.part.nombre : '';
        const mk = e.part.marca ? ` · ${e.part.marca}` : '';
        extra = `${cat ? cat + ' · ' : ''}${n}${mk}`.trim();
      } else {
        extra = 'Repuesto';
      }
    }

    if(e.tipo === 'sintoma'){
      if(e.symptom){
        const cat = e.symptom.categoria ? e.symptom.categoria : '';
        const sev = e.symptom.severidad ? ` · Sev ${e.symptom.severidad}` : '';
        const rep = e.symptom.repite ? ' · Repite' : '';
        extra = `${cat}${sev}${rep}`.trim();
      } else {
        extra = 'Síntoma';
      }
    }

    const base = safeText(e.descripcion || '');
    if(extra) return `${safeText(extra)}<br><span class="muted">${base}</span>`;
    return base;
  }

  function closeOrderDetailModal(){
    if($orderDetailModal) {
      $orderDetailModal.classList.add('hidden');
      $orderDetailModal.setAttribute('aria-hidden','true');
    }
    if($orderDetailOverlay) $orderDetailOverlay.classList.add('hidden');
  }

  function openOrderDetailModal(eventId){
    const store = loadStore();
    const moto = getMoto(store);
    const e = (moto.events || []).find(x => x.id === eventId);
    if(!$orderDetailModal || !$orderDetailBody || !e) return;
    const so = e.maintenance?.serviceOrder || {};
    openOrderEventId = eventId;
    const items = Array.isArray(so.items) ? so.items : [];
    if($orderDetailSub) $orderDetailSub.textContent = `${e.fecha || ''} · ${e.km ? fmtKm(e.km) + ' km' : 'Kilometraje sin registrar'}`;
    if($orderDetailAddNote) $orderDetailAddNote.hidden = !e.maintenance?.serviceOrder;
    $orderDetailBody.innerHTML = `
      <div class="detailGrid">
        <div><strong>Taller</strong><span>${safeText(e.maintenance.taller || '—')}</span></div>
        <div><strong>Tecnico</strong><span>${safeText(e.maintenance.tecnico || '—')}</span></div>
        <div><strong>Orden</strong><span>${safeText(e.maintenance.orderNumber || '—')}</span></div>
        <div><strong>Tipo</strong><span>${safeText(e.maintenance.tipo || '—')}</span></div>
        <div><strong>Estado</strong><span>${safeText(so.status?.replace('-', ' ') || 'Sin confirmar')}</span></div>
        <div><strong>Total de la orden</strong><span>${money(so.total ?? e.costo ?? 0) || '$0'}</span></div>
        <div><strong>Garantia</strong><span>${so.warrantyDays ? `${safeText(so.warrantyDays)} dias` : '—'}${so.warrantyUntil ? ` · hasta ${safeText(so.warrantyUntil)}` : ''}</span></div>
      </div>
      <section class="aiImport workshopFollowUp" data-workshop-follow-up></section>
      <div class="tableWrap">
        <table class="table orderDetailTable">
          <thead><tr><th>Categoria</th><th>Sistema</th><th>Ref</th><th>Item</th><th>Cant.</th><th>Unit.</th><th>Total</th><th>Garantia</th></tr></thead>
          <tbody>
            ${items.map(item => `<tr>
              <td>${safeText(item.categoria)}</td>
              <td>${safeText(item.sistema)}</td>
              <td>${safeText(item.referencia || '')}</td>
              <td>${safeText(item.nombre || '')}${item.marca ? `<br><span class="muted">${safeText(item.marca)}</span>` : ''}</td>
              <td>${safeText(item.cantidad)}</td>
              <td>${money(item.valorUnitario)}</td>
              <td>${money(item.total)}</td>
              <td>${safeText(item.garantiaHasta || '')}${item.garantiaKm ? `<br><span class="muted">${fmtKm(item.garantiaKm)} km</span>` : ''}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="detailNotes">
        <p><strong>Cliente:</strong> ${safeText(so.customerNotes || '—')}</p>
        <p><strong>Concepto técnico:</strong> ${safeText(so.technicianNotes || e.descripcion || '—')}</p>
        <p><strong>Notas personales:</strong> ${safeText(so.personalNotes || '—')}</p>
        <p><strong>Soporte:</strong> ${so.supportUrl ? `<a href="${safeText(so.supportUrl)}" target="_blank" rel="noopener">${safeText(so.supportName || so.supportUrl)}</a>` : safeText(so.supportName || '—')}</p>
      </div>
      <section class="aiImport" data-maintenance-review></section>
    `;
    window.dispatchEvent(new CustomEvent('motolog:order-detail', {
      detail: {
        event: e, history: moto.events, motoKey: getMotoKey(store),
        followUp: qs('[data-workshop-follow-up]', $orderDetailBody),
        container: qs('[data-maintenance-review]', $orderDetailBody)
      }
    }));
    if($orderDetailOverlay) $orderDetailOverlay.classList.remove('hidden');
    $orderDetailModal.classList.remove('hidden');
    $orderDetailModal.setAttribute('aria-hidden','false');
    $orderDetailBody.scrollTop = 0;
  }

  function renderHistory(store){
    if(!historyBody) return;

    const moto = getMoto(store);
    let events = moto.events || [];

    const tipo = $filterTipo ? $filterTipo.value : '';
    const q = $searchTxt ? $searchTxt.value.trim().toLowerCase() : '';

    if(tipo){
      events = events.filter(e => e.tipo === tipo);
    }

    if(q){
      events = events.filter(e => {
        const blob = [
          e.fecha, e.tipo, e.km, e.descripcion, e.costo,
          e.fuel?.estacion,
          e.maintenance?.taller,
          e.maintenance?.orderNumber, e.maintenance?.serviceOrder?.status,
          e.maintenance?.serviceOrder?.technicianNotes,
          ...(e.maintenance?.serviceOrder?.items || []).map(item => `${item.referencia} ${item.nombre}`),
          e.part?.nombre, e.part?.marca, e.part?.ref, e.part?.categoria,
          e.symptom?.categoria, e.symptom?.severidad
        ].map(x => (x ?? '').toString().toLowerCase()).join(' | ');
        return blob.includes(q);
      });
    }

    if(!events.length){
      historyBody.innerHTML = `<tr><td colspan="6" class="muted">No hay eventos para mostrar.</td></tr>`;
      return;
    }

    const list = events.slice().sort((a,b)=>{
      if((a.fecha||'') !== (b.fecha||'')) return (b.fecha||'').localeCompare(a.fecha||'');
      return (b.km||0) - (a.km||0);
    });

    historyBody.innerHTML = list.map(e=>{
      const detail = buildDetailLine(e);
      return `
        <tr>
          <td>${safeText(e.fecha)}</td>
          <td>${safeText(humanType(e.tipo))}</td>
          <td>${e.km ? fmtKm(e.km) : '—'}</td>
          <td>${e.costo ? money(e.costo) : ''}</td>
          <td>${detail}</td>
          <td class="tdActions">
            ${e.tipo === 'mantenimiento' ? `<button class="ghost" type="button" data-action="view-order" data-id="${safeText(e.id)}">Ver y analizar</button>` : ''}
            <button class="ghost" type="button" data-action="edit" data-id="${safeText(e.id)}">Editar</button>
            <button class="ghost" type="button" data-action="del" data-id="${safeText(e.id)}">Borrar</button>
          </td>
        </tr>
      `;
    }).join('');

    // Delegación estable (no se pisa en cada render)
    if(!historyBody.__bound){
      historyBody.__bound = true;
      historyBody.addEventListener('click', (ev) => {
        const btn = ev.target.closest?.('button[data-action]');
        if(!btn) return;
        const id = btn.getAttribute('data-id');
        if(!id) return;
        if(btn.getAttribute('data-action') === 'view-order'){
          openOrderDetailModal(id);
          return;
        }
        if(btn.getAttribute('data-action') === 'edit'){
          editEvent(id);
          return;
        }
        if(!confirm('¿Borrar este evento? Esto no se puede des-borrar.')) return;

        const s = loadStore();
        const motoKey = getMotoKey(s);
        const m = s.motos[motoKey];
        m.events = (m.events || []).filter(x => x.id !== id);
        saveStore(s);
        toast('Evento borrado 🧹', 'ok', 1500);
        fullRender();
      });
    }
  }

  on($mntModeQuick, 'change', toggleMaintenanceMode);
  on($btnRecommendedPlan, 'click', installRecommendedPlan);
  on($mntModeOrder, 'change', toggleMaintenanceMode);
  on($btnAddOrderItem, 'click', addServiceOrderItem);
  on($serviceOrderItems, 'input', updateServiceOrderTotal);
  on($serviceOrderItems, 'change', updateServiceOrderTotal);
  on($serviceOrderItems, 'click', (ev) => {
    const btn = ev.target.closest?.('[data-order-remove]');
    if(!btn) return;
    btn.closest('.orderItem')?.remove();
    updateServiceOrderTotal();
  });
  on($orderDetailClose, 'click', closeOrderDetailModal);
  on($orderDetailOverlay, 'click', closeOrderDetailModal);
  on($orderDetailEdit, 'click', () => { if(openOrderEventId){ closeOrderDetailModal(); editEvent(openOrderEventId); } });
  on($orderDetailAddNote, 'click', () => { if(openOrderEventId){ closeOrderDetailModal(); editEvent(openOrderEventId, true); } });
  on($btnApplyOrderText, 'click', applyAiOrderText);
  on($btnCopyOrderPrompt, 'click', async () => {
    try { await navigator.clipboard.writeText(ORDER_AI_PROMPT); toast('Instrucciones copiadas. Pégalas junto al PDF en tu IA.', 'ok', 2600); }
    catch { if($orderAiText) { $orderAiText.value = ORDER_AI_PROMPT; $orderAiText.select(); } toast('Copia las instrucciones que dejé seleccionadas.', 'warn', 3200); }
  });

  /* =========================
     Full render
  ========================= */
  function fullRender(){
    const store = loadStore();
    renderDashboard(store);
    renderDocs(store);
    renderReminders(store);
    renderHistory(store);
    window.dispatchEvent(new CustomEvent("motolog:render", { detail: store }));
  }

  /* =========================
     Exportar lo necesario al UI
  ========================= */
  window.MotoLog = {
    // DOM (por si UI los necesita)
    refs: {
      motoSelect, buttons,
      formSection, formInner, guardarBtn, cancelarBtn,
      tabs, tabpanes,
      $btnEditDocs, $btnEditDocs2, $btnEditImp,
      $docsClose, $docsSave, $docsCancel, $docsOverlay,
      $btnAddReminder,
      historyBody, $filterTipo, $searchTxt,
      $fabAdd, $btnMenu, $btnExport, $btnImport, $importFile,
      $motoClose, $motoCancel, $motoOverlay, $motoSave,
      $motoName, $motoKey,
      $delMotoOverlay, $delMotoModal, $delMotoName, $delMotoClose, $delMotoCancel, $delMotoConfirm,
      $quickActions,
      $motoModal, $docsModal
    },

    // helpers
    on, qs, qsa,
    loadStore, saveStore, ensureStoreShape, defaultStore,
    getMotoKey, getMoto,
    normalizeMotoKey,
    money, fmtKm, humanType,
    computeFuelInsights, computeSpendInsights,
    getCurrentType: () => currentType,
    storageKey: STORAGE_KEY,

    // core
    todayISO, toast, setStatus, debounce,
    activateTabById, initTabs,
    showFormForType, closeForm, buildEventFromForm, pushEvent, editEvent,
    openDocsModal, closeDocsModal, saveDocsFromModal, openOrderDetailModal,
    getCurrentKm, computeReminderNext, docStatus, fullRender
  };

})();
