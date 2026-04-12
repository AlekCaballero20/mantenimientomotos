(() => {
  'use strict';

  const ML = window.MotoLog;
  const firebaseNs = window.firebase;

  const ui = {
    appMode: document.querySelector('#appMode'),
    authButton: document.querySelector('#authButton'),
    syncBadge: document.querySelector('#syncBadge'),
    syncUser: document.querySelector('#syncUser'),
    syncMessage: document.querySelector('#syncMessage'),
    syncRefresh: document.querySelector('#syncRefresh')
  };

  const CONFIG = {
    apiKey: 'AIzaSyATEJpquIqVhcLgFgaQzDDgrK7MTElOQeU',
    authDomain: 'motolog-28a85.firebaseapp.com',
    projectId: 'motolog-28a85',
    storageBucket: 'motolog-28a85.firebasestorage.app',
    messagingSenderId: '781471390336',
    appId: '1:781471390336:web:ec0627112d26c82db0a465'
  };

  const ALLOWED_EMAILS = new Set([
    'alekcaballeromusic@gmail.com',
    'catalina.medina.leal@gmail.com'
  ]);

  const STORE_COLLECTION = 'motologStores';
  const STORE_DOC = 'shared';

  let auth = null;
  let db = null;
  let currentUser = null;
  let docRef = null;
  let unsubscribeSnapshot = null;
  let pendingTimer = null;
  let isApplyingRemote = false;
  let lastUploadedClientTs = null;

  function notify(message, tone='ok', ms=2600){
    try{ ML?.toast?.(message, tone, ms); } catch {}
  }

  function normalizeEmail(email){
    return String(email || '').trim().toLowerCase();
  }

  function cloneStore(store){
    return JSON.parse(JSON.stringify(store || {}));
  }

  function getStorageKey(){
    return ML?.storageKey || 'motoLogDataV2';
  }

  function getStoreTimestamp(store, fallback=null){
    const value = store?.updated_at || fallback || '';
    const ts = Date.parse(value);
    return Number.isFinite(ts) ? ts : 0;
  }

  function scoreStore(store){
    if(!store || typeof store !== 'object') return 0;
    const motos = Object.values(store.motos || {});
    return motos.reduce((acc, moto) => {
      const events = Array.isArray(moto?.events) ? moto.events.length : 0;
      const docs = moto?.docs ? Object.values(moto.docs).filter(Boolean).length : 0;
      const reminders = Array.isArray(moto?.reminders) ? moto.reminders.length : 0;
      return acc + (events * 5) + (docs * 2) + reminders;
    }, 0);
  }

  function choosePreferredStore(localStore, remoteStore, remoteFallbackTs=null){
    if(!remoteStore) return localStore;
    if(!localStore) return remoteStore;

    const localTs = getStoreTimestamp(localStore);
    const remoteTs = getStoreTimestamp(remoteStore, remoteFallbackTs);

    if(localTs && remoteTs && Math.abs(localTs - remoteTs) > 1000){
      return localTs > remoteTs ? localStore : remoteStore;
    }

    return scoreStore(localStore) >= scoreStore(remoteStore) ? localStore : remoteStore;
  }

  function emitStoreReplaced(reason){
    window.dispatchEvent(new CustomEvent('motolog:store-replaced', { detail:{ reason } }));
  }

  function persistLocalStore(store, reason='remote'){
    try{
      localStorage.setItem(getStorageKey(), JSON.stringify(store));
      emitStoreReplaced(reason);
    } catch (error){
      console.error('[MotoLogCloud] No pude actualizar el cache local', error);
      notify('No pude actualizar el cache local.', 'bad', 3200);
    }
  }

  function setUiState({
    mode='local',
    pill='Local cache',
    badge='Modo local',
    user='Sin sesion',
    message='Tus cambios quedan guardados en este dispositivo.',
    authLabel='Entrar',
    refreshLabel='Traer cambios',
    refreshDisabled=true
  } = {}){
    if(ui.appMode){
      ui.appMode.dataset.mode = mode;
      ui.appMode.textContent = pill;
    }
    if(ui.syncBadge) ui.syncBadge.textContent = badge;
    if(ui.syncUser) ui.syncUser.textContent = user;
    if(ui.syncMessage) ui.syncMessage.textContent = message;
    if(ui.authButton){
      ui.authButton.textContent = authLabel;
      ui.authButton.disabled = false;
    }
    if(ui.syncRefresh){
      ui.syncRefresh.textContent = refreshLabel;
      ui.syncRefresh.disabled = !!refreshDisabled;
    }
  }

  function stopRemoteSubscription(){
    if(unsubscribeSnapshot){
      try{ unsubscribeSnapshot(); } catch {}
      unsubscribeSnapshot = null;
    }
  }

  async function uploadStore(store, reason='save'){
    if(!currentUser || !docRef) return;

    const clean = ML.ensureStoreShape(cloneStore(store));
    clean.version = Math.max(Number(clean.version) || 0, 5);
    clean.updated_at = clean.updated_at || new Date().toISOString();
    lastUploadedClientTs = clean.updated_at;

    setUiState({
      mode: 'syncing',
      pill: 'Syncing',
      badge: 'Sincronizando',
      user: normalizeEmail(currentUser.email),
      message: reason === 'bootstrap'
        ? 'Subiendo la base compartida a Firebase.'
        : 'Guardando cambios en Firebase...',
      authLabel: 'Salir',
      refreshDisabled: false
    });

    await docRef.set({
      store: clean,
      updated_at: firebaseNs.firestore.FieldValue.serverTimestamp(),
      updated_at_client: clean.updated_at,
      updated_by: normalizeEmail(currentUser.email),
      version: clean.version
    }, { merge: true });

    setUiState({
      mode: 'cloud',
      pill: 'Firebase sync',
      badge: 'Compartido',
      user: normalizeEmail(currentUser.email),
      message: 'Tus cambios ya quedaron sincronizados en Firebase.',
      authLabel: 'Salir',
      refreshDisabled: false
    });
  }

  async function bootstrapSharedStore(){
    if(!docRef) return;

    setUiState({
      mode: 'syncing',
      pill: 'Syncing',
      badge: 'Conectando',
      user: normalizeEmail(currentUser?.email),
      message: 'Revisando el estado compartido en Firebase...',
      authLabel: 'Salir',
      refreshDisabled: false
    });

    const localStore = ML.ensureStoreShape(cloneStore(ML.loadStore()));
    const snapshot = await docRef.get();
    const remoteData = snapshot.exists ? snapshot.data() : null;
    const remoteStore = remoteData?.store ? ML.ensureStoreShape(cloneStore(remoteData.store)) : null;
    const chosen = choosePreferredStore(localStore, remoteStore, remoteData?.updated_at_client || null);

    if(remoteStore && chosen === remoteStore){
      isApplyingRemote = true;
      persistLocalStore(remoteStore, 'firebase-bootstrap');
      isApplyingRemote = false;
      setUiState({
        mode: 'cloud',
        pill: 'Firebase sync',
        badge: 'Compartido',
        user: normalizeEmail(currentUser?.email),
        message: 'Datos compartidos cargados desde Firebase.',
        authLabel: 'Salir',
        refreshDisabled: false
      });
      return;
    }

    await uploadStore(chosen, 'bootstrap');
  }

  function subscribeToRemoteStore(){
    if(!docRef) return;

    stopRemoteSubscription();
    unsubscribeSnapshot = docRef.onSnapshot((snapshot) => {
      if(!snapshot.exists) return;
      const data = snapshot.data() || {};
      if(!data.store) return;

      const remoteStore = ML.ensureStoreShape(cloneStore(data.store));
      const remoteClientTs = remoteStore.updated_at || data.updated_at_client || null;

      if(remoteClientTs && lastUploadedClientTs && remoteClientTs === lastUploadedClientTs){
        setUiState({
          mode: 'cloud',
          pill: 'Firebase sync',
          badge: 'Compartido',
          user: normalizeEmail(currentUser?.email),
          message: 'Todo sincronizado.',
          authLabel: 'Salir',
          refreshDisabled: false
        });
        return;
      }

      const localStore = ML.ensureStoreShape(cloneStore(ML.loadStore()));
      const preferred = choosePreferredStore(localStore, remoteStore, remoteClientTs);
      if(preferred !== remoteStore) return;

      isApplyingRemote = true;
      persistLocalStore(remoteStore, 'firebase-snapshot');
      isApplyingRemote = false;

      setUiState({
        mode: 'cloud',
        pill: 'Firebase sync',
        badge: 'Compartido',
        user: normalizeEmail(currentUser?.email),
        message: `Cambios compartidos actualizados${data.updated_by ? ` por ${data.updated_by}` : ''}.`,
        authLabel: 'Salir',
        refreshDisabled: false
      });
    }, (error) => {
      console.error('[MotoLogCloud] Error escuchando Firebase', error);
      setUiState({
        mode: 'error',
        pill: 'Sync error',
        badge: 'Sincronizacion detenida',
        user: normalizeEmail(currentUser?.email),
        message: 'Firebase respondio con error. La app sigue funcionando local.',
        authLabel: 'Salir',
        refreshDisabled: false
      });
      notify('Firebase no pudo escuchar cambios remotos.', 'warn', 3200);
    });
  }

  function queueSync(store){
    if(!currentUser || !docRef || isApplyingRemote) return;

    const clean = ML.ensureStoreShape(cloneStore(store));
    clearTimeout(pendingTimer);
    pendingTimer = window.setTimeout(() => {
      uploadStore(clean, 'save').catch((error) => {
        console.error('[MotoLogCloud] Error subiendo cambios', error);
        setUiState({
          mode: 'error',
          pill: 'Sync error',
          badge: 'Pendiente',
          user: normalizeEmail(currentUser?.email),
          message: 'No pude subir el ultimo cambio. Quedo guardado localmente.',
          authLabel: 'Salir',
          refreshDisabled: false
        });
        notify('El ultimo cambio quedo local; Firebase no respondio.', 'warn', 3400);
      });
    }, 700);
  }

  async function signIn(){
    if(!auth) return;
    const provider = new firebaseNs.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try{
      await auth.signInWithPopup(provider);
    } catch (error){
      if(error?.code === 'auth/popup-closed-by-user') return;
      console.error('[MotoLogCloud] Error iniciando sesion', error);
      notify('No pude abrir Google Sign-In.', 'warn', 3200);
    }
  }

  async function signOut(){
    if(!auth) return;
    await auth.signOut();
  }

  async function handleAuthState(user){
    stopRemoteSubscription();
    clearTimeout(pendingTimer);

    if(!user){
      currentUser = null;
      docRef = null;
      setUiState({
        mode: 'local',
        pill: 'Local cache',
        badge: 'Modo local',
        user: 'Sin sesion',
        message: 'Tus cambios quedan en este dispositivo. Entra con Google para compartirlos en Firebase.',
        authLabel: 'Entrar',
        refreshDisabled: true
      });
      return;
    }

    const email = normalizeEmail(user.email);
    if(!ALLOWED_EMAILS.has(email)){
      notify('Ese correo no esta autorizado en esta version.', 'bad', 3600);
      await auth.signOut();
      return;
    }

    currentUser = user;
    docRef = db.collection(STORE_COLLECTION).doc(STORE_DOC);

    try{
      await bootstrapSharedStore();
      subscribeToRemoteStore();
    } catch (error){
      console.error('[MotoLogCloud] Error conectando con Firebase', error);
      setUiState({
        mode: 'error',
        pill: 'Sync error',
        badge: 'Pendiente',
        user: email,
        message: 'No pude leer Firebase. La app sigue usable en modo local.',
        authLabel: 'Salir',
        refreshDisabled: false
      });
      notify('Firebase no quedo listo. Revisa Auth/Firestore en la consola.', 'warn', 3600);
    }
  }

  async function refreshSharedStore(){
    if(!currentUser || !docRef) return signIn();
    await bootstrapSharedStore();
  }

  function bindUi(){
    if(ui.authButton){
      ui.authButton.addEventListener('click', () => {
        if(currentUser) signOut().catch(console.error);
        else signIn();
      });
    }

    if(ui.syncRefresh){
      ui.syncRefresh.addEventListener('click', () => {
        refreshSharedStore().catch((error) => {
          console.error('[MotoLogCloud] Error refrescando Firebase', error);
          notify('No pude traer los cambios remotos.', 'warn', 3200);
        });
      });
    }
  }

  function initWithoutFirebase(){
    window.MotoLogCloud = {
      queueSync: () => {},
      signIn: () => Promise.resolve(),
      signOut: () => Promise.resolve(),
      refreshSharedStore: () => Promise.resolve()
    };

    if(ui.authButton) ui.authButton.disabled = true;
    if(ui.syncRefresh) ui.syncRefresh.disabled = true;

    setUiState({
      mode: 'local',
      pill: 'Local cache',
      badge: 'Modo local',
      user: 'Sin Firebase',
      message: 'No cargue Firebase en este arranque, asi que la app queda funcionando local.',
      authLabel: 'Entrar',
      refreshDisabled: true
    });
  }

  async function init(){
    if(!ML || !firebaseNs){
      initWithoutFirebase();
      return;
    }

    bindUi();

    if(!firebaseNs.apps.length){
      firebaseNs.initializeApp(CONFIG);
    }

    auth = firebaseNs.auth();
    db = firebaseNs.firestore();

    try{
      await auth.setPersistence(firebaseNs.auth.Auth.Persistence.LOCAL);
    } catch {}

    try{
      await db.enablePersistence({ synchronizeTabs: true });
    } catch {}

    window.MotoLogCloud = {
      queueSync,
      signIn,
      signOut,
      refreshSharedStore
    };

    auth.onAuthStateChanged((user) => {
      handleAuthState(user).catch((error) => {
        console.error('[MotoLogCloud] Error manejando la sesion', error);
        setUiState({
          mode: 'error',
          pill: 'Sync error',
          badge: 'Pendiente',
          user: normalizeEmail(user?.email),
          message: 'La sesion se abrio, pero Firebase no termino de configurar.',
          authLabel: user ? 'Salir' : 'Entrar',
          refreshDisabled: !user
        });
      });
    });
  }

  init().catch((error) => {
    console.error('[MotoLogCloud] Error inicializando', error);
    initWithoutFirebase();
  });
})();
