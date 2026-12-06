/* =============================================================================
  app.ui.js — MotoLog (LocalStorage) v4 PRO++ — UI / Bindings (Mitad 2/2)
  -----------------------------------------------------------------------------
  Requiere: app.core.js que expone window.MotoLog con refs + funciones core.

  Contiene:
  ✅ Init + bindings UI (tabs, botones, FAB, quick actions)
  ✅ Export/Import JSON (backup)
  ✅ Modal Docs + Modal Moto + Modal Eliminar Moto (overlay + ESC)
  ✅ Modal Recordatorios (crear con nombre + fecha/km + desc)
  ✅ Moto select (persist + render)
  ✅ Filtros historial (tipo + búsqueda con debounce)
  ✅ Menú de garaje y copias de seguridad
============================================================================= */

(() => {
  'use strict';

  const ML = window.MotoLog;
  if(!ML){
    console.error('[MotoLog] Falta window.MotoLog. Carga app.core.js antes que app.ui.js');
    return;
  }

  const {
    refs,
    on, qs, qsa,
    loadStore, saveStore, ensureStoreShape, defaultStore,
    getMotoKey, getMoto,
    todayISO, toast, setStatus, debounce,
    activateTabById, initTabs,
    showFormForType, closeForm, buildEventFromForm, pushEvent,
    openDocsModal, closeDocsModal, saveDocsFromModal,
    fullRender, getCurrentKm,
    normalizeMotoKey
  } = ML;

  /* =========================
     Refs (desde core)
  ========================= */
  const {
    motoSelect, buttons,
    formSection, formInner, guardarBtn, cancelarBtn,
    $btnEditDocs, $btnEditDocs2, $btnEditImp,
    $docsClose, $docsSave, $docsCancel, $docsOverlay,
    $btnAddReminder,
    $filterTipo, $searchTxt,
    $fabAdd, $btnMenu, $btnExport, $btnImport, $importFile,
    $motoClose, $motoCancel, $motoOverlay, $motoSave,
    $motoName, $motoKey,
    $delMotoOverlay, $delMotoModal, $delMotoName, $delMotoClose, $delMotoCancel, $delMotoConfirm,
    $quickActions,
    $motoModal, $docsModal
  } = refs || {};

  /* =========================
     ✅ Refs extra (modal recordatorios) — no están en core refs
  ========================= */
  const $reminderOverlay = qs('#reminderOverlay');
  const $reminderModal   = qs('#reminderModal');
  const $reminderClose   = qs('#reminderClose');
  const $reminderCancel  = qs('#reminderCancel');
  const $reminderSave    = qs('#reminderSave');
  const $reminderTitle   = qs('#reminderModalTitle');

  const $remName = qs('#remName');
  const $remDate = qs('#remDate');
  const $remKm   = qs('#remKm');
  const $remDesc = qs('#remDesc');
  const $btnEditMotoProfile = qs('#btnEditMotoProfile');
  const $btnEditBudget = qs('#btnEditBudget');
  const $motoProfileOverlay = qs('#motoProfileOverlay');
  const $motoProfileModal = qs('#motoProfileModal');
  const $motoProfileClose = qs('#motoProfileClose');
  const $motoProfileCancel = qs('#motoProfileCancel');
  const $motoProfileSave = qs('#motoProfileSave');
  const $motoProfilePhoto = qs('#motoProfilePhoto');
  const $motoProfilePreview = qs('#motoProfilePreview');
  const $motoProfileFallback = qs('#motoProfileFallback');
  const $motoProfileRemovePhoto = qs('#motoProfileRemovePhoto');
  const $profileName = qs('#profileName');
  const $profilePlate = qs('#profilePlate');
  const $profileBrand = qs('#profileBrand');
  const $profileModel = qs('#profileModel');
  const $profileYear = qs('#profileYear');
  const $profileCc = qs('#profileCc');
  const $profileTank = qs('#profileTank');
  const $profileOil = qs('#profileOil');
  const $profileTires = qs('#profileTires');
  const $profileBudget = qs('#profileBudget');
  let pendingMotoPhoto = '';

  /* =========================
     Utils UI
  ========================= */
  function safeTextLocal(s){
    return (s ?? '').toString().replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
  }

  function slugifyKey(name){
    const base = (name || 'moto').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,'-')
      .replace(/^-+|-+$/g,'');
    return base || 'moto';
  }

  function uniqueMotoKey(store, baseKey){
    let k = baseKey;
    let i = 2;
    while(store.motos && store.motos[k]){
      k = `${baseKey}-${i}`;
      i++;
    }
    return k;
  }

  function hydrateMotoSelect(store, preferKey=null){
    if(!motoSelect) return;

    const prev = preferKey || store.selected_moto || motoSelect.value;
    const motos = Object.entries(store.motos || {})
      .map(([key, m]) => ({ key, name: m?.meta?.name || key }))
      .sort((a,b)=> (a.name || '').localeCompare(b.name || ''));

    motoSelect.innerHTML = motos
      .map(m => `<option value="${safeTextLocal(m.key)}">${safeTextLocal(m.name)}</option>`)
      .join('');

    const exists = motos.some(m => m.key === prev);
    motoSelect.value = exists ? prev : (motos[0]?.key || 'apache200');
  }

  function isModalOpen(modalEl){
    return !!(modalEl && !modalEl.classList.contains('hidden') && modalEl.getAttribute('aria-hidden') !== 'true');
  }

  function closeAnyOpenModal(){
    if(isModalOpen($docsModal)) closeDocsModal();
    if(isModalOpen($motoModal)) closeMotoModal();
    if(isModalOpen($delMotoModal)) closeDelMotoModal();
    if(isModalOpen($reminderModal)) closeReminderModal();
    if(isModalOpen($motoProfileModal)) closeMotoProfileModal();
  }

  function setProfilePhotoPreview(dataUrl){
    pendingMotoPhoto = dataUrl || '';
    if(!$motoProfilePreview || !$motoProfileFallback) return;
    if(pendingMotoPhoto){
      $motoProfilePreview.src = pendingMotoPhoto;
      $motoProfilePreview.classList.remove('hidden');
      $motoProfileFallback.classList.add('hidden');
    } else {
      $motoProfilePreview.removeAttribute('src');
      $motoProfilePreview.classList.add('hidden');
      $motoProfileFallback.classList.remove('hidden');
    }
  }

  async function compressMotoPhoto(file){
    if(!file || !file.type.startsWith('image/')) throw new Error('Selecciona una imagen válida.');
    if(file.size > 12 * 1024 * 1024) throw new Error('La foto es demasiado pesada. Usa una menor de 12 MB.');
    let bitmap;
    let revokeUrl = '';
    if('createImageBitmap' in window){
      bitmap = await createImageBitmap(file);
    } else {
      revokeUrl = URL.createObjectURL(file);
      bitmap = await new Promise((resolve,reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('No pude leer esta imagen.'));
        img.src = revokeUrl;
      });
    }
    const maxW = 520;
    const maxH = 390;
    const ratio = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * ratio));
    const height = Math.max(1, Math.round(bitmap.height * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha:false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,width,height);
    ctx.drawImage(bitmap,0,0,width,height);
    bitmap.close?.();
    if(revokeUrl) URL.revokeObjectURL(revokeUrl);
    let quality = .74;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while(dataUrl.length > 90000 && quality > .42){
      quality -= .08;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    if(dataUrl.length > 140000) throw new Error('No pude comprimir suficientemente esta foto. Prueba con otra más sencilla.');
    return dataUrl;
  }

  function openMotoProfileModal(focusBudget=false){
    if(!$motoProfileModal) return;
    const moto = getMoto(loadStore());
    const meta = moto?.meta || {};
    if($profileName) $profileName.value = meta.name || '';
    if($profilePlate) $profilePlate.value = meta.plate || '';
    if($profileBrand) $profileBrand.value = meta.brand || '';
    if($profileModel) $profileModel.value = meta.model || '';
    if($profileYear) $profileYear.value = meta.year || '';
    if($profileCc) $profileCc.value = meta.cc || '';
    if($profileTank) $profileTank.value = meta.tankLiters || '';
    if($profileOil) $profileOil.value = meta.oilSpec || '';
    if($profileTires) $profileTires.value = meta.tirePressure || '';
    if($profileBudget) $profileBudget.value = meta.monthlyBudget || '';
    setProfilePhotoPreview(meta.photoDataUrl || '');
    if($motoProfilePhoto) $motoProfilePhoto.value = '';
    $motoProfileOverlay?.classList.remove('hidden');
    $motoProfileModal.classList.remove('hidden');
    $motoProfileModal.setAttribute('aria-hidden','false');
    setTimeout(() => { try { (focusBudget ? $profileBudget : $profileName)?.focus(); } catch{} }, 0);
  }

  function closeMotoProfileModal(){
    if(!$motoProfileModal) return;
    $motoProfileModal.classList.add('hidden');
    $motoProfileModal.setAttribute('aria-hidden','true');
    $motoProfileOverlay?.classList.add('hidden');
    pendingMotoPhoto = '';
  }

  function saveMotoProfile(){
    const name = ($profileName?.value || '').trim();
    if(!name) return toast('El nombre de la moto es obligatorio.', 'warn', 2400);
    const store = loadStore();
    const key = getMotoKey(store);
    const moto = store.motos[key];
    moto.meta = {
      ...(moto.meta || {}),
      name,
      plate:($profilePlate?.value || '').trim().toUpperCase(),
      brand:($profileBrand?.value || '').trim(),
      model:($profileModel?.value || '').trim(),
      year:Number($profileYear?.value) || null,
      cc:Number($profileCc?.value) || null,
      tankLiters:Number($profileTank?.value) || null,
      oilSpec:($profileOil?.value || '').trim(),
      tirePressure:($profileTires?.value || '').trim(),
      monthlyBudget:Number($profileBudget?.value) || null,
      photoDataUrl:pendingMotoPhoto
    };
    saveStore(store);
    hydrateMotoSelect(store,key);
    closeMotoProfileModal();
    fullRender();
    toast('Perfil de la moto actualizado.', 'ok', 1800);
  }

  function initMotoProfile(){
    on($btnEditMotoProfile,'click',() => openMotoProfileModal(false));
    on($btnEditBudget,'click',() => openMotoProfileModal(true));
    on($motoProfileClose,'click',closeMotoProfileModal);
    on($motoProfileCancel,'click',closeMotoProfileModal);
    on($motoProfileOverlay,'click',closeMotoProfileModal);
    on($motoProfileSave,'click',saveMotoProfile);
    on($motoProfileRemovePhoto,'click',() => setProfilePhotoPreview(''));
    on($motoProfilePhoto,'change',async (event) => {
      const file = event.target.files?.[0];
      if(!file) return;
      try { setStatus('Preparando foto…','ok'); setProfilePhotoPreview(await compressMotoPhoto(file)); setStatus('Foto lista','ok',1000); }
      catch(error){ toast(error.message || 'No pude procesar la foto.','warn',3200); }
    });
  }

  function ensureEnhancedFields(){
    const gasForm = qs('#subformGasolina');
    const actions = qs('.form-actions', formInner || document);

    if(gasForm && !qs('#fuelFullTank', gasForm)){
      gasForm.insertAdjacentHTML('beforeend', `
        <label class="check check--inline">
          <input id="fuelFullTank" type="checkbox" />
          Tanque lleno
        </label>
        <div class="inlineNote">
          Si dejas el costo vacio pero pones litros y precio/L, MotoLog lo calcula solo.
        </div>
        <div class="fuelSnapshot" id="fuelSnapshot">
          <div class="fuelSnapshot__title" id="fuelSnapshotTitle">Sin contexto todavia</div>
          <p class="fuelSnapshot__body" id="fuelSnapshotBody">Cuando pongas kilometraje y litros, aqui veras distancia desde la ultima carga, rendimiento estimado y costo por km.</p>
          <div class="fuelSnapshot__meta" id="fuelSnapshotMeta"></div>
        </div>
      `);
    }

    if(actions && !qs('#subformRepuesto')){
      actions.insertAdjacentHTML('beforebegin', `
        <div class="subform" id="subformRepuesto" hidden>
          <h3 class="subTitle">Detalle repuesto</h3>
          <div class="formGrid">
            <label for="repCategoria">Categoria</label>
            <select id="repCategoria">
              <option value="motor">Motor</option>
              <option value="frenos">Frenos</option>
              <option value="transmision">Transmision</option>
              <option value="suspension">Suspension</option>
              <option value="electrico">Electrico</option>
              <option value="consumible">Consumible</option>
            </select>

            <label for="repNombre">Nombre</label>
            <input id="repNombre" type="text" placeholder="Ej: Pastillas delanteras" />

            <label for="repMarca">Marca</label>
            <input id="repMarca" type="text" placeholder="Ej: Yamaha / Geniun / ProX" />

            <label for="repRef">Referencia</label>
            <input id="repRef" type="text" placeholder="Ej: FA185" />

            <label for="repGarantiaFecha">Garantia hasta</label>
            <input id="repGarantiaFecha" type="date" />

            <label for="repGarantiaKm">Garantia km</label>
            <input id="repGarantiaKm" type="number" inputmode="numeric" min="0" placeholder="Ej: 28000" />
          </div>
        </div>
      `);
    }

    if(actions && !qs('#subformSintoma')){
      actions.insertAdjacentHTML('beforebegin', `
        <div class="subform" id="subformSintoma" hidden>
          <h3 class="subTitle">Detalle sintoma</h3>
          <div class="formGrid">
            <label for="sinCategoria">Zona</label>
            <select id="sinCategoria">
              <option value="motor">Motor</option>
              <option value="frenos">Frenos</option>
              <option value="electrico">Electrico</option>
              <option value="suspension">Suspension</option>
              <option value="llantas">Llantas</option>
              <option value="ruido">Ruido</option>
            </select>

            <label for="sinSeveridad">Severidad</label>
            <select id="sinSeveridad">
              <option value="1">1 - leve</option>
              <option value="2">2 - baja</option>
              <option value="3" selected>3 - media</option>
              <option value="4">4 - alta</option>
              <option value="5">5 - urgente</option>
            </select>
          </div>

          <label class="check check--inline">
            <input id="sinRepite" type="checkbox" />
            Se repite
          </label>
        </div>
      `);
    }
  }

  function getCoachRefs(){
    return {
      eyebrow: qs('#formCoachEyebrow'),
      title: qs('#formCoachTitle'),
      body: qs('#formCoachBody'),
      meta: qs('#formCoachMeta'),
      fuelTitle: qs('#fuelSnapshotTitle'),
      fuelBody: qs('#fuelSnapshotBody'),
      fuelMeta: qs('#fuelSnapshotMeta')
    };
  }

  function renderMetaList(container, items){
    if(!container) return;
    const clean = (items || []).filter(Boolean);
    container.innerHTML = clean
      .map(item => `<span class="formCoach__metaItem">${safeTextLocal(item)}</span>`)
      .join('');
  }

  function setCoachState({ eyebrow, title, body, meta=[] }){
    const refs = getCoachRefs();
    if(refs.eyebrow) refs.eyebrow.textContent = eyebrow || 'Registro';
    if(refs.title) refs.title.textContent = title || 'Todo listo';
    if(refs.body) refs.body.textContent = body || '';
    renderMetaList(refs.meta, meta);
  }

  function setFuelSnapshotState({ title, body, meta=[] }){
    const refs = getCoachRefs();
    if(refs.fuelTitle) refs.fuelTitle.textContent = title || 'Sin contexto todavia';
    if(refs.fuelBody) refs.fuelBody.textContent = body || '';
    renderMetaList(refs.fuelMeta, meta);
  }

  function refreshRegistrarInsights(){
    const type = ML.getCurrentType?.();
    const store = loadStore();
    const moto = getMoto(store);
    const events = moto?.events || [];
    const currentKm = getCurrentKm(events);
    const fuelInsights = ML.computeFuelInsights ? ML.computeFuelInsights(events) : { fuels: [], avgKmPerL:null, avgCostPerKm:null, spend30:null };
    const spendInsights = ML.computeSpendInsights ? ML.computeSpendInsights(events) : { total30:null };

    const kmInput = Number(qs('#km')?.value || NaN);
    const costInput = Number(qs('#costo')?.value || NaN);
    const liters = Number(qs('#fuelLitros')?.value || NaN);
    const pricePerLiter = Number(qs('#fuelPrecioLitro')?.value || NaN);
    const station = (qs('#fuelEstacion')?.value || '').trim();
    const fuelTotal = Number.isFinite(costInput) && costInput > 0
      ? costInput
      : (Number.isFinite(liters) && liters > 0 && Number.isFinite(pricePerLiter) && pricePerLiter > 0
        ? Math.round(liters * pricePerLiter)
        : null);
    const previousFuel = fuelInsights.fuels?.[fuelInsights.fuels.length - 1] || null;

    if(!type){
      setCoachState({
        eyebrow: 'Empieza por elegir un tipo',
        title: 'Te voy mostrando contexto util mientras llenas el registro.',
        body: 'La idea no es solo guardar datos, sino entender gastos, rendimiento y proximos cuidados.',
        meta: currentKm ? [`Km actual: ${ML.fmtKm(currentKm)} km`] : []
      });
      setFuelSnapshotState({
        title: 'Sin contexto todavia',
        body: 'Cuando pongas kilometraje y litros, aqui veras distancia desde la ultima carga, rendimiento estimado y costo por km.'
      });
      return;
    }

    if(type === 'gasolina'){
      const deltaKm = previousFuel && Number.isFinite(kmInput) ? (kmInput - Number(previousFuel.km || 0)) : null;
      const estimatedPerf = deltaKm && deltaKm > 0 && liters > 0 ? deltaKm / liters : null;
      const estimatedCostKm = deltaKm && deltaKm > 0 && fuelTotal ? fuelTotal / deltaKm : null;

      setCoachState({
        eyebrow: 'Gasolina con seguimiento',
        title: estimatedPerf
          ? 'Esta carga ya te dice cuanto estas rindiendo.'
          : 'Cada tanqueada puede convertirse en una metrica util.',
        body: estimatedPerf
          ? `Si guardas asi, quedaran ${ML.fmtKm(deltaKm)} km desde la carga anterior, cerca de ${estimatedPerf.toFixed(1)} km/L${estimatedCostKm ? ` y ${ML.money(Math.round(estimatedCostKm))}/km` : ''}.`
          : (previousFuel
            ? 'Te falta el kilometraje de esta carga o los litros para calcular distancia, consumo y costo por km.'
            : 'Esta seria tu primera carga con seguimiento. Desde la siguiente ya empezamos a medir rendimiento.'),
        meta: [
          previousFuel ? `Ultima carga: ${ML.fmtKm(previousFuel.km)} km` : 'Sin carga previa',
          fuelInsights.avgKmPerL ? `Promedio reciente: ${fuelInsights.avgKmPerL.toFixed(1)} km/L` : '',
          fuelInsights.spend30 ? `Gasolina 30d: ${ML.money(Math.round(fuelInsights.spend30))}` : ''
        ]
      });

      setFuelSnapshotState({
        title: previousFuel ? `Ultima carga: ${ML.fmtKm(previousFuel.km)} km` : 'Primera carga registrada',
        body: estimatedPerf
          ? `La distancia contra la carga anterior seria de ${ML.fmtKm(deltaKm)} km.`
          : (previousFuel
            ? 'Con kilometraje + litros te muestro rendimiento estimado y costo por km antes de guardar.'
            : 'Desde la siguiente carga podremos medir distancia y eficiencia.'),
        meta: [
          station ? `Estacion: ${station}` : '',
          fuelTotal ? `Total estimado: ${ML.money(Math.round(fuelTotal))}` : '',
          estimatedPerf ? `Estimado: ${estimatedPerf.toFixed(1)} km/L` : '',
          estimatedCostKm ? `Costo/km: ${ML.money(Math.round(estimatedCostKm))}` : ''
        ]
      });
      return;
    }

    if(type === 'mantenimiento'){
      const checks = [
        qs('#chkAceite')?.checked ? 'aceite' : '',
        qs('#chkFiltroAceite')?.checked ? 'filtro aceite' : '',
        qs('#chkFiltroAire')?.checked ? 'filtro aire' : '',
        qs('#chkCadena')?.checked ? 'cadena' : '',
        qs('#chkFrenos')?.checked ? 'frenos' : '',
        qs('#chkLuces')?.checked ? 'luces' : ''
      ].filter(Boolean);
      const lastMaintenance = events.filter(e => e.tipo === 'mantenimiento').slice(-1)[0] || null;

      setCoachState({
        eyebrow: 'Mantenimiento con memoria',
        title: checks.length ? `Se va a guardar: ${checks.join(', ')}.` : 'Marca lo que si revisaste o cambiaste.',
        body: lastMaintenance
          ? `Ultimo mantenimiento: ${lastMaintenance.fecha} ${lastMaintenance.km ? `· ${ML.fmtKm(lastMaintenance.km)} km.` : "· Kilometraje sin registrar."}`
          : 'Tu primer mantenimiento registrado va a empezar a alimentar recordatorios automaticos y contexto historico.',
        meta: [
          currentKm ? `Km actual: ${ML.fmtKm(currentKm)} km` : '',
          spendInsights.total30 ? `Gasto 30d: ${ML.money(Math.round(spendInsights.total30))}` : ''
        ]
      });
      return;
    }

    if(type === 'repuesto'){
      setCoachState({
        eyebrow: 'Repuesto con garantia',
        title: 'Si agregas fecha o km de garantia, entra directo a alertas.',
        body: 'Un repuesto sin marca, referencia o garantia termina siendo solo una factura perdida. Aqui puedes dejarlo util.',
        meta: [
          qs('#repCategoria')?.value ? `Categoria: ${qs('#repCategoria')?.value}` : '',
          currentKm ? `Km actual: ${ML.fmtKm(currentKm)} km` : ''
        ]
      });
      return;
    }

    if(type === 'sintoma'){
      const severity = Number(qs('#sinSeveridad')?.value || 3);
      const repeats = !!qs('#sinRepite')?.checked;
      setCoachState({
        eyebrow: 'Sintoma con prioridad',
        title: severity >= 4 || repeats ? 'Esto ya merece seguimiento cercano.' : 'Deja una nota clara para detectar si va empeorando.',
        body: repeats
          ? 'Como marcaste que se repite, te va a quedar mas visible en historial y sera mas facil relacionarlo con mantenimientos o repuestos.'
          : 'Registrar sintomas temprano sirve para encontrar patrones antes de que el dano sea caro.',
        meta: [
          `Severidad: ${severity}/5`,
          repeats ? 'Marcado como repetitivo' : '',
          currentKm ? `Km actual: ${ML.fmtKm(currentKm)} km` : ''
        ]
      });
    }
  }

  function initSmartForm(){
    ensureEnhancedFields();

    const watchedSelectors = [
      '#km', '#costo', '#descripcion',
      '#fuelLitros', '#fuelPrecioLitro', '#fuelEstacion', '#fuelFullTank',
      '#mntTipo', '#mntTaller',
      '#chkAceite', '#chkFiltroAceite', '#chkFiltroAire', '#chkCadena', '#chkFrenos', '#chkLuces',
      '#repCategoria', '#repNombre', '#repMarca', '#repRef', '#repGarantiaFecha', '#repGarantiaKm',
      '#sinCategoria', '#sinSeveridad', '#sinRepite'
    ];

    watchedSelectors.forEach(selector => {
      const el = qs(selector);
      if(!el) return;
      on(el, 'input', refreshRegistrarInsights);
      on(el, 'change', refreshRegistrarInsights);
    });

    window.addEventListener('motolog:render', refreshRegistrarInsights);
    window.addEventListener('motolog:form-type', refreshRegistrarInsights);
    window.addEventListener('motolog:form-cleared', refreshRegistrarInsights);
    window.addEventListener('motolog:store-replaced', () => {
      const freshStore = loadStore();
      hydrateMotoSelect(freshStore, freshStore.selected_moto);
      fullRender();
      refreshRegistrarInsights();
    });
  }

  /* =========================
     Export / Import
  ========================= */
  function download(filename, text){
    if(window.MotoLogAndroid){
      window.MotoLogAndroid.exportBackup(filename, text);
      return;
    }
    const a = document.createElement('a');
    a.setAttribute('href', 'data:application/json;charset=utf-8,' + encodeURIComponent(text));
    a.setAttribute('download', filename);
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function doExport(){
    const store = loadStore();
    const now = new Date();
    const stamp = now.toISOString().slice(0,19).replace(/[:T]/g,'-');
    const filename = `MotoLog-backup-${stamp}.json`;
    download(filename, JSON.stringify(store, null, 2));
    if(!window.MotoLogAndroid) toast('Copia exportada', 'ok', 1800);
  }

  function doImportFromFile(file){
    if(!file) return;

    const name = (file.name || '').toLowerCase();
    if(name && !name.endsWith('.json')){
      toast('Ese archivo no parece JSON 🤨 Igual lo intento...', 'warn', 2600);
    }

    const reader = new FileReader();
    reader.onload = () => {
      try{
        const parsed = JSON.parse(String(reader.result || ''));
        const currentFormat = parsed?.motos && typeof parsed.motos === 'object'
          && !Array.isArray(parsed.motos) && Object.keys(parsed.motos).length;
        const legacyFormat = Array.isArray(parsed?.apache200) || Array.isArray(parsed?.apache180);
        if(!currentFormat && !legacyFormat) throw new Error('Formato de copia desconocido');
        const store = ensureStoreShape(parsed);
        if(!confirm('¿Reemplazar los datos de este dispositivo con los de la copia?')) return;
        if(!saveStore(store)) return;
        hydrateMotoSelect(store, store.selected_moto);

        toast('Backup importado ✅', 'ok', 1800);
        closeForm();
        fullRender();
        activateTabById('tabDashboard', true);
      } catch(e){
        console.error(e);
        toast('Ese archivo no parece un backup válido 😅', 'bad', 4200);
        setStatus('Import inválido', 'bad', 1800);
      }
    };
    reader.onerror = () => toast('No se pudo leer la copia.', 'bad', 4000);
    reader.readAsText(file);
  }

  /* =========================
     Modal Moto (Agregar)
  ========================= */
  function openMotoModal(){
    if(!$motoModal) return;
    if($motoOverlay) $motoOverlay.classList.remove('hidden');
    $motoModal.classList.remove('hidden');
    $motoModal.setAttribute('aria-hidden','false');
    setTimeout(()=>{ try{ $motoName?.focus(); } catch{} }, 0);
  }

  function closeMotoModal(){
    if(!$motoModal) return;
    $motoModal.classList.add('hidden');
    $motoModal.setAttribute('aria-hidden','true');
    if($motoOverlay) $motoOverlay.classList.add('hidden');
    if($motoName) $motoName.value = '';
    if($motoKey)  $motoKey.value = '';
  }

  function addMotoFromModal(){
    const name = ($motoName?.value || '').trim();
    const keyInput = ($motoKey?.value || '').trim();

    if(!name){
      toast('Ponle un nombre a la moto 🙃', 'warn', 2400);
      return;
    }

    const store = loadStore();
    const baseKey = keyInput ? slugifyKey(keyInput) : slugifyKey(name);
    const key = uniqueMotoKey(store, baseKey);

    const base = defaultStore();
    const motoTemplate = JSON.parse(JSON.stringify(base.motos.apache200));

    store.motos[key] = {
      meta: { id:key, name, cc: null, plate: '' },
      events: [],
      docs: { soat:null, rtm:null, imp:null },
      reminders: JSON.parse(JSON.stringify(motoTemplate.reminders))
    };

    store.selected_moto = key;
    saveStore(store);

    hydrateMotoSelect(store, key);
    toast('Moto agregada 🏍️', 'ok', 1600);
    closeMotoModal();
    fullRender();
  }

  /* =========================
     Modal Eliminar Moto
  ========================= */
  function openDelMotoModal(){
    if(!$delMotoModal) {
      toast('No está el modal de eliminar en el HTML.', 'warn', 2600);
      return;
    }

    const store = loadStore();
    const key = getMotoKey(store);
    const moto = store.motos?.[key];
    const name = moto?.meta?.name || key;

    if($delMotoName) $delMotoName.textContent = name;

    if($delMotoOverlay) $delMotoOverlay.classList.remove('hidden');
    $delMotoModal.classList.remove('hidden');
    $delMotoModal.setAttribute('aria-hidden','false');

    setTimeout(()=>{ try{ $delMotoConfirm?.focus(); } catch{} }, 0);
  }

  function closeDelMotoModal(){
    if(!$delMotoModal) return;
    $delMotoModal.classList.add('hidden');
    $delMotoModal.setAttribute('aria-hidden','true');
    if($delMotoOverlay) $delMotoOverlay.classList.add('hidden');
  }

  function deleteCurrentMoto(){
    const store = loadStore();
    const key = getMotoKey(store);

    const keys = Object.keys(store.motos || {});
    if(keys.length <= 1){
      toast('No puedes borrar la última moto 😅', 'warn', 2600);
      setStatus('Acción bloqueada', 'warn', 1600);
      return;
    }

    delete store.motos[key];

    const newKeys = Object.keys(store.motos || {});
    store.selected_moto = newKeys[0] || 'apache200';

    if(!saveStore(store)) return;
    window.dispatchEvent(new CustomEvent('motolog:moto-deleted', { detail: key }));
    hydrateMotoSelect(store, store.selected_moto);

    toast('Moto eliminada 🗑️', 'ok', 1600);
    closeDelMotoModal();
    closeForm();
    fullRender();
    activateTabById('tabDashboard', true);
  }

  /* =========================
     ✅ Modal Recordatorios (crear)
  ========================= */
  let editingReminder = null;

  function openReminderModal(reminder = null){
    if(!$reminderModal){
      toast('No está el modal de recordatorios en el HTML 😅', 'warn', 2600);
      return;
    }

    editingReminder = reminder ? { id: reminder.id, moto: getMotoKey(loadStore()) } : null;
    if($reminderTitle) $reminderTitle.textContent = reminder ? 'Editar recordatorio' : 'Nuevo recordatorio';
    if($remName) $remName.value = reminder?.name ?? '';
    if($remDate) $remDate.value = reminder?.due_date ?? '';
    if($remKm)   $remKm.value = reminder?.due_km ?? '';
    if($remDesc) $remDesc.value = reminder?.desc ?? '';

    if($reminderOverlay) $reminderOverlay.classList.remove('hidden');
    $reminderModal.classList.remove('hidden');
    $reminderModal.setAttribute('aria-hidden','false');

    setTimeout(()=>{ try{ $remName?.focus(); } catch{} }, 0);
  }

  function closeReminderModal(){
    if(!$reminderModal) return;
    $reminderModal.classList.add('hidden');
    $reminderModal.setAttribute('aria-hidden','true');
    if($reminderOverlay) $reminderOverlay.classList.add('hidden');
  }

  function saveReminderFromModal(){
    const name = ($remName?.value || '').trim();
    const dueDateISO = ($remDate?.value || '').trim(); // YYYY-MM-DD
    const dueKmRaw = ($remKm?.value || '').toString().trim();
    const desc = ($remDesc?.value || '').trim();

    if(!name){
      toast('Nombre obligatorio 🙃', 'warn', 2400);
      setStatus('Falta nombre', 'warn', 1600);
      return;
    }
    if(!dueDateISO && !dueKmRaw){
      toast('Pon fecha o km (o ambos). Si no, no es recordatorio, es decoración.', 'warn', 3200);
      setStatus('Falta vencimiento', 'warn', 1800);
      return;
    }

    const store = loadStore();
    const motoKey = editingReminder?.moto ?? getMotoKey(store);
    const moto = store.motos?.[motoKey];
    if(!moto){
      toast('No encontré la moto actual 😵‍💫', 'bad', 2800);
      return;
    }

    const dueKm = dueKmRaw ? Number(dueKmRaw) : null;
    if(dueKm !== null && (!Number.isSafeInteger(dueKm) || dueKm < 0)){
      toast('Escribe un kilometraje entero válido.', 'warn');
      return;
    }

    const r = {
      id: editingReminder?.id ?? globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random(),
      name,
      due_date: dueDateISO || null,
      due_km: dueKm,
      desc
    };

    moto.reminders = Array.isArray(moto.reminders) ? moto.reminders : [];
    if(editingReminder){
      const index = moto.reminders.findIndex(item => item.id === editingReminder.id);
      if(index < 0){
        toast('Este recordatorio ya no está disponible.', 'warn');
        closeReminderModal();
        return;
      }
      moto.reminders[index] = r;
    } else {
      moto.reminders.push(r);
    }

    store.selected_moto = motoKey;
    if(!saveStore(store)) return;

    toast('Recordatorio guardado ✅', 'ok', 1600);
    closeReminderModal();
    fullRender();
    activateTabById('tabRecordatorios', true);
  }

  /* =========================
     Menú simple (opcional)
  ========================= */
  /* =========================
     Bindings UI
  ========================= */
  function initButtons(){
    (buttons || []).forEach(btn=>{
      on(btn, 'click', ()=>{
        const type = btn.dataset.type;
        if(!type) return;
        showFormForType(type);
        activateTabById('tabRegistrar', true);
      });
    });

    ($quickActions || []).forEach(btn=>{
      on(btn, 'click', ()=>{
        const { go, type } = btn.dataset;
        activateTabById(go, true);
        if(go === 'tabRegistrar' && type) showFormForType(type);
      });
    });

    on($fabAdd, 'click', ()=>{
      activateTabById('tabRegistrar', true);
      showFormForType('mantenimiento');
    });

    on(cancelarBtn, 'click', (ev)=>{
      ev.preventDefault?.();
      closeForm();
    });

    on(guardarBtn, 'click', (ev)=>{
      ev.preventDefault?.();
      try{
        const { event, error } = buildEventFromForm();
        if(error){
          toast(error, 'warn', 2600);
          setStatus(error, 'warn', 1800);
          return;
        }
        pushEvent(event);
        toast('Evento guardado ✅', 'ok', 1600);
        closeForm();
        fullRender();
        activateTabById('tabDashboard', true);
      } catch (e){
        console.error(e);
        toast('Se rompió algo al guardar (mira consola).', 'bad', 4500);
        setStatus('Error guardando', 'bad', 2200);
      }
    });

    on(formInner, 'submit', (e)=> e.preventDefault());
    on(formSection, 'submit', (e)=> e.preventDefault());
  }

  function initDocs(){
    on($btnEditDocs,  'click', openDocsModal);
    on($btnEditDocs2, 'click', openDocsModal);
    on($btnEditImp,   'click', openDocsModal);

    on($docsClose,  'click', closeDocsModal);
    on($docsCancel, 'click', closeDocsModal);
    on($docsSave,   'click', saveDocsFromModal);
    on($docsOverlay,'click', closeDocsModal);
  }

  function initReminders(){
    on(qs('#remindersBody'), 'click', event => {
      const button = event.target.closest('[data-action="edit-reminder"]');
      if(!button) return;
      const reminder = getMoto(loadStore()).reminders.find(item => item.id === button.dataset.remId);
      if(reminder) openReminderModal(reminder);
    });
    // Antes: creaba "Nuevo recordatorio" sin preguntar nada
    // Ahora: abre modal y guarda con info real
    on($btnAddReminder, 'click', ()=>{
      activateTabById('tabRecordatorios', true);
      openReminderModal();
    });

    // Modal bindings
    on($reminderClose, 'click', closeReminderModal);
    on($reminderCancel,'click', closeReminderModal);
    on($reminderOverlay,'click', closeReminderModal);
    on($reminderSave,  'click', saveReminderFromModal);

    // Enter en modal => guardar (pero sin romper textarea)
    on($reminderModal, 'keydown', (e)=>{
      if(e.key !== 'Enter') return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if(tag === 'textarea') return;
      e.preventDefault();
      saveReminderFromModal();
    });
  }

  function initHistoryFilters(){
    on($filterTipo, 'change', ()=> fullRender());

    if($searchTxt){
      const debounced = debounce(() => fullRender(), 160);
      on($searchTxt, 'input', debounced);
    }
  }

  function initMotoSelect(){
    on(motoSelect, 'change', ()=>{
      closeForm();
      const store = loadStore();
      const val = motoSelect.value;

      const key = normalizeMotoKey ? normalizeMotoKey(val) : val;
      store.selected_moto = (store.motos && store.motos[key]) ? key : val;

      saveStore(store);
      toast('Moto cambiada 🏍️', 'ok', 1400);
      fullRender();
    });
  }

  function initMotoModal(){
    on($motoClose, 'click', closeMotoModal);
    on($motoCancel,'click', closeMotoModal);
    on($motoOverlay,'click', closeMotoModal);
    on($motoSave,  'click', addMotoFromModal);

    on($motoModal, 'keydown', (e)=>{
      if(e.key === 'Enter'){
        e.preventDefault();
        addMotoFromModal();
      }
    });
  }

  function initDelMotoModal(){
    on($delMotoClose, 'click', closeDelMotoModal);
    on($delMotoCancel,'click', closeDelMotoModal);
    on($delMotoOverlay,'click', closeDelMotoModal);
    on($delMotoConfirm,'click', deleteCurrentMoto);

    on($delMotoModal, 'keydown', (e)=>{
      if(e.key === 'Enter'){
        e.preventDefault();
        deleteCurrentMoto();
      }
    });
  }

  function initExportImport(){
    on($btnExport, 'click', doExport);

    on($btnImport, 'click', ()=>{
      if($importFile) $importFile.click();
      else toast('No encuentro el input de importación 😅', 'warn');
    });

    on($importFile, 'change', (e)=>{
      const file = e.target.files && e.target.files[0];
      doImportFromFile(file);
      e.target.value = '';
    });
  }

  function initMenu(){
    const menu = qs('#garageMenu');
    if(!menu) return;

    const actions = {
      add: openMotoModal,
      delete: openDelMotoModal,
      export: doExport,
      import: () => $btnImport?.click(),
      reminder: () => {
        activateTabById('tabRecordatorios');
        openReminderModal();
      }
    };

    on($btnMenu, 'click', () => {
      const store = loadStore();
      const key = getMotoKey(store);
      qs('#garageMenuMoto').textContent = store.motos[key]?.meta?.name || key;
      menu.showModal();
    });

    qsa('[data-menu-action]', menu).forEach(button => {
      on(button, 'click', () => {
        menu.close();
        actions[button.dataset.menuAction]();
      });
    });

    on(menu, 'click', event => {
      if(event.target !== menu) return;
      const { left, right, top, bottom } = menu.getBoundingClientRect();
      if(event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) menu.close();
    });
  }

  function initGlobalKeys(){
    document.addEventListener('keydown', (e)=>{
      if(e.key !== 'Escape') return;
      closeAnyOpenModal();
    });
  }

  /* =========================
     Init general
  ========================= */
  function init(){
    initTabs();

    const store = loadStore();
    hydrateMotoSelect(store, store.selected_moto);

    initButtons();
    initDocs();
    initReminders();
    initHistoryFilters();
    initMotoSelect();
    initSmartForm();
    initMotoModal();
    initMotoProfile();
    initDelMotoModal();
    initExportImport();
    initMenu();
    initGlobalKeys();

    setStatus('Listo', 'ok');
    fullRender();
    refreshRegistrarInsights();

    try{
      const $fecha = qs('#fecha');
      if($fecha && !$fecha.value) $fecha.value = todayISO();
    } catch {}
  }

  init();

})();
