// =========================================================================
// CLOUD AUTH, SYNC & ADMIN AUTHORITY MODULE — REPORTES DENTALES ONLINE
// =========================================================================

(function () {
    const ACCENT_MAP = {
        '#4F46E5': '#4338CA',
        '#0D9488': '#0F766E',
        '#DB2777': '#BE185D',
        '#7C3AED': '#6D28D9',
        '#2563EB': '#1D4ED8',
        '#059669': '#047857'
    };

    const DEMO_USERS_KEY = 'dentalOnline_demo_users_v1';
    const DEMO_SESSION_KEY = 'dentalOnline_demo_session_v1';

    let sbClient = null;
    let currentUser = null;
    let onAuthReadyCallback = null;
    let saveDebounceTimer = null;
    let pendingStateToSync = null;
    let listenersBound = false;

    function getConfig() {
        return window.DENTAL_ONLINE_CONFIG || {
            APP_NAME: 'Reportes Dentales Online',
            APP_AUTHOR: 'By Carlos Neira Rojas',
            SUPABASE_URL: '',
            SUPABASE_ANON_KEY: ''
        };
    }

    function isCloudConfigured() {
        const cfg = getConfig();
        return Boolean(
            cfg.SUPABASE_URL &&
            cfg.SUPABASE_URL.trim().startsWith('http') &&
            cfg.SUPABASE_ANON_KEY &&
            cfg.SUPABASE_ANON_KEY.trim().length > 20 &&
            window.supabase &&
            typeof window.supabase.createClient === 'function'
        );
    }

    function getSupabase() {
        if (!sbClient && isCloudConfigured()) {
            const cfg = getConfig();
            sbClient = window.supabase.createClient(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_ANON_KEY.trim(), {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true
                }
            });
        }
        return sbClient;
    }

    function setSyncPill(mode, text) {
        const pill = document.getElementById('sync-status-pill');
        if (!pill) return;
        pill.className = `sync-status-pill ${mode}`;
        pill.textContent = text;
    }

    function applyAccentColor(hex) {
        const color = ACCENT_MAP[hex] ? hex : '#4F46E5';
        const hover = ACCENT_MAP[color] || '#4338CA';
        document.documentElement.style.setProperty('--primary', color);
        document.documentElement.style.setProperty('--primary-hover', hover);

        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (themeMeta) themeMeta.setAttribute('content', color);

        document.querySelectorAll('#accent-color-picker .accent-swatch').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === color);
        });
    }

    function applySignatureLabels(titlePrefix) {
        let label = 'Firma del Doctor';
        if (titlePrefix === 'Doctora') label = 'Firma de la Doctora';
        else if (titlePrefix === 'Odontólogo(a)') label = 'Firma del Odontólogo(a)';

        ['print-sign-label-standard', 'print-sign-label-summary', 'print-sign-label-analytics'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = label;
        });
    }

    function getStorageKey() {
        return currentUser ? `dentalOnlineState_${currentUser.id}` : 'dentalOnlineState_guest';
    }

    // ---------------------------------------------------------------------
    // DEMO / PREVIEW MODE STORAGE (cuando aún no se pega Supabase en config.js)
    // ---------------------------------------------------------------------
    function getDemoUsers() {
        try {
            const raw = localStorage.getItem(DEMO_USERS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {}

        const initialAdmin = [{
            id: 'demo-admin-1',
            email: 'admin@dental.pe',
            password: 'admin123',
            full_name: 'Carlos Neira Rojas',
            role: 'admin',
            title_prefix: 'Doctor',
            clinic_name: 'Clínica Dental',
            office_number: 'Consultorio 1',
            accent_color: '#4F46E5',
            is_active: true,
            created_at: new Date().toISOString()
        }];
        localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(initialAdmin));
        return initialAdmin;
    }

    function saveDemoUsers(users) {
        localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
    }

    // ---------------------------------------------------------------------
    // AUTH UI HELPERS
    // ---------------------------------------------------------------------
    function showLoginError(msg) {
        const el = document.getElementById('login-error');
        if (!el) return;
        if (!msg) {
            el.classList.add('hidden');
            el.textContent = '';
        } else {
            el.textContent = msg;
            el.classList.remove('hidden');
        }
    }

    function showAuthScreen() {
        const authOverlay = document.getElementById('auth-overlay');
        const appContainer = document.getElementById('app-container');
        const demoBox = document.getElementById('auth-demo-box');

        if (authOverlay) authOverlay.classList.remove('hidden');
        if (appContainer) appContainer.classList.add('hidden');
        if (demoBox) demoBox.classList.toggle('hidden', isCloudConfigured());
    }

    function showAppScreen(user) {
        const authOverlay = document.getElementById('auth-overlay');
        const appContainer = document.getElementById('app-container');
        const banner = document.getElementById('cloud-mode-banner');
        const userBadge = document.getElementById('header-user-badge');
        const adminTabBtn = document.getElementById('tab-btn-admin');

        if (authOverlay) authOverlay.classList.add('hidden');
        if (appContainer) appContainer.classList.remove('hidden');
        if (banner) banner.classList.toggle('hidden', isCloudConfigured());

        if (userBadge) {
            const icon = user.role === 'admin' ? '👑' : '🩺';
            const displayName = user.full_name || user.email;
            userBadge.textContent = `${icon} ${displayName}`;
            userBadge.title = `${user.email} (${user.role === 'admin' ? 'Administrador' : 'Profesional'})`;
        }

        if (adminTabBtn) {
            adminTabBtn.classList.toggle('hidden', user.role !== 'admin');
        }

        applyAccentColor(user.accent_color || '#4F46E5');
        applySignatureLabels(user.title_prefix || 'Doctor');

        if (isCloudConfigured()) {
            setSyncPill('synced', '☁️ Nube Activa');
        } else {
            setSyncPill('offline', '🧪 Vista Previa Local');
        }
    }

    // ---------------------------------------------------------------------
    // CLOUD STATE LOAD & SAVE
    // ---------------------------------------------------------------------
    function buildDefaultConfigFromProfile(profile) {
        return {
            doctorTitle: profile.title_prefix || 'Doctor',
            doctorName: profile.full_name || '',
            clinicName: profile.clinic_name || '',
            officeNumber: profile.office_number || '',
            accentColor: profile.accent_color || '#4F46E5'
        };
    }

    async function loadUserAppState(user) {
        const localRaw = localStorage.getItem(`dentalOnlineState_${user.id}`);
        let localState = null;
        try {
            if (localRaw) localState = JSON.parse(localRaw);
        } catch (e) {}

        if (!isCloudConfigured()) {
            if (localState) return localState;
            return { config: buildDefaultConfigFromProfile(user), records: [], shifts: [], completedCycles: [] };
        }

        try {
            setSyncPill('saving', '⏳ Sincronizando...');
            const sb = getSupabase();
            const { data, error } = await sb
                .from('user_app_data')
                .select('state, updated_at')
                .eq('user_id', user.id)
                .maybeSingle();

            if (error) throw error;

            if (data && data.state && Object.keys(data.state).length > 0) {
                const cloudState = data.state;
                cloudState.config = Object.assign(buildDefaultConfigFromProfile(user), cloudState.config || {});
                localStorage.setItem(`dentalOnlineState_${user.id}`, JSON.stringify(cloudState));
                setSyncPill('synced', '☁️ Guardado en la nube');
                return cloudState;
            }

            // Primera vez del usuario en la nube: crear estado inicial con su perfil personalizado
            const freshState = localState || {
                config: buildDefaultConfigFromProfile(user),
                records: [],
                shifts: [],
                completedCycles: []
            };
            await pushStateToCloud(freshState);
            return freshState;
        } catch (err) {
            console.warn('No se pudo cargar de la nube, usando copia local:', err);
            setSyncPill('offline', '⚠️ Modo sin conexión');
            return localState || { config: buildDefaultConfigFromProfile(user), records: [], shifts: [], completedCycles: [] };
        }
    }

    async function pushStateToCloud(stateObj) {
        if (!currentUser || !isCloudConfigured()) return;
        const sb = getSupabase();
        setSyncPill('saving', '⏳ Guardando...');
        try {
            const { error } = await sb
                .from('user_app_data')
                .upsert({
                    user_id: currentUser.id,
                    state: stateObj,
                    updated_at: new Date().toISOString()
                }, { onConflict: 'user_id' });

            if (error) throw error;

            // Mantener sincronizado el perfil público del usuario con su configuración
            if (stateObj && stateObj.config) {
                await sb
                    .from('profiles')
                    .update({
                        full_name: stateObj.config.doctorName || currentUser.full_name,
                        title_prefix: stateObj.config.doctorTitle || currentUser.title_prefix || 'Doctor',
                        clinic_name: stateObj.config.clinicName || '',
                        office_number: stateObj.config.officeNumber || '',
                        accent_color: stateObj.config.accentColor || '#4F46E5'
                    })
                    .eq('id', currentUser.id);
            }

            pendingStateToSync = null;
            setSyncPill('synced', '☁️ Guardado en la nube');
        } catch (err) {
            console.error('Error guardando en la nube:', err);
            pendingStateToSync = stateObj;
            setSyncPill('offline', '⚠️ Pendiente de sincronizar');
        }
    }

    function saveAppState(stateObj) {
        if (!currentUser) return;
        try {
            localStorage.setItem(getStorageKey(), JSON.stringify(stateObj));
        } catch (e) {
            console.error('Error guardando caché local:', e);
        }

        if (stateObj && stateObj.config) {
            if (stateObj.config.accentColor) applyAccentColor(stateObj.config.accentColor);
            if (stateObj.config.doctorTitle) applySignatureLabels(stateObj.config.doctorTitle);

            // Actualizar datos en modo demo también
            if (!isCloudConfigured()) {
                const users = getDemoUsers();
                const idx = users.findIndex(u => u.id === currentUser.id);
                if (idx !== -1) {
                    users[idx].full_name = stateObj.config.doctorName || users[idx].full_name;
                    users[idx].title_prefix = stateObj.config.doctorTitle || users[idx].title_prefix;
                    users[idx].clinic_name = stateObj.config.clinicName || '';
                    users[idx].office_number = stateObj.config.officeNumber || '';
                    users[idx].accent_color = stateObj.config.accentColor || '#4F46E5';
                    saveDemoUsers(users);
                    currentUser = users[idx];
                }
                setSyncPill('offline', '🧪 Guardado (Vista Previa)');
                return;
            }
        }

        if (!isCloudConfigured()) return;

        pendingStateToSync = stateObj;
        setSyncPill('saving', '⏳ Guardando...');
        if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
        saveDebounceTimer = setTimeout(() => {
            pushStateToCloud(stateObj);
        }, 600);
    }

    // ---------------------------------------------------------------------
    // LOGIN / LOGOUT / SESSION RESTORE
    // ---------------------------------------------------------------------
    async function login(email, password) {
        showLoginError('');
        const cleanEmail = (email || '').trim().toLowerCase();

        if (!isCloudConfigured()) {
            const users = getDemoUsers();
            const found = users.find(u => u.email.toLowerCase() === cleanEmail && u.password === password);
            if (!found) {
                throw new Error('Correo o contraseña incorrectos.');
            }
            if (!found.is_active) {
                throw new Error('Tu cuenta se encuentra suspendida. Contacta al administrador.');
            }
            localStorage.setItem(DEMO_SESSION_KEY, found.id);
            await completeSignIn(found);
            return;
        }

        const sb = getSupabase();
        const { data, error } = await sb.auth.signInWithPassword({
            email: cleanEmail,
            password: password
        });

        if (error) {
            if (error.message && error.message.toLowerCase().includes('invalid login')) {
                throw new Error('Correo o contraseña incorrectos.');
            }
            throw new Error(error.message || 'No se pudo iniciar sesión.');
        }

        const profile = await fetchSupabaseProfile(data.user);
        if (!profile.is_active) {
            await sb.auth.signOut();
            throw new Error('Tu cuenta se encuentra suspendida. Contacta al administrador.');
        }

        await completeSignIn(profile);
    }

    async function fetchSupabaseProfile(authUser) {
        const sb = getSupabase();
        const { data, error } = await sb
            .from('profiles')
            .select('*')
            .eq('id', authUser.id)
            .maybeSingle();

        if (error) throw error;
        if (data) return data;

        // Respaldo si el trigger aún no creó el perfil
        const meta = authUser.user_metadata || {};
        return {
            id: authUser.id,
            email: authUser.email,
            full_name: meta.full_name || authUser.email.split('@')[0],
            role: meta.role || 'doctor',
            title_prefix: meta.title_prefix || 'Doctor',
            clinic_name: meta.clinic_name || '',
            office_number: meta.office_number || '',
            accent_color: meta.accent_color || '#4F46E5',
            is_active: true
        };
    }

    async function completeSignIn(userProfile) {
        currentUser = userProfile;
        showAppScreen(userProfile);

        // Asegurar volver a pestaña 1 o 2 si no es admin
        const state = await loadUserAppState(userProfile);
        if (typeof onAuthReadyCallback === 'function') {
            onAuthReadyCallback(state, userProfile);
        }

        if (userProfile.role === 'admin') {
            adminLoadUsers();
        }

        // Solicitar almacenamiento persistente en tablets/navegadores compatibles
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
        }
    }

    async function logout() {
        if (pendingStateToSync && isCloudConfigured()) {
            await pushStateToCloud(pendingStateToSync);
        }

        if (isCloudConfigured()) {
            const sb = getSupabase();
            await sb.auth.signOut();
        } else {
            localStorage.removeItem(DEMO_SESSION_KEY);
        }

        currentUser = null;
        // Volver a pestaña de configuración para el próximo inicio de sesión
        const firstTab = document.querySelector('.tab-btn[data-target="tab-config"]');
        if (firstTab) firstTab.click();
        showAuthScreen();
    }

    async function changeOwnPassword(newPassword) {
        if (!currentUser) return;
        if (!newPassword || newPassword.length < 6) {
            throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }

        if (!isCloudConfigured()) {
            const users = getDemoUsers();
            const idx = users.findIndex(u => u.id === currentUser.id);
            if (idx !== -1) {
                users[idx].password = newPassword;
                saveDemoUsers(users);
            }
            return;
        }

        const sb = getSupabase();
        const { error } = await sb.auth.updateUser({ password: newPassword });
        if (error) throw error;
    }

    // ---------------------------------------------------------------------
    // ADMIN AUTHORITY PANEL (SOLO ROLE === 'admin')
    // ---------------------------------------------------------------------
    function generateTempPassword() {
        const words = ['Dental', 'Sonrisa', 'Clinica', 'Salud', 'Turno', 'Odonto'];
        const w = words[Math.floor(Math.random() * words.length)];
        const nums = Math.floor(1000 + Math.random() * 9000);
        return `${w}${nums}!`;
    }

    function buildWhatsAppCredentialsMessage(userInfo, password) {
        const cfg = getConfig();
        const appUrl = window.location.href.split('#')[0].split('?')[0];
        const greeting = userInfo.title_prefix === 'Doctora' ? `Hola ${userInfo.full_name}` : `Hola ${userInfo.full_name}`;
        return `${greeting} 👋\n\nYa tienes tu acceso privado a *${cfg.APP_NAME}*:\n\n🔗 Enlace: ${appUrl}\n📧 Correo: ${userInfo.email}\n🔑 Contraseña temporal: ${password}\n\n📱 *Tip para Tablet / Celular:*\nAbre el enlace en Safari (iPad) o Chrome (Android) y elige *"Agregar a pantalla de inicio"* para usarla como app.\n\n☁️ Todos tus registros se guardan de forma privada en tu cuenta y puedes cambiar tu contraseña desde *1. Configuración*.`;
    }

    async function adminCreateUser(payload) {
        if (!currentUser || currentUser.role !== 'admin') {
            throw new Error('Solo el administrador puede crear cuentas.');
        }

        const cleanEmail = payload.email.trim().toLowerCase();
        const meta = {
            full_name: payload.fullName.trim(),
            role: payload.role || 'doctor',
            title_prefix: payload.titlePrefix || 'Doctora',
            clinic_name: (payload.clinicName || '').trim(),
            office_number: (payload.officeNumber || '').trim(),
            accent_color: payload.accentColor || '#4F46E5'
        };

        if (!isCloudConfigured()) {
            const users = getDemoUsers();
            if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
                throw new Error('Ya existe un usuario con ese correo.');
            }
            const newUser = {
                id: 'demo-user-' + Date.now(),
                email: cleanEmail,
                password: payload.password,
                ...meta,
                is_active: true,
                created_at: new Date().toISOString()
            };
            users.push(newUser);
            saveDemoUsers(users);

            // Sembrar su configuración personalizada inicial
            const initialState = {
                config: buildDefaultConfigFromProfile(newUser),
                records: [],
                shifts: [],
                completedCycles: []
            };
            localStorage.setItem(`dentalOnlineState_${newUser.id}`, JSON.stringify(initialState));
            return newUser;
        }

        // En Supabase real: usar cliente efímero para NO cerrar la sesión del administrador
        const cfg = getConfig();
        const ephemeralClient = window.supabase.createClient(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_ANON_KEY.trim(), {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false,
                storageKey: 'sb-admin-ephemeral-signup'
            }
        });

        const { data, error } = await ephemeralClient.auth.signUp({
            email: cleanEmail,
            password: payload.password,
            options: { data: meta }
        });

        if (error) {
            throw new Error(error.message || 'No se pudo crear el usuario en Supabase.');
        }

        const createdId = data && data.user ? data.user.id : null;
        if (createdId) {
            // Confirmar/actualizar perfil como admin por si el trigger usó valores por defecto
            const sb = getSupabase();
            await sb.from('profiles').upsert({
                id: createdId,
                email: cleanEmail,
                ...meta,
                is_active: true
            }, { onConflict: 'id' });
        }

        return { id: createdId, email: cleanEmail, ...meta, is_active: true };
    }

    async function adminLoadUsers() {
        if (!currentUser || currentUser.role !== 'admin') return;
        const tbody = document.querySelector('#admin-users-table tbody');
        if (!tbody) return;

        let users = [];
        try {
            if (!isCloudConfigured()) {
                users = getDemoUsers();
            } else {
                const sb = getSupabase();
                const { data, error } = await sb
                    .from('profiles')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (error) throw error;
                users = data || [];
            }
        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="4" class="text-center" style="color:var(--red);">Error al cargar usuarios: ${err.message}</td></tr>`;
            return;
        }

        const totalEl = document.getElementById('admin-stat-total');
        const activeEl = document.getElementById('admin-stat-active');
        const suspEl = document.getElementById('admin-stat-suspended');

        const activeCount = users.filter(u => u.is_active !== false).length;
        if (totalEl) totalEl.textContent = users.length;
        if (activeEl) activeEl.textContent = activeCount;
        if (suspEl) suspEl.textContent = users.length - activeCount;

        if (users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">No hay usuarios registrados aún.</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        users.forEach(u => {
            const isSelf = u.id === currentUser.id;
            const isActive = u.is_active !== false;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="width:10px; height:10px; border-radius:50%; background:${u.accent_color || '#4F46E5'}; flex-shrink:0;"></span>
                        <div>
                            <div class="fw-bold">${u.full_name || 'Sin nombre'} ${isSelf ? '<small style="color:var(--primary);">(Tú)</small>' : ''}</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">${u.email}</div>
                            ${(u.clinic_name || u.office_number) ? `<div style="font-size:0.74rem; color:var(--text-muted);">${[u.clinic_name, u.office_number].filter(Boolean).join(' · ')}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td>
                    <span class="role-badge ${u.role === 'admin' ? 'role-admin' : 'role-doctor'}">
                        ${u.role === 'admin' ? '👑 Admin' : `🩺 ${u.title_prefix || 'Doctor'}`}
                    </span>
                </td>
                <td>
                    <span class="status-pill ${isActive ? 'active' : 'suspended'}">
                        ${isActive ? '● Activa' : '● Suspendida'}
                    </span>
                </td>
                <td class="text-right" style="white-space: nowrap;">
                    <button type="button" class="btn btn-secondary btn-sm admin-edit-user-btn" data-id="${u.id}" style="padding: 0.35rem 0.65rem; display:inline-flex; margin-right:4px;" title="Editar datos">✏️</button>
                    ${!isSelf ? `
                        <button type="button" class="btn ${isActive ? 'btn-danger' : 'btn-primary'} btn-sm admin-toggle-status-btn" data-id="${u.id}" data-next="${!isActive}" style="padding: 0.35rem 0.7rem; font-size:0.78rem; display:inline-flex;">
                            ${isActive ? 'Suspender' : 'Activar'}
                        </button>
                    ` : ''}
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    async function adminToggleUserStatus(userId, nextActive) {
        if (!currentUser || currentUser.role !== 'admin') return;
        if (userId === currentUser.id) return;

        if (!isCloudConfigured()) {
            const users = getDemoUsers();
            const idx = users.findIndex(u => u.id === userId);
            if (idx !== -1) {
                users[idx].is_active = nextActive;
                saveDemoUsers(users);
            }
        } else {
            const sb = getSupabase();
            const { error } = await sb
                .from('profiles')
                .update({ is_active: nextActive })
                .eq('id', userId);
            if (error) throw error;
        }
        await adminLoadUsers();
    }

    async function adminEditUser(userId) {
        if (!currentUser || currentUser.role !== 'admin') return;
        let userObj = null;

        if (!isCloudConfigured()) {
            userObj = getDemoUsers().find(u => u.id === userId);
        } else {
            const sb = getSupabase();
            const { data } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle();
            userObj = data;
        }
        if (!userObj) return;

        const newName = prompt('Nombre completo del profesional:', userObj.full_name || '');
        if (newName === null) return;
        const newClinic = prompt('Clínica / Centro Dental:', userObj.clinic_name || '');
        if (newClinic === null) return;
        const newOffice = prompt('Consultorio:', userObj.office_number || '');
        if (newOffice === null) return;

        const updates = {
            full_name: newName.trim() || userObj.full_name,
            clinic_name: newClinic.trim(),
            office_number: newOffice.trim()
        };

        if (!isCloudConfigured()) {
            const users = getDemoUsers();
            const idx = users.findIndex(u => u.id === userId);
            if (idx !== -1) {
                Object.assign(users[idx], updates);
                saveDemoUsers(users);
            }
        } else {
            const sb = getSupabase();
            const { error } = await sb.from('profiles').update(updates).eq('id', userId);
            if (error) throw error;
        }
        await adminLoadUsers();
    }

    // ---------------------------------------------------------------------
    // TABLET-FRIENDLY SHARE BACKUP (WhatsApp / Drive / iCloud)
    // ---------------------------------------------------------------------
    async function shareBackup(stateObj) {
        const dataStr = JSON.stringify(stateObj, null, 2);
        const dateStr = new Date().toISOString().split('T')[0];
        const safeName = ((stateObj.config && stateObj.config.doctorName) || 'dental')
            .toLowerCase().replace(/[^a-z0-9]+/gi, '_').slice(0, 24);
        const fileName = `respaldo_${safeName}_${dateStr}.json`;

        try {
            const file = new File([dataStr], fileName, { type: 'application/json' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: 'Respaldo Reportes Dentales',
                    text: `Copia de seguridad del ${dateStr}`,
                    files: [file]
                });
                return;
            }
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }

        // Fallback en computadoras o navegadores sin Web Share de archivos: descarga directa
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // ---------------------------------------------------------------------
    // BIND EVENTS & INIT
    // ---------------------------------------------------------------------
    function bindEvents() {
        if (listenersBound) return;
        listenersBound = true;

        const cfg = getConfig();
        const titleEl = document.getElementById('app-brand-title');
        const authorEl = document.getElementById('app-brand-author');
        const authTitleEl = document.getElementById('auth-app-title');
        const authSubEl = document.getElementById('auth-app-subtitle');
        if (titleEl && cfg.APP_NAME) titleEl.textContent = cfg.APP_NAME;
        if (authorEl && cfg.APP_AUTHOR) authorEl.textContent = cfg.APP_AUTHOR;
        if (authTitleEl && cfg.APP_NAME) authTitleEl.textContent = cfg.APP_NAME;
        if (authSubEl && cfg.APP_AUTHOR) authSubEl.textContent = `Acceso privado autorizado · ${cfg.APP_AUTHOR}`;

        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = document.getElementById('btn-login-submit');
                const email = document.getElementById('login-email').value;
                const pass = document.getElementById('login-password').value;

                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Verificando acceso...';
                }
                try {
                    await login(email, pass);
                    loginForm.reset();
                } catch (err) {
                    showLoginError(err.message || 'No se pudo iniciar sesión.');
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = 'Ingresar al Sistema';
                    }
                }
            });
        }

        // Logout button
        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                if (confirm('¿Deseas cerrar tu sesión en este dispositivo?')) {
                    logout();
                }
            });
        }

        // Change own password
        const passForm = document.getElementById('change-password-form');
        if (passForm) {
            passForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const p1 = document.getElementById('newAccountPassword').value;
                const p2 = document.getElementById('confirmAccountPassword').value;
                if (p1 !== p2) {
                    alert('Las contraseñas no coinciden.');
                    return;
                }
                try {
                    await changeOwnPassword(p1);
                    passForm.reset();
                    alert('✅ Tu contraseña ha sido actualizada correctamente.');
                } catch (err) {
                    alert('Error al actualizar contraseña: ' + err.message);
                }
            });
        }

        // Admin: generate password
        const genBtn = document.getElementById('btn-generate-password');
        if (genBtn) {
            genBtn.addEventListener('click', () => {
                const input = document.getElementById('adminNewPassword');
                if (input) input.value = generateTempPassword();
            });
        }

        // Admin: create user form
        const adminCreateForm = document.getElementById('admin-create-user-form');
        if (adminCreateForm) {
            adminCreateForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = document.getElementById('btn-admin-create-submit');
                const payload = {
                    titlePrefix: document.getElementById('adminNewTitle').value,
                    role: document.getElementById('adminNewRole').value,
                    fullName: document.getElementById('adminNewName').value,
                    email: document.getElementById('adminNewEmail').value,
                    password: document.getElementById('adminNewPassword').value,
                    clinicName: document.getElementById('adminNewClinic').value,
                    officeNumber: document.getElementById('adminNewOffice').value,
                    accentColor: document.getElementById('adminNewColor').value
                };

                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Creando cuenta...';
                }

                try {
                    const created = await adminCreateUser(payload);
                    const msg = buildWhatsAppCredentialsMessage(created, payload.password);
                    const box = document.getElementById('admin-credentials-box');
                    const pre = document.getElementById('admin-credentials-text');
                    if (pre) pre.textContent = msg;
                    if (box) box.classList.remove('hidden');

                    adminCreateForm.reset();
                    await adminLoadUsers();
                } catch (err) {
                    alert('❌ ' + err.message);
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = '✅ Crear Cuenta de Usuario';
                    }
                }
            });
        }

        // Admin: copy credentials
        const copyBtn = document.getElementById('btn-copy-credentials');
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const text = document.getElementById('admin-credentials-text')?.textContent || '';
                try {
                    await navigator.clipboard.writeText(text);
                    copyBtn.textContent = '✅ ¡Mensaje copiado! Pégalo en WhatsApp';
                    setTimeout(() => {
                        copyBtn.textContent = '📋 Copiar Mensaje de Acceso para WhatsApp';
                    }, 2500);
                } catch (e) {
                    alert('Selecciona y copia el texto del recuadro verde.');
                }
            });
        }

        // Admin: refresh list
        const refreshBtn = document.getElementById('btn-admin-refresh');
        if (refreshBtn) refreshBtn.addEventListener('click', adminLoadUsers);

        // Admin: table actions
        const adminTableBody = document.querySelector('#admin-users-table tbody');
        if (adminTableBody) {
            adminTableBody.addEventListener('click', async (e) => {
                const toggleBtn = e.target.closest('.admin-toggle-status-btn');
                const editBtn = e.target.closest('.admin-edit-user-btn');

                if (toggleBtn) {
                    const id = toggleBtn.dataset.id;
                    const nextActive = toggleBtn.dataset.next === 'true';
                    const actionWord = nextActive ? 'activar' : 'suspender';
                    if (confirm(`¿Seguro que deseas ${actionWord} esta cuenta?`)) {
                        try {
                            await adminToggleUserStatus(id, nextActive);
                        } catch (err) {
                            alert('Error al actualizar estado: ' + err.message);
                        }
                    }
                } else if (editBtn) {
                    try {
                        await adminEditUser(editBtn.dataset.id);
                    } catch (err) {
                        alert('Error al editar usuario: ' + err.message);
                    }
                }
            });
        }

        // Reconexión automática cuando vuelve internet en la tablet
        window.addEventListener('online', () => {
            if (pendingStateToSync && isCloudConfigured()) {
                pushStateToCloud(pendingStateToSync);
            } else if (currentUser && isCloudConfigured()) {
                setSyncPill('synced', '☁️ Guardado en la nube');
            }
        });

        window.addEventListener('offline', () => {
            if (currentUser && isCloudConfigured()) {
                setSyncPill('offline', '⚠️ Sin internet (guardado local)');
            }
        });

        // Registrar Service Worker para PWA (solo en http/https)
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
    }

    async function init(onReady) {
        onAuthReadyCallback = onReady;
        bindEvents();

        if (!isCloudConfigured()) {
            const savedId = localStorage.getItem(DEMO_SESSION_KEY);
            if (savedId) {
                const users = getDemoUsers();
                const found = users.find(u => u.id === savedId && u.is_active !== false);
                if (found) {
                    await completeSignIn(found);
                    return;
                }
            }
            showAuthScreen();
            return;
        }

        try {
            const sb = getSupabase();
            const { data: { session } } = await sb.auth.getSession();
            if (session && session.user) {
                const profile = await fetchSupabaseProfile(session.user);
                if (profile && profile.is_active !== false) {
                    await completeSignIn(profile);
                    return;
                }
                await sb.auth.signOut();
            }
        } catch (err) {
            console.error('Error verificando sesión:', err);
        }

        showAuthScreen();
    }

    window.CloudManager = {
        init,
        isCloudConfigured,
        getCurrentUser: () => currentUser,
        getStorageKey,
        saveAppState,
        applyAccentColor,
        applySignatureLabels,
        shareBackup,
        adminLoadUsers
    };
})();
