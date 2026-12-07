let editingId = null;
let fileHandle = null;
let tempTreatments = [];
let appListenersInitialized = false;

const DEFAULT_TREATMENTS = [
    "Consulta / Evaluación",
    "Profilaxis / Limpieza",
    "Resina (1 cara)",
    "Resina Compuesta (>1 cara)",
    "Extracción Simple",
    "Extracción Compleja / Tercera Molar",
    "Endodoncia",
    "Corona / Prótesis Fija",
    "Prótesis Removible",
    "Blanqueamiento Dental",
    "Control de Ortodoncia",
    "Instalación de Brackets Superiores",
    "Instalación de Brackets Inferiores",
    "Otro"
];

function createEmptyAppState() {
    return {
        config: {
            doctorTitle: 'Doctor',
            doctorName: '',
            clinicName: '',
            officeNumber: '',
            accentColor: '#4F46E5',
            treatments: [...DEFAULT_TREATMENTS]
        },
        records: [],
        shifts: [],
        completedCycles: []
    };
}

let appState = createEmptyAppState();

// DOM Elements
const DOM = {
    // Tabs
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabPanes: document.querySelectorAll('.tab-pane'),
    
    // Config Form
    configForm: document.getElementById('config-form'),
    doctorTitle: document.getElementById('doctorTitle'),
    doctorName: document.getElementById('doctorName'),
    clinicName: document.getElementById('clinicName'),
    officeNumber: document.getElementById('officeNumber'),
    accentColorPicker: document.getElementById('accent-color-picker'),
    
    // Config Treatments
    newTreatmentInput: document.getElementById('newTreatmentInput'),
    btnAddTreatment: document.getElementById('btn-add-treatment'),
    configTreatmentsList: document.getElementById('config-treatments-list'),
    
    // Backup UI
    btnShareBackup: document.getElementById('btn-share-backup'),
    btnExportData: document.getElementById('btn-export-data'),
    btnImportData: document.getElementById('btn-import-data'),
    importFileInput: document.getElementById('import-file-input'),
    
    // Auto-Save UI
    autoSaveSection: document.getElementById('auto-save-section'),
    autoSaveInactive: document.getElementById('auto-save-inactive'),
    autoSaveActive: document.getElementById('auto-save-active'),
    autoSavePath: document.getElementById('auto-save-path'),
    btnSetupAutoSave: document.getElementById('btn-setup-autosave'),
    btnStopAutoSave: document.getElementById('btn-stop-autosave'),
    fsUnsupportedMsg: document.getElementById('file-system-api-unsupported'),
    
    // Record Form
    recordForm: document.getElementById('record-form'),
    recordDate: document.getElementById('recordDate'),
    patientName: document.getElementById('patientName'),
    treatment: document.getElementById('treatment'),
    isDischarge: document.getElementById('isDischarge'),
    quantity: document.getElementById('quantity'),
    treatmentAmount: document.getElementById('treatment-amount'),
    treatmentSubtotalHint: document.getElementById('treatment-subtotal-hint'),
    btnAddTempTreatment: document.getElementById('btn-add-temp-treatment'),
    tempTreatmentsSection: document.getElementById('temp-treatments-section'),
    tempTreatmentsTableBody: document.querySelector('#temp-treatments-table tbody'),
    amount: document.getElementById('amount'),
    paymentMethod: document.getElementById('paymentMethod'),
    mixedPaymentSection: document.getElementById('mixed-payment-section'),
    amountCash: document.getElementById('amountCash'),
    amountDigital: document.getElementById('amountDigital'),
    
    // Tables
    recentTableBody: document.querySelector('#recent-table tbody'),
    recentTableTitle: document.getElementById('recent-table-title'),
    recentLiveCash: document.getElementById('recent-live-cash'),
    recentLiveYape: document.getElementById('recent-live-yape'),
    recentLiveTotal: document.getElementById('recent-live-total'),
    
    // Report UI
    filterStartDate: document.getElementById('filterStartDate'),
    filterEndDate: document.getElementById('filterEndDate'),
    btnGenerateReport: document.getElementById('btn-generate-report'),
    btnPrint: document.getElementById('btn-print'),
    btnPrintSummary: document.getElementById('btn-print-summary'),
    
    // Preview UI
    previewContent: document.getElementById('report-preview-content'),
    previewTableContainer: document.getElementById('report-preview-table-container'),
    previewEmpty: document.getElementById('report-preview-empty'),
    previewTotalTreatments: document.getElementById('preview-total-treatments'),
    previewTotalCash: document.getElementById('preview-total-cash'),
    previewTotalYape: document.getElementById('preview-total-yape'),
    previewTotalAll: document.getElementById('preview-total-all'),
    previewTotalAltas: document.getElementById('preview-total-altas'),
    previewTreatmentsTableBody: document.querySelector('#preview-treatments-table tbody'),
    reportAltasSection: document.getElementById('report-altas-section'),
    reportAltasList: document.getElementById('report-altas-list'),
    
    // Altas History UI
    btnShowAltasHistory: document.getElementById('btn-show-altas-history'),
    btnCloseAltasHistory: document.getElementById('btn-close-altas-history'),
    altasHistorySection: document.getElementById('altas-history-section'),
    altasHistoryTableBody: document.querySelector('#altas-history-table tbody'),
    
    // Print DOM Standard
    printStandardReport: document.getElementById('print-standard-report'),
    printSummaryReport: document.getElementById('print-summary-report'),
    printClinicName: document.getElementById('print-clinic-name'),
    printDoctorName: document.getElementById('print-doctor-name'),
    printOfficeNumber: document.getElementById('print-office-number'),
    printDateRange: document.getElementById('print-date-range'),
    printTreatmentsTableBody: document.getElementById('print-treatments-table-body'),
    printAltasSection: document.getElementById('print-altas-section'),
    printAltasListContainer: document.getElementById('print-altas-list-container'),
    printCashTotal: document.getElementById('print-cash-total'),
    printYapeTotal: document.getElementById('print-yape-total'),
    printGrandTotal: document.getElementById('print-grand-total'),
    printAltasTitle: document.getElementById('print-altas-title'),
    printTotalAltas: document.getElementById('print-total-altas'),
    printGenerationDate: document.getElementById('print-generation-date'),
    printSignDoctorName: document.getElementById('print-sign-doctor-name'),
    
    // Print DOM Summary (Nuevo Formato)
    printSummaryClinicName: document.getElementById('print-summary-clinic-name'),
    printSummaryDoctorName: document.getElementById('print-summary-doctor-name'),
    printSummaryOfficeNumber: document.getElementById('print-summary-office-number'),
    printSummaryDateRange: document.getElementById('print-summary-date-range'),
    printKpiRestauraciones: document.getElementById('print-kpi-restauraciones'),
    printKpiAltas: document.getElementById('print-kpi-altas'),
    printKpiControlesOrto: document.getElementById('print-kpi-controles-orto'),
    printKpiCirugias: document.getElementById('print-kpi-cirugias'),
    printKpiNuevosOrto: document.getElementById('print-kpi-nuevos-orto'),
    printKpiNuevosOrtoUnpaid: document.getElementById('print-kpi-nuevos-orto-unpaid'),
    printKpiTotalProduccion: document.getElementById('print-kpi-total-produccion'),
    printSummaryCash: document.getElementById('print-summary-cash'),
    printSummaryYape: document.getElementById('print-summary-yape'),
    printSummaryGrandTotal: document.getElementById('print-summary-grand-total'),
    printSummarySignDoctorName: document.getElementById('print-summary-sign-doctor-name'),
    printSummaryGenerationDate: document.getElementById('print-summary-generation-date'),
    
    // Shift Control UI
    shiftForm: document.getElementById('shift-form'),
    shiftDate: document.getElementById('shiftDate'),
    shiftStart: document.getElementById('shiftStart'),
    shiftEnd: document.getElementById('shiftEnd'),
    cycleCountLabel: document.getElementById('cycle-count-label'),
    cyclePercentLabel: document.getElementById('cycle-percent-label'),
    cycleProgressBar: document.getElementById('cycle-progress-bar'),
    cycleRemainingMsg: document.getElementById('cycle-remaining-msg'),
    shiftsActiveTableBody: document.querySelector('#shifts-active-table tbody'),
    cyclesHistoryTableBody: document.querySelector('#cycles-history-table tbody'),
    
    // Bulk Shift & Calendar UI
    bulkShiftForm: document.getElementById('bulk-shift-form'),
    bulkStartDate: document.getElementById('bulkStartDate'),
    bulkEndDate: document.getElementById('bulkEndDate'),
    bulkStart: document.getElementById('bulkStart'),
    bulkEnd: document.getElementById('bulkEnd'),
    btnPrevMonth: document.getElementById('btn-prev-month'),
    btnNextMonth: document.getElementById('btn-next-month'),
    calendarMonthYear: document.getElementById('calendar-month-year'),
    calendarGrid: document.getElementById('calendar-grid'),
    
    // Analytics UI
    analyticsPeriodsContainer: document.getElementById('analytics-periods-container'),
    btnAddPeriod: document.getElementById('btn-add-period'),
    btnGenerateAnalytics: document.getElementById('btn-generate-analytics'),
    btnPrintAnalyticsSummary: document.getElementById('btn-print-analytics-summary'),
    btnPrintAnalyticsSummaryTop: document.getElementById('btn-print-analytics-summary-top'),
    analyticsComparativeTableContainer: document.getElementById('analytics-comparative-table-container'),
    printAnalyticsSummaryReport: document.getElementById('print-analytics-summary-report'),
    printAnalyticsClinicName: document.getElementById('print-analytics-clinic-name'),
    printAnalyticsDoctorName: document.getElementById('print-analytics-doctor-name'),
    printAnalyticsOfficeNumber: document.getElementById('print-analytics-office-number'),
    printAnalyticsDateRange: document.getElementById('print-analytics-date-range'),
    printAnalyticsComparativeTableWrapper: document.getElementById('print-analytics-comparative-table-wrapper'),
    printAnalyticsSignDoctorName: document.getElementById('print-analytics-sign-doctor-name'),
    printAnalyticsGenerationDate: document.getElementById('print-analytics-generation-date'),
    analyticsChartsContainer: document.getElementById('analytics-charts-container'),
    chartRevenue: document.getElementById('chart-revenue'),
    chartPaymentMethods: document.getElementById('chart-payment-methods'),
    chartVolume: document.getElementById('chart-volume'),
    chartAltas: document.getElementById('chart-altas'),
    chartTopTreatments: document.getElementById('chart-top-treatments')
};

// Current Calendar View State
let currentCalendarDate = new Date();

// Theme Handling (Modo Oscuro / Claro)
function initTheme() {
    const saved = localStorage.getItem('dental_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved === 'dark' || (!saved && prefersDark);
    
    applyTheme(isDark ? 'dark' : 'light');
    
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
            const next = current === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            localStorage.setItem('dental_theme', next);
        });
    }
}

function applyTheme(theme) {
    const themeBtn = document.getElementById('theme-toggle');
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (themeBtn) {
            themeBtn.innerHTML = '<span class="theme-toggle-icon">☀️</span><span class="theme-toggle-text">Modo Claro</span>';
            themeBtn.setAttribute('title', 'Cambiar a Modo Claro');
        }
    } else {
        document.documentElement.removeAttribute('data-theme');
        if (themeBtn) {
            themeBtn.innerHTML = '<span class="theme-toggle-icon">🌙</span><span class="theme-toggle-text">Modo Oscuro</span>';
            themeBtn.setAttribute('title', 'Cambiar a Modo Oscuro');
        }
    }
    
    updateChartsTheme(theme);
}

function updateChartsTheme(theme) {
    if (typeof Chart !== 'undefined') {
        const textColor = theme === 'dark' ? '#cbd5e1' : '#64748b';
        const gridColor = theme === 'dark' ? '#273142' : '#e2e8f0';
        Chart.defaults.color = textColor;
        Chart.defaults.borderColor = gridColor;
        
        if (typeof chartInstances !== 'undefined' && chartInstances) {
            Object.values(chartInstances).forEach(chart => {
                if (chart && chart.options) {
                    if (chart.options.scales) {
                        Object.values(chart.options.scales).forEach(scale => {
                            if (scale.ticks) scale.ticks.color = textColor;
                            if (scale.grid) scale.grid.color = gridColor;
                        });
                    }
                    if (chart.options.plugins && chart.options.plugins.legend && chart.options.plugins.legend.labels) {
                        chart.options.plugins.legend.labels.color = textColor;
                    }
                    chart.update();
                }
            });
        }
    }
}

// Initialization (Online Multi-User + Cloud Sync)
function init() {
    initTheme();

    if (!appListenersInitialized) {
        setupEventListeners();
        appListenersInitialized = true;
    }

    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    if (DOM.recordDate) DOM.recordDate.value = today;
    if (DOM.shiftDate) DOM.shiftDate.value = today;
    if (DOM.bulkStartDate) DOM.bulkStartDate.value = today;
    if (DOM.bulkEndDate) {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        DOM.bulkEndDate.value = nextWeek.toISOString().split('T')[0];
    }

    // First of month to today for reports
    const firstDay = new Date();
    firstDay.setDate(1);
    if (DOM.filterStartDate) DOM.filterStartDate.value = firstDay.toISOString().split('T')[0];
    if (DOM.filterEndDate) DOM.filterEndDate.value = today;

    if (window.CloudManager) {
        window.CloudManager.init((loadedState, userProfile) => {
            hydrateStateFromCloud(loadedState, userProfile);
        });
    } else {
        loadState();
        populateConfigForm();
        renderRecentRecords();
        initAnalytics();
    }
}

function hydrateStateFromCloud(loadedState, userProfile) {
    editingId = null;
    tempTreatments = [];
    appState = createEmptyAppState();

    if (loadedState && typeof loadedState === 'object') {
        appState.records = Array.isArray(loadedState.records) ? loadedState.records : [];
        appState.shifts = Array.isArray(loadedState.shifts) ? loadedState.shifts : [];
        appState.completedCycles = Array.isArray(loadedState.completedCycles) ? loadedState.completedCycles : [];
        if (loadedState.config && typeof loadedState.config === 'object') {
            appState.config = Object.assign(appState.config, loadedState.config);
        }
    }

    // Asegurar personalización inicial desde el perfil creado por el Administrador
    if (userProfile) {
        if (!appState.config.doctorName && userProfile.full_name) appState.config.doctorName = userProfile.full_name;
        if (!appState.config.doctorTitle && userProfile.title_prefix) appState.config.doctorTitle = userProfile.title_prefix;
        if (!appState.config.clinicName && userProfile.clinic_name) appState.config.clinicName = userProfile.clinic_name;
        if (!appState.config.officeNumber && userProfile.office_number) appState.config.officeNumber = userProfile.office_number;
        if (!appState.config.accentColor && userProfile.accent_color) appState.config.accentColor = userProfile.accent_color;
    }

    if (!Array.isArray(appState.config.treatments) || appState.config.treatments.length === 0) {
        appState.config.treatments = [...DEFAULT_TREATMENTS];
    }

    // Normalize records for mixed payment compatibility
    appState.records.forEach(r => {
        if (r.amountCash === undefined || r.amountCash === null) {
            r.amountCash = (r.paymentMethod === 'Efectivo') ? r.amount : 0;
        }
        if (r.amountDigital === undefined || r.amountDigital === null) {
            r.amountDigital = (r.paymentMethod === 'Yape') ? r.amount : 0;
        }
    });

    if (window.CloudManager) {
        window.CloudManager.applyAccentColor(appState.config.accentColor || '#4F46E5');
        window.CloudManager.applySignatureLabels(appState.config.doctorTitle || 'Doctor');
    }

    // Limpiar vistas previas de sesiones anteriores
    if (DOM.previewContent) DOM.previewContent.classList.add('hidden');
    if (DOM.previewTableContainer) DOM.previewTableContainer.classList.add('hidden');
    if (DOM.previewEmpty) {
        DOM.previewEmpty.classList.remove('hidden');
        DOM.previewEmpty.textContent = 'Selecciona un rango de fechas y presiona "Generar Vista Previa" para ver tu reporte.';
    }
    if (DOM.analyticsChartsContainer) DOM.analyticsChartsContainer.classList.add('hidden');
    if (DOM.tempTreatmentsSection) DOM.tempTreatmentsSection.classList.add('hidden');

    populateConfigForm();
    renderRecentRecords();
    renderShiftsUI();
    renderCalendar();
    initAnalytics();
}

// Local & Cloud Persistence
function saveState() {
    if (window.CloudManager && window.CloudManager.getCurrentUser()) {
        window.CloudManager.saveAppState(appState);
    } else {
        localStorage.setItem('dentalAppState', JSON.stringify(appState));
    }
    syncToDisk();
}

function loadState() {
    let saved = localStorage.getItem('dentalAppState');
    if (!saved) {
        saved = localStorage.getItem('dentalShiftState'); // legacy
    }
    
    if (saved) {
        appState = JSON.parse(saved);
        // Migrations or defaults if empty
        if (!appState.records) appState.records = [];
        if (!appState.config) appState.config = { doctorName:'', clinicName:'', officeNumber:'' };
        if (!appState.config.treatments) {
            appState.config.treatments = [
                "Consulta / Evaluación", "Profilaxis / Limpieza", "Resina (1 cara)", 
                "Resina Compuesta (>1 cara)", "Extracción Simple", "Extracción Compleja / Tercera Molar", 
                "Endodoncia", "Corona / Prótesis Fija", "Prótesis Removible", 
                "Blanqueamiento Dental", "Control de Ortodoncia", 
                "Instalación de Brackets Superiores", "Instalación de Brackets Inferiores", "Otro"
            ];
        } else {
            if (!appState.config.treatments.includes("Instalación de Brackets Superiores")) {
                const otroIndex = appState.config.treatments.indexOf("Otro");
                if (otroIndex !== -1) {
                    appState.config.treatments.splice(otroIndex, 0, "Instalación de Brackets Superiores", "Instalación de Brackets Inferiores");
                } else {
                    appState.config.treatments.push("Instalación de Brackets Superiores", "Instalación de Brackets Inferiores");
                }
                saveState();
            }
        }
        
        if (!appState.shifts) appState.shifts = [];
        if (!appState.completedCycles) appState.completedCycles = [];
        
        // Normalize records for mixed payment compatibility
        appState.records.forEach(r => {
            if (r.amountCash === undefined || r.amountCash === null) {
                r.amountCash = (r.paymentMethod === 'Efectivo') ? r.amount : 0;
            }
            if (r.amountDigital === undefined || r.amountDigital === null) {
                r.amountDigital = (r.paymentMethod === 'Yape') ? r.amount : 0;
            }
        });
        
        renderRecentRecords();
        renderShiftsUI();
        renderCalendar();
    }
}

// Event Listeners
function setupEventListeners() {
    // Tab switching
    if (DOM.tabBtns) {
        DOM.tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const button = e.currentTarget;
                const targetId = button.getAttribute('data-target');
                
                if (!targetId) return;
                
                // Update active button
                DOM.tabBtns.forEach(b => b.classList.remove('active'));
                button.classList.add('active');
                
                // Update active pane
                if (DOM.tabPanes) {
                    DOM.tabPanes.forEach(pane => {
                        pane.classList.add('hidden');
                        pane.classList.remove('active');
                    });
                }
                
                const targetPane = document.getElementById(targetId);
                if (targetPane) {
                    targetPane.classList.remove('hidden');
                    // Trigger reflow for transition
                    void targetPane.offsetWidth;
                    targetPane.classList.add('active');
                }
            });
        });
    }
    
    // Config Form
    if (DOM.configForm) {
        DOM.configForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (DOM.doctorTitle) appState.config.doctorTitle = DOM.doctorTitle.value;
            appState.config.doctorName = DOM.doctorName.value.trim();
            appState.config.clinicName = DOM.clinicName.value.trim();
            appState.config.officeNumber = DOM.officeNumber.value.trim();

            if (window.CloudManager) {
                window.CloudManager.applySignatureLabels(appState.config.doctorTitle);
                window.CloudManager.applyAccentColor(appState.config.accentColor || '#4F46E5');
                const badge = document.getElementById('header-user-badge');
                const u = window.CloudManager.getCurrentUser();
                if (badge && u && appState.config.doctorName) {
                    badge.textContent = `${u.role === 'admin' ? '👑' : '🩺'} ${appState.config.doctorName}`;
                }
            }

            saveState();
            alert('Configuración guardada y sincronizada exitosamente.');
        });
    }

    // Accent Color Swatches
    if (DOM.accentColorPicker) {
        DOM.accentColorPicker.addEventListener('click', (e) => {
            const swatch = e.target.closest('.accent-swatch');
            if (!swatch) return;
            const color = swatch.dataset.color;
            if (!color) return;
            appState.config.accentColor = color;
            if (window.CloudManager) {
                window.CloudManager.applyAccentColor(color);
            }
            saveState();
        });
    }
    
    // Config Treatments Add
    if (DOM.btnAddTreatment) {
        DOM.btnAddTreatment.addEventListener('click', () => {
            const val = DOM.newTreatmentInput.value.trim();
            if (val && !appState.config.treatments.includes(val)) {
                appState.config.treatments.push(val);
                saveState();
                renderConfigTreatments();
                renderTreatmentSelectOptions();
                DOM.newTreatmentInput.value = '';
            } else if (appState.config.treatments.includes(val)) {
                alert('Este tratamiento ya existe en la lista.');
            }
        });
    }

    // Config Treatments Edit & Delete
    DOM.configTreatmentsList.addEventListener('click', (e) => {
        if(e.target.closest('.delete-treatment-btn')) {
            const index = e.target.closest('.delete-treatment-btn').dataset.index;
            const tName = appState.config.treatments[index];
            const inUse = appState.records.some(r => r.treatment === tName);
            
            if (inUse) {
                alert('No se puede eliminar este tratamiento porque ya ha sido registrado en fechas pasadas. Para cambiar el nombre, usa el botón de Editar (✏️).');
                return;
            }
            
            if(confirm('¿Seguro que desea eliminar este tratamiento?')) {
                appState.config.treatments.splice(index, 1);
                saveState();
                renderConfigTreatments();
                renderTreatmentSelectOptions();
            }
        } else if (e.target.closest('.edit-treatment-btn')) {
            const index = e.target.closest('.edit-treatment-btn').dataset.index;
            const oldName = appState.config.treatments[index];
            const newName = prompt('Editar nombre de tratamiento:', oldName);
            
            if (newName !== null && newName.trim() !== '' && newName.trim() !== oldName) {
                const finalName = newName.trim();
                if (appState.config.treatments.includes(finalName)) {
                    alert('Ese nombre ya existe en la lista principal de tratamientos.');
                    return;
                }
                
                appState.config.treatments[index] = finalName;
                
                // Actualizar historial
                appState.records.forEach(r => {
                    if (r.treatment === oldName) {
                        r.treatment = finalName;
                    }
                });
                
                saveState();
                renderConfigTreatments();
                renderTreatmentSelectOptions();
                renderRecentRecords();
                alert('Tratamiento renombrado en todo el historial.');
            }
        }
    });
    
    if (DOM.paymentMethod) {
        DOM.paymentMethod.addEventListener('change', (e) => {
            const isMixed = e.target.value === 'Mixto';
            if (DOM.mixedPaymentSection) {
                if (isMixed) {
                    DOM.mixedPaymentSection.classList.remove('hidden');
                    DOM.amount.setAttribute('readonly', true);
                    DOM.amount.style.background = '#F1F5F9';
                } else {
                    DOM.mixedPaymentSection.classList.add('hidden');
                    if (tempTreatments.length === 0) {
                        DOM.amount.removeAttribute('readonly');
                        DOM.amount.style.background = '#FAFAFA';
                    }
                }
            }
        });
    }

    const syncMixedAmounts = (changedField) => {
        if (DOM.paymentMethod.value === 'Mixto') {
            const total = parseFloat(DOM.amount.value) || 0;
            if (changedField === 'cash') {
                const cash = parseFloat(DOM.amountCash.value) || 0;
                DOM.amountDigital.value = Math.max(0, total - cash).toFixed(2);
            } else if (changedField === 'digital') {
                const digital = parseFloat(DOM.amountDigital.value) || 0;
                DOM.amountCash.value = Math.max(0, total - digital).toFixed(2);
            }
        }
    };

    if (DOM.amountCash) DOM.amountCash.addEventListener('input', () => syncMixedAmounts('cash'));
    if (DOM.amountDigital) DOM.amountDigital.addEventListener('input', () => syncMixedAmounts('digital'));

    DOM.amount.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (val === 0) {
            DOM.paymentMethod.value = 'Ninguno';
        } else if (val > 0 && DOM.paymentMethod.value === 'Ninguno') {
            DOM.paymentMethod.value = 'Efectivo';
        }
    });
    
    // Record Date Change
    if (DOM.recordDate) {
        DOM.recordDate.addEventListener('change', () => {
            renderRecentRecords();
        });
    }

    // Backup & Restore
    if (DOM.btnShareBackup) {
        DOM.btnShareBackup.addEventListener('click', () => {
            if (window.CloudManager) window.CloudManager.shareBackup(appState);
            else exportData();
        });
    }
    if (DOM.btnExportData) DOM.btnExportData.addEventListener('click', exportData);
    if (DOM.btnImportData) DOM.btnImportData.addEventListener('click', () => { if(DOM.importFileInput) DOM.importFileInput.click(); });
    if (DOM.importFileInput) DOM.importFileInput.addEventListener('change', importData);
    
    // Auto-Save listeners
    if (window.showSaveFilePicker) {
        if (DOM.btnSetupAutoSave) DOM.btnSetupAutoSave.addEventListener('click', setupAutoSave);
        if (DOM.btnStopAutoSave) DOM.btnStopAutoSave.addEventListener('click', stopAutoSave);
    } else {
        if (DOM.autoSaveSection) DOM.autoSaveSection.style.display = 'none';
        if (DOM.fsUnsupportedMsg) DOM.fsUnsupportedMsg.style.display = 'block';
    }

    // Altas History
    if (DOM.btnShowAltasHistory) DOM.btnShowAltasHistory.addEventListener('click', renderAltasHistory);
    if (DOM.btnCloseAltasHistory) {
        DOM.btnCloseAltasHistory.addEventListener('click', () => {
            DOM.altasHistorySection.classList.add('hidden');
        });
    }

    // Shift Registration Action
    if (DOM.shiftForm) {
        DOM.shiftForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newShift = {
                id: Date.now().toString(),
                date: DOM.shiftDate.value,
                start: DOM.shiftStart.value,
                end: DOM.shiftEnd.value,
                status: 'activo'
            };
            
            appState.shifts.push(newShift);
            
            // Trigger Cycle Check
            checkCycleCompletion();
            
            saveState();
            renderShiftsUI();
            renderCalendar();
            DOM.shiftForm.reset();
            DOM.shiftDate.value = new Date().toISOString().split('T')[0];
            DOM.shiftStart.value = '08:00';
            DOM.shiftEnd.value = '14:00';
        });
    }

    // Shift Deletion Action
    if (DOM.shiftsActiveTableBody) {
        DOM.shiftsActiveTableBody.addEventListener('click', (e) => {
            if (e.target.closest('.delete-shift-btn')) {
                const id = e.target.closest('.delete-shift-btn').dataset.id;
                if (confirm('¿Seguro que desea eliminar este turno?')) {
                    appState.shifts = appState.shifts.filter(s => s.id !== id);
                    saveState();
                    renderShiftsUI();
                    renderCalendar();
                }
            }
        });
    }

    // Bulk Shift Action
    if (DOM.bulkShiftForm) {
        DOM.bulkShiftForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const start = new Date(DOM.bulkStartDate.value + 'T00:00:00');
            const end = new Date(DOM.bulkEndDate.value + 'T00:00:00');
            const selectedDays = Array.from(DOM.bulkShiftForm.querySelectorAll('input[name="days"]:checked')).map(cb => parseInt(cb.value));
            
            if (start > end) {
                alert('La fecha de inicio no puede ser posterior a la fecha de fin.');
                return;
            }

            let addedCount = 0;
            let current = new Date(start);
            
            while (current <= end) {
                const dayOfWeek = current.getDay();
                if (selectedDays.includes(dayOfWeek)) {
                    const dateStr = current.toISOString().split('T')[0];
                    // Avoid duplicates
                    const exists = appState.shifts.some(s => s.date === dateStr);
                    if (!exists) {
                        appState.shifts.push({
                            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
                            date: dateStr,
                            start: DOM.bulkStart.value,
                            end: DOM.bulkEnd.value,
                            status: 'activo'
                        });
                        addedCount++;
                    }
                }
                current.setDate(current.getDate() + 1);
            }
            
            if (addedCount > 0) {
                checkCycleCompletion();
                saveState();
                renderShiftsUI();
                renderCalendar();
                alert(`Se han programado ${addedCount} turnos exitosamente.`);
            } else {
                alert('No se añadieron turnos. Verifica que el rango y los días seleccionados sean correctos o que los turnos ya existan.');
            }
        });
    }

    // Calendar Navigation
    if (DOM.btnPrevMonth) {
        DOM.btnPrevMonth.addEventListener('click', () => {
            currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
            renderCalendar();
        });
    }
    if (DOM.btnNextMonth) {
        DOM.btnNextMonth.addEventListener('click', () => {
            currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
            renderCalendar();
        });
    }

    // Helper para actualizar el subtotal en tiempo real y sincronizar con la lista temporal
    function updateTreatmentSubtotalHint() {
        const qty = parseInt(DOM.quantity.value) || 1;
        const price = parseFloat(DOM.treatmentAmount.value);
        if (DOM.treatmentSubtotalHint) {
            if (!isNaN(price) && price >= 0 && qty > 1) {
                const subtotal = (qty * price).toFixed(2);
                DOM.treatmentSubtotalHint.textContent = `Subtotal: S/ ${subtotal} (${qty} × S/ ${price.toFixed(2)})`;
            } else {
                DOM.treatmentSubtotalHint.textContent = '';
            }
        }

        // Si estamos editando o hay 1 solo tratamiento temporal con el mismo nombre, sincronizarlo
        if (tempTreatments.length === 1 && !isNaN(price) && price >= 0) {
            if (!tempTreatments[0].treatment || tempTreatments[0].treatment === DOM.treatment.value) {
                const subtotal = parseFloat((qty * price).toFixed(2));
                tempTreatments[0].quantity = qty;
                tempTreatments[0].unitPrice = price;
                tempTreatments[0].amount = subtotal;

                const rowAmountInput = DOM.tempTreatmentsTableBody ? DOM.tempTreatmentsTableBody.querySelector('.temp-amount-edit-input[data-index="0"]') : null;
                if (rowAmountInput && document.activeElement !== rowAmountInput) {
                    rowAmountInput.value = subtotal.toFixed(2);
                }
                const rowQtyInput = DOM.tempTreatmentsTableBody ? DOM.tempTreatmentsTableBody.querySelector('.temp-qty-edit-input[data-index="0"]') : null;
                if (rowQtyInput && document.activeElement !== rowQtyInput) {
                    rowQtyInput.value = qty;
                }
                const hintEl = document.getElementById('temp-unit-hint-0');
                if (hintEl) {
                    if (qty > 1) {
                        hintEl.style.display = 'block';
                        hintEl.textContent = `(S/ ${price.toFixed(2)} c/u)`;
                    } else {
                        hintEl.style.display = 'none';
                    }
                }

                DOM.amount.value = subtotal.toFixed(2);
                if (DOM.paymentMethod.value === 'Mixto') {
                    let cash = parseFloat(DOM.amountCash.value) || 0;
                    if (cash > subtotal) {
                        cash = subtotal;
                        DOM.amountCash.value = cash.toFixed(2);
                    }
                    DOM.amountDigital.value = Math.max(0, subtotal - cash).toFixed(2);
                }
            }
        }
    }

    if (DOM.quantity) {
        DOM.quantity.addEventListener('input', updateTreatmentSubtotalHint);
        DOM.quantity.addEventListener('change', updateTreatmentSubtotalHint);
    }
    if (DOM.treatmentAmount) {
        DOM.treatmentAmount.addEventListener('input', updateTreatmentSubtotalHint);
        DOM.treatmentAmount.addEventListener('change', updateTreatmentSubtotalHint);
    }

    // Agregar tratamiento a la lista temporal
    if (DOM.btnAddTempTreatment) {
        DOM.btnAddTempTreatment.addEventListener('click', () => {
            const treatmentVal = DOM.treatment.value;
            const quantityVal = parseInt(DOM.quantity.value) || 1;
            const amountVal = parseFloat(DOM.treatmentAmount.value);
            
            if (!treatmentVal) {
                alert('Por favor seleccione un tratamiento.');
                return;
            }
            if (isNaN(amountVal) || amountVal < 0) {
                alert('Por favor ingrese un monto válido (mayor o igual a 0).');
                return;
            }
            
            // Subtotal calculado: Cantidad x Precio Unitario
            const calculatedAmount = parseFloat((quantityVal * amountVal).toFixed(2));
            
            // Agregar al arreglo temporal
            tempTreatments.push({
                treatment: treatmentVal,
                quantity: quantityVal,
                unitPrice: amountVal,
                amount: calculatedAmount,
                isDischarge: DOM.isDischarge.checked
            });
            
            renderTempTreatments();
            
            // Limpiar campos de selección del tratamiento para el siguiente
            DOM.treatment.value = '';
            DOM.quantity.value = '1';
            DOM.treatmentAmount.value = '';
            DOM.isDischarge.checked = false;
            if (DOM.treatmentSubtotalHint) DOM.treatmentSubtotalHint.textContent = '';
        });
    }

    // Record Form
    DOM.recordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Auto-agregar si llenaron los campos individuales pero no le dieron clic a Añadir
        if (tempTreatments.length === 0) {
            const treatmentVal = DOM.treatment.value;
            const quantityVal = parseInt(DOM.quantity.value) || 1;
            const amountVal = parseFloat(DOM.treatmentAmount.value);
            
            if (treatmentVal && !isNaN(amountVal) && amountVal >= 0) {
                const calculatedAmount = parseFloat((quantityVal * amountVal).toFixed(2));
                tempTreatments.push({
                    treatment: treatmentVal,
                    quantity: quantityVal,
                    unitPrice: amountVal,
                    amount: calculatedAmount,
                    isDischarge: DOM.isDischarge.checked
                });
            } else {
                alert('Por favor agregue al menos un tratamiento a la lista antes de registrar.');
                return;
            }
        }

        const patientNameVal = DOM.patientName.value.trim();
        const dateVal = DOM.recordDate.value;
        const paymentMethodVal = DOM.paymentMethod.value;
        const totalGeneral = tempTreatments.reduce((sum, item) => sum + item.amount, 0);
        
        let cashVal = 0;
        let digitalVal = 0;
        if (paymentMethodVal === 'Mixto') {
            cashVal = parseFloat(DOM.amountCash.value) || 0;
            digitalVal = parseFloat(DOM.amountDigital.value) || 0;
            if (Math.abs((cashVal + digitalVal) - totalGeneral) > 0.02) {
                alert(`La suma del Monto Efectivo (S/ ${cashVal.toFixed(2)}) y Monto Yape (S/ ${digitalVal.toFixed(2)}) debe ser igual al Monto Total General (S/ ${totalGeneral.toFixed(2)}).`);
                return;
            }
        }
        
        let remainingCash = paymentMethodVal === 'Mixto' ? cashVal : (paymentMethodVal === 'Efectivo' ? totalGeneral : 0);
        let remainingDigital = paymentMethodVal === 'Mixto' ? digitalVal : (paymentMethodVal === 'Yape' ? totalGeneral : 0);

        if (editingId) {
            const index = appState.records.findIndex(r => r.id === editingId);
            if (index !== -1) {
                // Eliminar original e insertar nuevos
                appState.records.splice(index, 1);
                
                tempTreatments.forEach((item, idx) => {
                    let itemCash = 0;
                    let itemDigital = 0;
                    
                    if (idx === tempTreatments.length - 1) {
                        itemCash = remainingCash;
                        itemDigital = remainingDigital;
                    } else {
                        const ratio = totalGeneral > 0 ? (item.amount / totalGeneral) : 0;
                        itemCash = parseFloat((cashVal * ratio).toFixed(2));
                        itemDigital = parseFloat((digitalVal * ratio).toFixed(2));
                        remainingCash -= itemCash;
                        remainingDigital -= itemDigital;
                    }
                    
                    const recordObj = {
                        id: idx === 0 ? editingId : (Date.now() + idx).toString(),
                        date: dateVal,
                        patientName: patientNameVal,
                        treatment: item.treatment,
                        isDischarge: item.isDischarge,
                        quantity: item.quantity,
                        amount: item.amount,
                        paymentMethod: paymentMethodVal,
                        amountCash: itemCash,
                        amountDigital: itemDigital
                    };
                    
                    appState.records.splice(index + idx, 0, recordObj);
                });
                editingId = null;
                document.querySelector('#record-form button[type="submit"]').textContent = 'Registrar Tratamiento';
                alert('Tratamiento actualizado exitosamente.');
            }
        } else {
            tempTreatments.forEach((item, idx) => {
                let itemCash = 0;
                let itemDigital = 0;
                
                if (idx === tempTreatments.length - 1) {
                    itemCash = remainingCash;
                    itemDigital = remainingDigital;
                } else {
                    const ratio = totalGeneral > 0 ? (item.amount / totalGeneral) : 0;
                    itemCash = parseFloat((cashVal * ratio).toFixed(2));
                    itemDigital = parseFloat((digitalVal * ratio).toFixed(2));
                    remainingCash -= itemCash;
                    remainingDigital -= itemDigital;
                }
                
                const recordObj = {
                    id: (Date.now() + idx).toString(),
                    date: dateVal,
                    patientName: patientNameVal,
                    treatment: item.treatment,
                    isDischarge: item.isDischarge,
                    quantity: item.quantity,
                    amount: item.amount,
                    paymentMethod: paymentMethodVal,
                    amountCash: itemCash,
                    amountDigital: itemDigital
                };
                
                appState.records.push(recordObj);
            });
            alert('Tratamiento(s) registrado(s) exitosamente.');
        }
        
        saveState();
        
        // Limpiar formulario y temporales
        tempTreatments = [];
        renderTempTreatments();
        
        DOM.patientName.value = '';
        DOM.treatment.value = '';
        DOM.quantity.value = '1';
        DOM.treatmentAmount.value = '';
        DOM.isDischarge.checked = false;
        DOM.amount.value = '';
        DOM.amountCash.value = '';
        DOM.amountDigital.value = '';
        DOM.paymentMethod.value = 'Efectivo';
        
        DOM.mixedPaymentSection.classList.add('hidden');
        DOM.amount.removeAttribute('readonly');
        DOM.amount.style.background = '#FAFAFA';
        
        renderRecentRecords();
    });
    
    // Record Deletion/Edition/Quick-Alta (Event Delegation)
    DOM.recentTableBody.addEventListener('click', (e) => {
        if(e.target.closest('.btn-quick-alta')) {
            const id = e.target.closest('.btn-quick-alta').dataset.id;
            const record = appState.records.find(r => r.id === id);
            if(record) {
                record.isDischarge = !record.isDischarge;
                saveState();
                renderRecentRecords();
            }
        } else if(e.target.closest('.delete-btn')) {
            const id = e.target.closest('.delete-btn').dataset.id;
            if(confirm('¿Seguro que desea eliminar este registro?')) {
                appState.records = appState.records.filter(r => r.id !== id);
                saveState();
                renderRecentRecords();
            }
        } else if(e.target.closest('.edit-btn')) {
            const id = e.target.closest('.edit-btn').dataset.id;
            const record = appState.records.find(r => r.id === id);
            if(record) {
                editingId = id;
                DOM.recordDate.value = record.date;
                DOM.patientName.value = record.patientName;
                
                // Cargar el tratamiento único que se va a editar
                const recQty = record.quantity || 1;
                const recAmount = record.amount;
                const recUnitPrice = recQty > 0 ? (recAmount / recQty) : recAmount;
                tempTreatments = [{
                    treatment: record.treatment,
                    quantity: recQty,
                    unitPrice: recUnitPrice,
                    amount: recAmount,
                    isDischarge: record.isDischarge || false
                }];
                renderTempTreatments();
                
                // Cargar también en los campos superiores por conveniencia
                DOM.treatment.value = record.treatment || '';
                DOM.quantity.value = recQty;
                DOM.treatmentAmount.value = recUnitPrice.toFixed(2);
                DOM.isDischarge.checked = record.isDischarge || false;
                if (DOM.treatmentSubtotalHint) {
                    DOM.treatmentSubtotalHint.textContent = recQty > 1 
                        ? `Subtotal: S/ ${recAmount.toFixed(2)} (${recQty} × S/ ${recUnitPrice.toFixed(2)})`
                        : '';
                }

                DOM.paymentMethod.value = record.paymentMethod;
                
                // Mostrar campos de pago mixto si es aplicable
                if (record.paymentMethod === 'Mixto') {
                    DOM.mixedPaymentSection.classList.remove('hidden');
                    DOM.amountCash.value = record.amountCash || '';
                    DOM.amountDigital.value = record.amountDigital || '';
                    DOM.amount.setAttribute('readonly', true);
                    DOM.amount.style.background = '#F1F5F9';
                } else {
                    DOM.mixedPaymentSection.classList.add('hidden');
                    DOM.amountCash.value = '';
                    DOM.amountDigital.value = '';
                    DOM.amount.setAttribute('readonly', true);
                    DOM.amount.style.background = '#F1F5F9';
                }
                
                document.querySelector('#record-form button[type="submit"]').textContent = 'Actualizar Tratamiento';
                window.scrollTo({ top: 0, behavior: 'smooth' });
                
                // Auto-enfocar el precio en la tabla para editarlo de inmediato sin demora
                setTimeout(() => {
                    const firstAmountInput = DOM.tempTreatmentsTableBody.querySelector('.temp-amount-edit-input');
                    if (firstAmountInput) {
                        firstAmountInput.focus();
                        firstAmountInput.select();
                    }
                }, 150);
            }
        }
    });

    // Renderizar lista temporal de tratamientos del formulario
    function renderTempTreatments() {
        if (!DOM.tempTreatmentsTableBody) return;
        
        DOM.tempTreatmentsTableBody.innerHTML = '';
        
        if (tempTreatments.length === 0) {
            DOM.tempTreatmentsSection.classList.add('hidden');
            DOM.amount.value = '0.00';
            
            if (DOM.paymentMethod.value !== 'Mixto') {
                DOM.amount.removeAttribute('readonly');
                DOM.amount.style.background = '#FAFAFA';
            }
            return;
        }
        
        DOM.tempTreatmentsSection.classList.remove('hidden');
        
        tempTreatments.forEach((item, index) => {
            const subtotal = item.amount || 0;
            const tr = document.createElement('tr');
            tr.className = 'fade-in';
            
            const unitPriceDetail = (item.quantity > 1 && item.unitPrice)
                ? `<div class="temp-unit-hint" id="temp-unit-hint-${index}" style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal; margin-top: 2px;">(S/ ${item.unitPrice.toFixed(2)} c/u)</div>`
                : `<div class="temp-unit-hint" id="temp-unit-hint-${index}" style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal; margin-top: 2px; display: none;"></div>`;

            tr.innerHTML = `
                <td style="vertical-align: middle;"><strong>${item.treatment}</strong></td>
                <td class="text-center" style="vertical-align: middle;">
                    <input type="number" 
                           min="1" 
                           max="99" 
                           class="temp-qty-edit-input" 
                           data-index="${index}" 
                           value="${item.quantity || 1}" 
                           title="Editar cantidad">
                </td>
                <td class="text-right" style="vertical-align: middle;">
                    <div class="temp-amount-wrapper">
                        <span style="font-weight: 700; color: var(--text-muted); font-size: 0.85rem;">S/</span>
                        <input type="number" 
                               step="0.50" 
                               min="0" 
                               class="temp-amount-edit-input" 
                               data-index="${index}" 
                               value="${subtotal.toFixed(2)}" 
                               title="Editar precio directamente sin borrar">
                    </div>
                    ${unitPriceDetail}
                </td>
                <td class="text-center" style="vertical-align: middle;">
                    <button type="button" class="btn-toggle-alta-temp ${item.isDischarge ? 'active' : ''}" data-index="${index}" title="Clic para marcar o desmarcar Alta en Curaciones">
                        ${item.isDischarge ? '🎓 Alta ✔️' : '⚪ Sin Alta'}
                    </button>
                </td>
                <td class="text-right" style="vertical-align: middle; white-space: nowrap;">
                    <button type="button" class="btn-load-temp-btn" data-index="${index}" style="padding: 0.2rem 0.35rem; font-size: 0.85rem; cursor: pointer; border: none; background: transparent; margin-right: 2px;" title="Cargar en el formulario superior para modificar detalles">
                        ✏️
                    </button>
                    <button type="button" class="btn btn-danger btn-sm delete-temp-btn" data-index="${index}" style="padding: 0.2rem 0.35rem; font-size: 0.85rem; cursor: pointer; color: var(--red); border: none; background: transparent;" title="Quitar tratamiento">
                        ❌
                    </button>
                </td>
            `;
            DOM.tempTreatmentsTableBody.appendChild(tr);
        });
        
        // Función auxiliar para actualizar el monto general
        function updateSummaryAmounts() {
            const currentTotal = tempTreatments.reduce((sum, it) => sum + (parseFloat(it.amount) || 0), 0);
            DOM.amount.value = currentTotal.toFixed(2);
            
            if (DOM.paymentMethod.value === 'Mixto') {
                let cash = parseFloat(DOM.amountCash.value) || 0;
                if (cash > currentTotal) {
                    cash = currentTotal;
                    DOM.amountCash.value = cash.toFixed(2);
                }
                DOM.amountDigital.value = Math.max(0, currentTotal - cash).toFixed(2);
            }
            
            if (currentTotal === 0) {
                DOM.paymentMethod.value = 'Ninguno';
            } else if (currentTotal > 0 && DOM.paymentMethod.value === 'Ninguno') {
                DOM.paymentMethod.value = 'Efectivo';
            }
        }

        updateSummaryAmounts();
        DOM.amount.setAttribute('readonly', true);
        DOM.amount.style.background = '#F1F5F9';

        // Manejar edición directa del precio en cada fila
        const amountInputs = DOM.tempTreatmentsTableBody.querySelectorAll('.temp-amount-edit-input');
        amountInputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.select();
            });

            input.addEventListener('input', function() {
                const idx = parseInt(this.dataset.index);
                if (tempTreatments[idx]) {
                    const val = parseFloat(this.value);
                    const newAmount = isNaN(val) ? 0 : Math.max(0, val);
                    tempTreatments[idx].amount = newAmount;
                    const qty = tempTreatments[idx].quantity || 1;
                    tempTreatments[idx].unitPrice = qty > 0 ? (newAmount / qty) : newAmount;
                    
                    // Actualizar pista de precio unitario si hay cantidad > 1
                    const hintEl = document.getElementById(`temp-unit-hint-${idx}`);
                    if (hintEl) {
                        if (qty > 1) {
                            hintEl.style.display = 'block';
                            hintEl.textContent = `(S/ ${tempTreatments[idx].unitPrice.toFixed(2)} c/u)`;
                        } else {
                            hintEl.style.display = 'none';
                        }
                    }

                    // Sincronizar campo superior si es el mismo tratamiento
                    if (DOM.treatment.value === tempTreatments[idx].treatment) {
                        DOM.treatmentAmount.value = tempTreatments[idx].unitPrice.toFixed(2);
                        if (DOM.treatmentSubtotalHint) {
                            DOM.treatmentSubtotalHint.textContent = qty > 1
                                ? `Subtotal: S/ ${newAmount.toFixed(2)} (${qty} × S/ ${tempTreatments[idx].unitPrice.toFixed(2)})`
                                : '';
                        }
                    }

                    updateSummaryAmounts();
                }
            });

            input.addEventListener('change', function() {
                const idx = parseInt(this.dataset.index);
                if (tempTreatments[idx]) {
                    const val = parseFloat(this.value);
                    const formatted = isNaN(val) ? 0 : Math.max(0, val);
                    this.value = formatted.toFixed(2);
                    tempTreatments[idx].amount = formatted;
                    const qty = tempTreatments[idx].quantity || 1;
                    tempTreatments[idx].unitPrice = qty > 0 ? (formatted / qty) : formatted;
                    updateSummaryAmounts();
                }
            });

            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.blur();
                }
            });
        });

        // Manejar edición directa de la cantidad en cada fila
        const qtyInputs = DOM.tempTreatmentsTableBody.querySelectorAll('.temp-qty-edit-input');
        qtyInputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.select();
            });

            input.addEventListener('input', function() {
                const idx = parseInt(this.dataset.index);
                if (tempTreatments[idx]) {
                    const newQty = parseInt(this.value) || 1;
                    tempTreatments[idx].quantity = newQty;
                    const unitP = tempTreatments[idx].unitPrice || (tempTreatments[idx].amount / (newQty || 1)) || 0;
                    tempTreatments[idx].amount = parseFloat((newQty * unitP).toFixed(2));
                    
                    // Actualizar input de monto en la misma fila
                    const rowAmountInput = DOM.tempTreatmentsTableBody.querySelector(`.temp-amount-edit-input[data-index="${idx}"]`);
                    if (rowAmountInput) {
                        rowAmountInput.value = tempTreatments[idx].amount.toFixed(2);
                    }

                    const hintEl = document.getElementById(`temp-unit-hint-${idx}`);
                    if (hintEl) {
                        if (newQty > 1) {
                            hintEl.style.display = 'block';
                            hintEl.textContent = `(S/ ${unitP.toFixed(2)} c/u)`;
                        } else {
                            hintEl.style.display = 'none';
                        }
                    }

                    if (DOM.treatment.value === tempTreatments[idx].treatment) {
                        DOM.quantity.value = newQty;
                        if (DOM.treatmentSubtotalHint) {
                            DOM.treatmentSubtotalHint.textContent = newQty > 1
                                ? `Subtotal: S/ ${tempTreatments[idx].amount.toFixed(2)} (${newQty} × S/ ${unitP.toFixed(2)})`
                                : '';
                        }
                    }

                    updateSummaryAmounts();
                }
            });

            input.addEventListener('change', function() {
                const idx = parseInt(this.dataset.index);
                if (tempTreatments[idx]) {
                    const newQty = Math.max(1, parseInt(this.value) || 1);
                    this.value = newQty;
                    tempTreatments[idx].quantity = newQty;
                }
            });

            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.blur();
                }
            });
        });

        // Adjuntar eventos del botón ✏️ para recargar datos en el formulario superior
        const loadBtns = DOM.tempTreatmentsTableBody.querySelectorAll('.btn-load-temp-btn');
        loadBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.dataset.index);
                const item = tempTreatments[idx];
                if (item) {
                    DOM.treatment.value = item.treatment || '';
                    DOM.quantity.value = item.quantity || 1;
                    DOM.treatmentAmount.value = (item.unitPrice || item.amount).toFixed(2);
                    DOM.isDischarge.checked = item.isDischarge || false;
                    if (DOM.treatmentSubtotalHint) {
                        DOM.treatmentSubtotalHint.textContent = item.quantity > 1
                            ? `Subtotal: S/ ${item.amount.toFixed(2)} (${item.quantity} × S/ ${(item.unitPrice || item.amount).toFixed(2)})`
                            : '';
                    }
                    DOM.treatmentAmount.focus();
                    DOM.treatmentAmount.select();
                }
            });
        });

        // Adjuntar eventos de toggle de alta en lista temporal
        const toggleAltaBtns = DOM.tempTreatmentsTableBody.querySelectorAll('.btn-toggle-alta-temp');
        toggleAltaBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                if (tempTreatments[index]) {
                    tempTreatments[index].isDischarge = !tempTreatments[index].isDischarge;
                    renderTempTreatments();
                }
            });
        });

        // Adjuntar eventos de eliminación
        const deleteBtns = DOM.tempTreatmentsTableBody.querySelectorAll('.delete-temp-btn');
        deleteBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                tempTreatments.splice(index, 1);
                renderTempTreatments();
            });
        });
    }

    // Report Generation
    if (DOM.btnGenerateReport) DOM.btnGenerateReport.addEventListener('click', generateReport);
    
    // Print Handlers
    if (DOM.btnPrint) DOM.btnPrint.addEventListener('click', printStandardReport);
    if (DOM.btnPrintSummary) DOM.btnPrintSummary.addEventListener('click', printSummaryReport);
    
    // Analytics Listeners
    if (DOM.btnAddPeriod) {
        DOM.btnAddPeriod.addEventListener('click', addAnalyticsPeriod);
    }
    if (DOM.btnGenerateAnalytics) {
        DOM.btnGenerateAnalytics.addEventListener('click', generateAnalytics);
    }
    if (DOM.btnPrintAnalyticsSummary) {
        DOM.btnPrintAnalyticsSummary.addEventListener('click', printAnalyticsSummaryReport);
    }
    if (DOM.btnPrintAnalyticsSummaryTop) {
        DOM.btnPrintAnalyticsSummaryTop.addEventListener('click', printAnalyticsSummaryReport);
    }
    if (DOM.analyticsPeriodsContainer) {
        DOM.analyticsPeriodsContainer.addEventListener('click', (e) => {
            if (e.target.closest('.btn-remove-period')) {
                const card = e.target.closest('.period-card');
                if (card) {
                    card.remove();
                }
            }
        });
    }
}

// UI Updaters
function populateConfigForm() {
    if (DOM.doctorTitle) DOM.doctorTitle.value = appState.config.doctorTitle || 'Doctor';
    if (DOM.doctorName) DOM.doctorName.value = appState.config.doctorName || '';
    if (DOM.clinicName) DOM.clinicName.value = appState.config.clinicName || '';
    if (DOM.officeNumber) DOM.officeNumber.value = appState.config.officeNumber || '';

    if (window.CloudManager) {
        window.CloudManager.applyAccentColor(appState.config.accentColor || '#4F46E5');
        window.CloudManager.applySignatureLabels(appState.config.doctorTitle || 'Doctor');
    }
    
    renderConfigTreatments();
    renderTreatmentSelectOptions();
}

function renderConfigTreatments() {
    DOM.configTreatmentsList.innerHTML = '';
    appState.config.treatments.forEach((t, index) => {
        const li = document.createElement('li');
        li.className = 'treatment-item fade-in';
        
        const inUse = appState.records.some(r => r.treatment === t);
        const delStyle = inUse ? 'opacity: 0.5; cursor: not-allowed;' : '';
        const titleStr = inUse ? 'No se puede eliminar (en uso)' : 'Eliminar';
        
        li.innerHTML = `
            <span>${t}</span>
            <div style="display:flex; gap:0.5rem; white-space:nowrap;">
                <button type="button" class="btn btn-secondary btn-sm edit-treatment-btn" data-index="${index}" title="Editar" style="padding: 0.25rem 0.5rem; display:flex; align-items:center; justify-content:center;">✏️</button>
                <button type="button" class="btn btn-danger btn-sm delete-treatment-btn" data-index="${index}" title="${titleStr}" style="padding: 0.25rem 0.5rem; display:flex; align-items:center; justify-content:center; ${delStyle}">🗑️</button>
            </div>
        `;
        DOM.configTreatmentsList.appendChild(li);
    });
}

function renderTreatmentSelectOptions() {
    DOM.treatment.innerHTML = '<option value="" disabled selected>Seleccione...</option>';
    appState.config.treatments.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        DOM.treatment.appendChild(opt);
    });
}

function renderRecentRecords() {
    const selectedDate = DOM.recordDate.value || new Date().toISOString().split('T')[0];
    const todayRecords = appState.records.filter(r => r.date === selectedDate);
    
    // Live Totals for selected date
    let liveCash = 0;
    let liveYape = 0;
    todayRecords.forEach(r => {
        if (r.paymentMethod === 'Mixto') {
            liveCash += (r.amountCash || 0);
            liveYape += (r.amountDigital || 0);
        } else {
            if (r.paymentMethod === 'Efectivo') liveCash += r.amount;
            if (r.paymentMethod === 'Yape') liveYape += r.amount;
        }
    });
    const liveTotal = liveCash + liveYape;

    if (DOM.recentLiveCash) DOM.recentLiveCash.textContent = `S/ ${liveCash.toFixed(2)}`;
    if (DOM.recentLiveYape) DOM.recentLiveYape.textContent = `S/ ${liveYape.toFixed(2)}`;
    if (DOM.recentLiveTotal) DOM.recentLiveTotal.textContent = `S/ ${liveTotal.toFixed(2)}`;
    
    if (DOM.recentTableTitle) {
        const [y, m, d] = selectedDate.split('-');
        const todayStr = new Date().toISOString().split('T')[0];
        DOM.recentTableTitle.textContent = (selectedDate === todayStr) 
            ? 'Registros Recientes (Hoy)' 
            : `Registros del ${d}/${m}/${y}`;
    }
    
    DOM.recentTableBody.innerHTML = '';
    
    if (todayRecords.length === 0) {
        DOM.recentTableBody.innerHTML = '<tr class="empty-row"><td colspan="6">No hay registros en esta fecha.</td></tr>';
        return;
    }
    
    // Sort descending by id (timestamp essentially)
    todayRecords.sort((a,b) => b.id.localeCompare(a.id));
    
    todayRecords.forEach(record => {
        const tr = document.createElement('tr');
        
        let paymentBadge = '';
        if (record.paymentMethod === 'Efectivo') paymentBadge = '<span class="text-green fw-bold">Efectivo</span>';
        else if (record.paymentMethod === 'Yape') paymentBadge = '<span class="text-purple fw-bold">Yape</span>';
        else if (record.paymentMethod === 'Mixto') {
            paymentBadge = `<div style="line-height: 1.1;"><span class="text-blue fw-bold">Mixto</span><br><small style="font-size:0.7rem; color:var(--text-muted); white-space: nowrap;">E: ${record.amountCash.toFixed(1)} / Y: ${record.amountDigital.toFixed(1)}</small></div>`;
        }
        else paymentBadge = '<span style="color:var(--text-muted); font-weight:bold;">Ninguno</span>';
            
        const isAlta = record.isDischarge || record.treatment.toLowerCase().includes('alta en curaciones');
        
        tr.innerHTML = `
            <td>
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                    <span class="fw-bold">${record.patientName}</span>
                    <button type="button" class="btn-quick-alta ${isAlta ? 'is-alta' : 'no-alta'}" data-id="${record.id}" title="${isAlta ? 'Alta en curaciones activa (Clic para quitar)' : 'Clic para dar Alta rápida en curaciones'}">
                        ${isAlta ? '🎓 Alta ✔️' : '+ Alta'}
                    </button>
                </div>
            </td>
            <td>${record.treatment}</td>
            <td class="text-center">${record.quantity || 1}</td>
            <td class="fw-bold">S/ ${record.amount.toFixed(2)}</td>
            <td>${paymentBadge}</td>
            <td class="text-right" style="white-space: nowrap;">
                <button class="btn btn-secondary edit-btn" data-id="${record.id}" title="Editar" style="padding: 0.5rem; display: inline-block; margin-right: 0.25rem;">
                    ✏️
                </button>
                <button class="btn btn-danger delete-btn" data-id="${record.id}" title="Eliminar" style="display: inline-block;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            </td>
        `;
        DOM.recentTableBody.appendChild(tr);
    });
}

// Report Logic
function generateReport() {
    const start = DOM.filterStartDate.value;
    const end = DOM.filterEndDate.value;
    
    if (!start || !end) {
        alert('Por favor seleccione una fecha de inicio y fin.');
        return false;
    }
    
    // Filter records
    const filteredRecords = appState.records.filter(r => {
        return r.date >= start && r.date <= end;
    });
    
    if (filteredRecords.length === 0) {
        DOM.previewContent.classList.add('hidden');
        DOM.previewTableContainer.classList.add('hidden');
        DOM.previewEmpty.classList.remove('hidden');
        DOM.previewEmpty.textContent = 'No hay registros en el rango de fechas seleccionado.';
        return false;
    }
    
    // Calculations
    let totalCash = 0;
    let totalYape = 0;
    let totalAltas = 0;
    let treatmentCounts = {}; // { 'Resina': { count: 2, total: 100 } }
    let altasNames = []; 
    
    filteredRecords.forEach(r => {
        const qty = r.quantity || 1;
        
        if (r.paymentMethod === 'Mixto') {
            totalCash += (r.amountCash || 0);
            totalYape += (r.amountDigital || 0);
        } else {
            if (r.paymentMethod === 'Efectivo') totalCash += r.amount;
            if (r.paymentMethod === 'Yape') totalYape += r.amount;
        }
        
        if (r.isDischarge || r.treatment.toLowerCase().includes('alta en curaciones')) {
            totalAltas += 1; // Un alta por registro marcado
            if (!altasNames.includes(r.patientName)) {
                altasNames.push(r.patientName);
            }
        }
        
        if (!treatmentCounts[r.treatment]) {
            treatmentCounts[r.treatment] = { count: 0, total: 0 };
        }
        treatmentCounts[r.treatment].count += qty;
        treatmentCounts[r.treatment].total += r.amount;
    });
    
    // Calculate unique days with patient records (Shifts)
    const uniqueDays = new Set(filteredRecords.map(r => r.date)).size;
    
    const grandTotal = totalCash + totalYape;
    const totalTreatments = filteredRecords.length;
    
    // Update Preview UI
    if (DOM.previewEmpty) DOM.previewEmpty.classList.add('hidden');
    if (DOM.previewContent) DOM.previewContent.classList.remove('hidden');
    if (DOM.previewTableContainer) DOM.previewTableContainer.classList.remove('hidden');
    
    if (DOM.previewTotalTreatments) DOM.previewTotalTreatments.textContent = totalTreatments;
    if (DOM.previewTotalCash) DOM.previewTotalCash.textContent = `S/ ${totalCash.toFixed(2)}`;
    if (DOM.previewTotalYape) DOM.previewTotalYape.textContent = `S/ ${totalYape.toFixed(2)}`;
    if (DOM.previewTotalAll) DOM.previewTotalAll.textContent = `S/ ${grandTotal.toFixed(2)}`;
    if (DOM.previewTotalAltas) DOM.previewTotalAltas.textContent = totalAltas;
    
    // Build tables
    if (DOM.previewTreatmentsTableBody) DOM.previewTreatmentsTableBody.innerHTML = '';
    if (DOM.printTreatmentsTableBody) DOM.printTreatmentsTableBody.innerHTML = '';
    
    // Sort treatments alphabetically
    const sortedTreatments = Object.keys(treatmentCounts).sort();
    
    sortedTreatments.forEach(tName => {
        const stats = treatmentCounts[tName];
        
        // Preview Table
        if (DOM.previewTreatmentsTableBody) {
            const previewRow = document.createElement('tr');
            previewRow.innerHTML = `
                <td>${tName}</td>
                <td class="text-center fw-bold">${stats.count}</td>
                <td class="text-right">S/ ${stats.total.toFixed(2)}</td>
            `;
            DOM.previewTreatmentsTableBody.appendChild(previewRow);
        }
        
        // Print Table
        if (DOM.printTreatmentsTableBody) {
            const printRow = document.createElement('tr');
            printRow.innerHTML = `
                <td>${tName}</td>
                <td class="text-center fw-bold">${stats.count}</td>
                <td class="text-right">S/ ${stats.total.toFixed(2)}</td>
            `;
            DOM.printTreatmentsTableBody.appendChild(printRow);
        }
    });
    
    // Format dates for print
    const formatDate = (dateStr) => {
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
    };
    
    // Update Print DOM
    if (DOM.printDateRange) {
        DOM.printDateRange.textContent = `REPORTE POR ${uniqueDays} ${uniqueDays === 1 ? 'TURNO' : 'TURNOS'}`;
        // Prepend a smaller hint for the date range context
        const dateHint = document.createElement('div');
        dateHint.style.fontSize = '9pt';
        dateHint.style.marginTop = '2px';
        dateHint.textContent = `Periodo: ${formatDate(start)} al ${formatDate(end)}`;
        DOM.printDateRange.appendChild(dateHint);
    }
    if (DOM.printCashTotal) DOM.printCashTotal.textContent = `S/ ${totalCash.toFixed(2)}`;
    if (DOM.printYapeTotal) DOM.printYapeTotal.textContent = `S/ ${totalYape.toFixed(2)}`;
    if (DOM.printGrandTotal) DOM.printGrandTotal.textContent = `S/ ${grandTotal.toFixed(2)}`;
    if (DOM.printAltasTitle) DOM.printAltasTitle.textContent = `Pacientes con Alta en Curaciones: ${totalAltas}`;
    if (DOM.previewTotalAltas) DOM.previewTotalAltas.textContent = totalAltas;
    
    // Render Altas List Preview
    if (DOM.reportAltasList) {
        DOM.reportAltasList.innerHTML = '';
        if (altasNames.length > 0) {
            if (DOM.reportAltasSection) DOM.reportAltasSection.style.display = 'block';
            altasNames.forEach(name => {
                const li = document.createElement('li');
                li.textContent = name;
                DOM.reportAltasList.appendChild(li);
            });
        } else {
            if (DOM.reportAltasSection) DOM.reportAltasSection.style.display = 'none';
        }
    }

    // Render Altas List Print
    if (DOM.printAltasListContainer) {
        DOM.printAltasListContainer.innerHTML = '';
        if (altasNames.length > 0) {
            if (DOM.printAltasSection) DOM.printAltasSection.style.display = 'block';
            altasNames.forEach(name => {
                const nameEl = document.createElement('div');
                nameEl.textContent = `• ${name}`;
                DOM.printAltasListContainer.appendChild(nameEl);
            });
        } else {
            if (DOM.printAltasSection) DOM.printAltasSection.style.display = 'none';
        }
    }

    return true;
}

function printStandardReport() {
    try {
        const success = generateReport();
        if (!success) return;
        
        if (DOM.printStandardReport) DOM.printStandardReport.classList.remove('hidden');
        if (DOM.printSummaryReport) DOM.printSummaryReport.classList.add('hidden');
        if (DOM.printAnalyticsSummaryReport) DOM.printAnalyticsSummaryReport.classList.add('hidden');
        
        if (window.CloudManager) window.CloudManager.applySignatureLabels(appState.config.doctorTitle || 'Doctor');
        if (DOM.printClinicName) DOM.printClinicName.textContent = appState.config.clinicName || 'REPORTE DENTAL';
        if (DOM.printDoctorName) DOM.printDoctorName.textContent = appState.config.doctorName || '-';
        if (DOM.printSignDoctorName) DOM.printSignDoctorName.textContent = appState.config.doctorName || '';
        if (DOM.printOfficeNumber) DOM.printOfficeNumber.textContent = appState.config.officeNumber || '';
        
        const options = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
        if (DOM.printGenerationDate) DOM.printGenerationDate.textContent = new Date().toLocaleDateString('es-PE', options);
        
        window.print();
    } catch (err) {
        console.error('Error al imprimir:', err);
        alert('Hubo un error al preparar la impresión: ' + err.message);
    }
}

function generateSummaryData() {
    const start = DOM.filterStartDate.value;
    const end = DOM.filterEndDate.value;
    
    if (!start || !end) {
        alert('Por favor seleccione una fecha de inicio y fin.');
        return null;
    }
    
    const filteredRecords = appState.records.filter(r => r.date >= start && r.date <= end);
    
    if (filteredRecords.length === 0) {
        alert('No hay registros en el rango de fechas seleccionado.');
        return null;
    }
    
    let totalCash = 0;
    let totalYape = 0;
    let totalDientesCurados = 0;
    let totalAltas = 0;
    let totalControlesOrto = 0;
    let totalCirugias = 0;
    let totalNuevosOrto = 0;
    let totalNuevosOrtoCostoCero = 0;
    
    filteredRecords.forEach(r => {
        const qty = parseInt(r.quantity) || 1;
        const tLower = (r.treatment || '').toLowerCase().trim();
        const rAmount = parseFloat(r.amount) || 0;
        
        // Pagos
        if (r.paymentMethod === 'Mixto') {
            totalCash += (r.amountCash || 0);
            totalYape += (r.amountDigital || 0);
        } else {
            if (r.paymentMethod === 'Efectivo') totalCash += rAmount;
            if (r.paymentMethod === 'Yape') totalYape += rAmount;
        }
        
        // 1. RESTAURACIONES POR DIENTES: (SOLO SALGA LA CANTIDAD TOTAL DE DIENTES CURADOS)
        const isRestauracion = /resina|restaura|curaci|obturaci|ionomero|ionómero|amalgama|incrusta/i.test(tLower) 
                            && !/alta en curaciones/i.test(tLower)
                            && !/alta médica/i.test(tLower)
                            && !/alta medica/i.test(tLower);
        if (isRestauracion) {
            totalDientesCurados += qty;
        }
        
        // 2. ALTA EN CURACIONES:
        if (r.isDischarge === true || /alta\s*(en\s*curaciones)?/i.test(tLower)) {
            totalAltas += 1;
        }
        
        // 3. CONTROLES DE ORTODONCIA:
        const isControlOrto = /ortodoncia/i.test(tLower) && /control/i.test(tLower);
        if (isControlOrto) {
            totalControlesOrto += qty;
        }
        
        // 4. CIRUGIAS:
        const isCirugia = /cirug|extracc|exodoncia|molar|frenectom|gingivectom|apicectom|implante/i.test(tLower);
        if (isCirugia) {
            totalCirugias += qty;
        }
        
        // 5. PACIENTES NUEVOS DE ORTODONCIA: (AQUI DEBEN CONSIDERARSE SOLO LAS INSTALACIONES DE BRACKETS SUPERIORES)
        const isNuevoOrto = (/bracket/i.test(tLower) && (/sup/i.test(tLower) || /instalac/i.test(tLower) || /colocac/i.test(tLower) || /nuevo/i.test(tLower)) && !/inferior/i.test(tLower)) 
                         || /instalaci[oó]n.*bracket.*sup/i.test(tLower)
                         || /instalaci[oó]n.*bracket/i.test(tLower)
                         || /brackets?\s+superiores?/i.test(tLower)
                         || /bracket\s+sup/i.test(tLower)
                         || /paciente.*nuevo.*ortodoncia/i.test(tLower);
        if (isNuevoOrto) {
            totalNuevosOrto += qty;
            if (rAmount === 0) {
                totalNuevosOrtoCostoCero += qty;
            }
        }
    });
    
    const totalNuevosOrtoProyeccion = totalNuevosOrtoCostoCero * 300;
    const grandTotal = totalCash + totalYape;
    const uniqueDays = new Set(filteredRecords.map(r => r.date)).size;
    
    return {
        start,
        end,
        uniqueDays,
        totalCash,
        totalYape,
        grandTotal,
        totalDientesCurados,
        totalAltas,
        totalControlesOrto,
        totalCirugias,
        totalNuevosOrto,
        totalNuevosOrtoCostoCero,
        totalNuevosOrtoProyeccion
    };
}

function printSummaryReport() {
    try {
        const summary = generateSummaryData();
        if (!summary) return;
        
        generateReport();
        
        if (DOM.printStandardReport) DOM.printStandardReport.classList.add('hidden');
        if (DOM.printSummaryReport) DOM.printSummaryReport.classList.remove('hidden');
        if (DOM.printAnalyticsSummaryReport) DOM.printAnalyticsSummaryReport.classList.add('hidden');
        
        if (window.CloudManager) window.CloudManager.applySignatureLabels(appState.config.doctorTitle || 'Doctor');
        if (DOM.printSummaryClinicName) DOM.printSummaryClinicName.textContent = appState.config.clinicName || 'REPORTE DENTAL';
        if (DOM.printSummaryDoctorName) DOM.printSummaryDoctorName.textContent = appState.config.doctorName || '-';
        if (DOM.printSummarySignDoctorName) DOM.printSummarySignDoctorName.textContent = appState.config.doctorName || '';
        if (DOM.printSummaryOfficeNumber) DOM.printSummaryOfficeNumber.textContent = appState.config.officeNumber || '';
        
        const formatDate = (dateStr) => {
            const [y, m, d] = dateStr.split('-');
            return `${d}/${m}/${y}`;
        };
        
        if (DOM.printSummaryDateRange) {
            DOM.printSummaryDateRange.textContent = `REPORTE POR ${summary.uniqueDays} ${summary.uniqueDays === 1 ? 'TURNO' : 'TURNOS'}`;
            const dateHint = document.createElement('div');
            dateHint.style.fontSize = '9pt';
            dateHint.style.marginTop = '2px';
            dateHint.textContent = `Periodo: ${formatDate(summary.start)} al ${formatDate(summary.end)}`;
            DOM.printSummaryDateRange.appendChild(dateHint);
        }
        
        // KPIs
        if (DOM.printKpiRestauraciones) DOM.printKpiRestauraciones.textContent = summary.totalDientesCurados;
        if (DOM.printKpiAltas) DOM.printKpiAltas.textContent = summary.totalAltas;
        if (DOM.printKpiControlesOrto) DOM.printKpiControlesOrto.textContent = summary.totalControlesOrto;
        if (DOM.printKpiCirugias) DOM.printKpiCirugias.textContent = summary.totalCirugias;
        if (DOM.printKpiNuevosOrto) DOM.printKpiNuevosOrto.textContent = summary.totalNuevosOrto;
        if (DOM.printKpiNuevosOrtoUnpaid) {
            DOM.printKpiNuevosOrtoUnpaid.textContent = `Sin costo (S/ 0): ${summary.totalNuevosOrtoCostoCero} | Proyección (S/ 300 c/u): S/ ${summary.totalNuevosOrtoProyeccion.toFixed(2)}`;
        }
        if (DOM.printKpiTotalProduccion) DOM.printKpiTotalProduccion.textContent = `S/ ${summary.grandTotal.toFixed(2)}`;
        
        // Financials
        if (DOM.printSummaryCash) DOM.printSummaryCash.textContent = `S/ ${summary.totalCash.toFixed(2)}`;
        if (DOM.printSummaryYape) DOM.printSummaryYape.textContent = `S/ ${summary.totalYape.toFixed(2)}`;
        if (DOM.printSummaryGrandTotal) DOM.printSummaryGrandTotal.textContent = `S/ ${summary.grandTotal.toFixed(2)}`;
        
        const options = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
        if (DOM.printSummaryGenerationDate) DOM.printSummaryGenerationDate.textContent = new Date().toLocaleDateString('es-PE', options);
        
        window.print();
    } catch (err) {
        console.error('Error al imprimir reporte resumido:', err);
        alert('Hubo un error al preparar la impresión del reporte resumido: ' + err.message);
    }
}

function renderAltasHistory() {
    const altasRecords = appState.records.filter(r => 
        r.isDischarge === true || r.treatment.toLowerCase().includes('alta en curaciones')
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    DOM.altasHistoryTableBody.innerHTML = '';
    
    if (altasRecords.length === 0) {
        DOM.altasHistoryTableBody.innerHTML = '<tr><td colspan="3" class="text-center">No hay registros de altas históricos.</td></tr>';
    } else {
        altasRecords.forEach(r => {
            const tr = document.createElement('tr');
            // Format date dd/mm/yyyy
            const [y, m, d] = r.date.split('-');
            const formattedDate = `${d}/${m}/${y}`;
            
            tr.innerHTML = `
                <td>${formattedDate}</td>
                <td class="fw-bold">${r.patientName}</td>
                <td>${r.treatment}</td>
            `;
            DOM.altasHistoryTableBody.appendChild(tr);
        });
    }
    
    DOM.altasHistorySection.classList.remove('hidden');
    DOM.altasHistorySection.scrollIntoView({ behavior: 'smooth' });
}

// Shift Control Functions
function checkCycleCompletion() {
    if (appState.shifts.length >= 25) {
        // Sort shifts by date to find cycle range
        const sortedShifts = [...appState.shifts].sort((a, b) => new Date(a.date) - new Date(b.date));
        
        const newCycle = {
            id: `CICLO-${Date.now().toString().slice(-6)}`,
            startDate: sortedShifts[0].date,
            endDate: sortedShifts[24].date, // The 25th shift closes it
            paymentDate: sortedShifts[24].date, 
            totalShifts: 25,
            status: 'Completado'
        };
        
        appState.completedCycles.unshift(newCycle); // Add to history
        appState.shifts = appState.shifts.slice(25); // Remove the 25 shifts, keep overflow if any
        
        alert(`¡Felicidades! Has completado un ciclo de 25 turnos.\nCiclo ${newCycle.id} ha sido cerrado y guardado en el historial.`);
    }
}

function renderShiftsUI() {
    if (!DOM.shiftsActiveTableBody) return;
    
    // Progress
    const count = appState.shifts.length;
    const percent = Math.min((count / 25) * 100, 100);
    
    if (DOM.cycleCountLabel) DOM.cycleCountLabel.textContent = `Turnos: ${count} / 25`;
    if (DOM.cyclePercentLabel) DOM.cyclePercentLabel.textContent = `${Math.round(percent)}%`;
    if (DOM.cycleProgressBar) DOM.cycleProgressBar.style.width = `${percent}%`;
    
    if (DOM.cycleRemainingMsg) {
        const remaining = 25 - count;
        DOM.cycleRemainingMsg.textContent = remaining > 0 
            ? `Faltan ${remaining} turnos para completar este ciclo y generar el pago.` 
            : `¡Ciclo completo! El próximo turno iniciará un nuevo periodo.`;
    }
    
    // Active Table
    DOM.shiftsActiveTableBody.innerHTML = '';
    const sortedActive = [...appState.shifts].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (sortedActive.length === 0) {
        DOM.shiftsActiveTableBody.innerHTML = '<tr><td colspan="6" class="empty-row text-center">No hay turnos registrados en el ciclo actual.</td></tr>';
    } else {
        sortedActive.forEach((s, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${appState.shifts.length - idx}</td>
                <td class="fw-bold">${s.date.split('-').reverse().join('/')}</td>
                <td>${s.start}</td>
                <td>${s.end}</td>
                <td><span class="status-badge status-active">Activo</span></td>
                <td class="text-right">
                    <button class="btn btn-danger delete-shift-btn" data-id="${s.id}" title="Eliminar">
                         <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </td>
            `;
            DOM.shiftsActiveTableBody.appendChild(tr);
        });
    }
    
    // History Table
    DOM.cyclesHistoryTableBody.innerHTML = '';
    if (appState.completedCycles.length === 0) {
        DOM.cyclesHistoryTableBody.innerHTML = '<tr><td colspan="5" class="empty-row text-center">No hay ciclos finalizados registrados aún.</td></tr>';
    } else {
        appState.completedCycles.forEach(c => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="fw-bold">${c.id}</td>
                <td>${c.startDate.split('-').reverse().join('/')}</td>
                <td>${c.paymentDate.split('-').reverse().join('/')}</td>
                <td class="text-center">${c.totalShifts}</td>
                <td><span class="status-badge status-completed">Pagado</span></td>
            `;
            DOM.cyclesHistoryTableBody.appendChild(tr);
        });
    }
}

function renderCalendar() {
    if (!DOM.calendarGrid) return;

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    // Month name
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    DOM.calendarMonthYear.textContent = `${monthNames[month]} ${year}`;
    
    DOM.calendarGrid.innerHTML = '';
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay(); // 0 (Sun) to 6 (Sat)
    const daysInMonth = lastDay.getDate();
    
    // Previous month filler
    const prevLastDay = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day other-month';
        dayDiv.textContent = prevLastDay - i;
        DOM.calendarGrid.appendChild(dayDiv);
    }
    
    // Current month days
    const todayStr = new Date().toISOString().split('T')[0];
    
    for (let i = 1; i <= daysInMonth; i++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        dayDiv.textContent = i;
        
        const dateObj = new Date(year, month, i);
        const dateStr = dateObj.toISOString().split('T')[0];
        
        // Highlight today
        if (dateStr === todayStr) dayDiv.classList.add('today');
        
        // Check for shifts
        const shift = appState.shifts.find(s => s.date === dateStr);
        if (shift) {
            dayDiv.classList.add('has-shift');
            dayDiv.title = `Turno: ${shift.start} - ${shift.end}`;
        }
        
        DOM.calendarGrid.appendChild(dayDiv);
    }
    
    // Next month filler
    const totalCells = startDay + daysInMonth;
    const nextCells = totalCells > 35 ? 42 - totalCells : 35 - totalCells;
    
    for (let i = 1; i <= nextCells; i++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day other-month';
        dayDiv.textContent = i;
        DOM.calendarGrid.appendChild(dayDiv);
    }
}

// Data Persistence Functions
function exportData() {
    const dataStr = JSON.stringify(appState, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `backup_dental_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

function importData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedState = JSON.parse(e.target.result);
            
            // Basic validation
            if (!importedState.config || !importedState.records) {
                throw new Error('El archivo no tiene el formato correcto de Reportes Dentales.');
            }

            if (confirm('¿Estás seguro de que deseas importar estos datos? Se sobrescribirá toda la información actual.')) {
                appState = importedState;
                saveState();
                
                // Refresh all UI
                populateConfigForm();
                renderRecentRecords();
                generateReport(); // update preview if dates set
                
                alert('¡Datos restaurados con éxito!');
            }
        } catch (err) {
            alert('Error al importar el archivo: ' + err.message);
        } finally {
            // Reset input so the same file can be picked again
            DOM.importFileInput.value = '';
        }
    };
    reader.readAsText(file);
}

// Auto-Save (File System Access API) Functions
async function setupAutoSave() {
    try {
        const options = {
            suggestedName: 'datos_reportes_dentales.json',
            types: [{
                description: 'JSON Files',
                accept: {'application/json': ['.json']},
            }],
        };
        fileHandle = await window.showSaveFilePicker(options);
        
        const file = await fileHandle.getFile();
        DOM.autoSavePath.textContent = `Archivo vinculado: ${file.name}`;
        DOM.autoSaveInactive.style.display = 'none';
        DOM.autoSaveActive.style.display = 'block';
        
        // Initial sync
        await syncToDisk();
        alert('¡Sincronización automática activada con éxito!');
    } catch (err) {
        if (err.name !== 'AbortError') {
            console.error(err);
            alert('Error al configurar el auto-guardado: ' + err.message);
        }
    }
}

function stopAutoSave() {
    fileHandle = null;
    DOM.autoSaveInactive.style.display = 'block';
    DOM.autoSaveActive.style.display = 'none';
    alert('Sincronización automática desactivada.');
}

async function syncToDisk() {
    if (!fileHandle) return;
    
    try {
        // Check permissions
        if (await fileHandle.queryPermission({mode: 'readwrite'}) !== 'granted') {
            // We can't request permissions silently in many browsers, 
            // so we just return and wait for next user interaction if needed
            return;
        }
        
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(appState, null, 2));
        await writable.close();
        console.log('Automática: Datos sincronizados con el disco.');
    } catch (err) {
        console.error('Error en auto-guardado:', err);
    }
}
// =========================================================================
// ANALYTICS MODULE
// =========================================================================
let chartInstances = {};

function initAnalytics() {
    if (!DOM.analyticsPeriodsContainer) return;
    DOM.analyticsPeriodsContainer.innerHTML = '';
    // Add two default periods (Current month and previous month)
    const today = new Date();
    
    // Current month
    const firstDayCurrent = new Date(today.getFullYear(), today.getMonth(), 1);
    addAnalyticsPeriod(firstDayCurrent.toISOString().split('T')[0], today.toISOString().split('T')[0], 'Mes Actual');
    
    // Previous month
    const firstDayPrev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastDayPrev = new Date(today.getFullYear(), today.getMonth(), 0);
    addAnalyticsPeriod(firstDayPrev.toISOString().split('T')[0], lastDayPrev.toISOString().split('T')[0], 'Mes Anterior');
}

function addAnalyticsPeriod(startVal = '', endVal = '', labelVal = '') {
    // If it's a click event, prevent passing the event object as the first param
    if (typeof startVal === 'object') {
        startVal = '';
        endVal = '';
        labelVal = '';
    }

    const periodId = Date.now().toString() + Math.random().toString(36).substring(2, 7);
    const num = DOM.analyticsPeriodsContainer.children.length + 1;
    
    const card = document.createElement('div');
    card.className = 'period-card fade-in';
    card.dataset.id = periodId;
    
    card.innerHTML = `
        <div class="form-group" style="flex: 0 0 100px;">
            <label>Nombre</label>
            <input type="text" class="period-label" value="${labelVal || ('Período ' + num)}" placeholder="Ej. Enero">
        </div>
        <div class="form-group">
            <label>Fecha Inicio</label>
            <input type="date" class="period-start" value="${startVal}" required>
        </div>
        <div class="form-group">
            <label>Fecha Fin</label>
            <input type="date" class="period-end" value="${endVal}" required>
        </div>
        <button type="button" class="btn-remove-period" title="Quitar Período">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
    `;
    
    DOM.analyticsPeriodsContainer.appendChild(card);
}

function generateAnalytics() {
    if (!window.Chart) {
        alert('La librería de gráficas aún está cargando o no se pudo cargar. Por favor verifica tu conexión a internet.');
        return;
    }
    
    const periodCards = document.querySelectorAll('.period-card');
    if (periodCards.length === 0) {
        alert('Por favor agrega al menos un período para comparar.');
        return;
    }
    
    const periods = [];
    let hasInvalidDates = false;
    
    periodCards.forEach(card => {
        const label = card.querySelector('.period-label').value.trim() || 'Sin Nombre';
        const start = card.querySelector('.period-start').value;
        const end = card.querySelector('.period-end').value;
        
        if (!start || !end) {
            hasInvalidDates = true;
        }
        
        periods.push({ label, start, end, data: [] });
    });
    
    if (hasInvalidDates) {
        alert('Por favor asegúrate de llenar todas las fechas de inicio y fin.');
        return;
    }
    
    // Process data for each period (READ ONLY)
    periods.forEach(p => {
        p.data = appState.records.filter(r => r.date >= p.start && r.date <= p.end);
        
        // Calculate metrics
        p.metrics = {
            totalRevenue: 0,
            cashRevenue: 0,
            yapeRevenue: 0,
            totalTreatments: 0,
            totalAltas: 0,
            treatmentCounts: {}
        };
        
        p.data.forEach(r => {
            const qty = r.quantity || 1;
            p.metrics.totalTreatments += qty;
            
            if (r.paymentMethod === 'Mixto') {
                p.metrics.totalRevenue += (r.amountCash || 0) + (r.amountDigital || 0);
                p.metrics.cashRevenue += (r.amountCash || 0);
                p.metrics.yapeRevenue += (r.amountDigital || 0);
            } else {
                p.metrics.totalRevenue += r.amount;
                if (r.paymentMethod === 'Efectivo') p.metrics.cashRevenue += r.amount;
                if (r.paymentMethod === 'Yape') p.metrics.yapeRevenue += r.amount;
            }
            
            if (r.isDischarge || r.treatment.toLowerCase().includes('alta en curaciones')) {
                p.metrics.totalAltas += 1;
            }
            
            if (!p.metrics.treatmentCounts[r.treatment]) {
                p.metrics.treatmentCounts[r.treatment] = 0;
            }
            p.metrics.treatmentCounts[r.treatment] += qty;
        });
    });
    
    // Render Charts
    DOM.analyticsChartsContainer.classList.remove('hidden');
    
    const labels = periods.map(p => p.label);
    
    // Chart Colors
    const colors = {
        primary: 'rgba(79, 70, 229, 0.7)',
        primaryBorder: 'rgba(79, 70, 229, 1)',
        green: 'rgba(16, 185, 129, 0.7)',
        greenBorder: 'rgba(16, 185, 129, 1)',
        purple: 'rgba(139, 92, 246, 0.7)',
        purpleBorder: 'rgba(139, 92, 246, 1)',
        accent: 'rgba(245, 158, 11, 0.7)',
        accentBorder: 'rgba(245, 158, 11, 1)'
    };
    
    // Helper to destroy existing charts
    const resetChart = (id) => {
        if (chartInstances[id]) chartInstances[id].destroy();
    };

    // 1. Revenue Chart
    resetChart('revenue');
    chartInstances['revenue'] = new Chart(DOM.chartRevenue, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ingresos Totales (S/)',
                data: periods.map(p => p.metrics.totalRevenue),
                backgroundColor: colors.primary,
                borderColor: colors.primaryBorder,
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true } } }
    });

    // 2. Payment Methods Chart (Stacked)
    resetChart('payment');
    chartInstances['payment'] = new Chart(DOM.chartPaymentMethods, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Efectivo',
                    data: periods.map(p => p.metrics.cashRevenue),
                    backgroundColor: colors.green,
                    borderColor: colors.greenBorder,
                    borderWidth: 1
                },
                {
                    label: 'Yape / Plin',
                    data: periods.map(p => p.metrics.yapeRevenue),
                    backgroundColor: colors.purple,
                    borderColor: colors.purpleBorder,
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
        }
    });

    // 3. Volume Chart (Now just Treatments)
    resetChart('volume');
    chartInstances['volume'] = new Chart(DOM.chartVolume, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Cantidad de Tratamientos',
                    data: periods.map(p => p.metrics.totalTreatments),
                    backgroundColor: colors.primary,
                    borderColor: colors.primaryBorder,
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true } } }
    });

    // 4. Altas Chart (Dedicated)
    resetChart('altas');
    chartInstances['altas'] = new Chart(DOM.chartAltas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Altas en Curaciones',
                    data: periods.map(p => p.metrics.totalAltas),
                    backgroundColor: colors.accent,
                    borderColor: colors.accentBorder,
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true } } }
    });

    // 5. Top Treatments Chart
    resetChart('topTreatments');
    
    // Find top 5 treatments across all selected periods combined
    const allTreatments = {};
    periods.forEach(p => {
        Object.entries(p.metrics.treatmentCounts).forEach(([treatment, count]) => {
            allTreatments[treatment] = (allTreatments[treatment] || 0) + count;
        });
    });
    
    const top5Names = Object.entries(allTreatments)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(entry => entry[0]);
        
    const datasetsTop = periods.map((p, index) => {
        // Distinct colors for each period
        const hue = (index * 137.5) % 360;
        return {
            label: p.label,
            data: top5Names.map(tName => p.metrics.treatmentCounts[tName] || 0),
            backgroundColor: `hsla(${hue}, 70%, 60%, 0.7)`,
            borderColor: `hsl(${hue}, 70%, 50%)`,
            borderWidth: 1,
            borderRadius: 4
        };
    });

    chartInstances['topTreatments'] = new Chart(DOM.chartTopTreatments, {
        type: 'bar',
        data: {
            labels: top5Names.map(name => name.length > 20 ? name.substring(0, 20) + '...' : name),
            datasets: datasetsTop
        },
        options: { 
            responsive: true, 
            indexAxis: 'y', // Horizontal bar chart
            scales: { x: { beginAtZero: true } },
            plugins: {
                tooltip: {
                    callbacks: {
                        title: (context) => top5Names[context[0].dataIndex] // show full name on hover
                    }
                }
            }
        }
    });

    // Render Comparative Summary KPI Table on Screen
    if (DOM.analyticsComparativeTableContainer) {
        DOM.analyticsComparativeTableContainer.innerHTML = buildComparativeKpiTableHtml(periods);
    }
    
    // Scroll to charts
    setTimeout(() => {
        DOM.analyticsChartsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// KPI Calculation for a given set of records
function calculatePeriodKpis(records) {
    let totalCash = 0;
    let totalYape = 0;
    let totalDientesCurados = 0;
    let totalAltas = 0;
    let totalControlesOrto = 0;
    let totalCirugias = 0;
    let totalNuevosOrto = 0;
    let totalNuevosOrtoCostoCero = 0;
    
    records.forEach(r => {
        const qty = parseInt(r.quantity) || 1;
        const tLower = (r.treatment || '').toLowerCase().trim();
        const rAmount = parseFloat(r.amount) || 0;
        
        // Pagos
        if (r.paymentMethod === 'Mixto') {
            totalCash += (r.amountCash || 0);
            totalYape += (r.amountDigital || 0);
        } else {
            if (r.paymentMethod === 'Efectivo') totalCash += rAmount;
            if (r.paymentMethod === 'Yape') totalYape += rAmount;
        }
        
        // 1. Restauraciones por dientes
        const isRestauracion = /resina|restaura|curaci|obturaci|ionomero|ionómero|amalgama|incrusta/i.test(tLower) 
                            && !/alta en curaciones/i.test(tLower)
                            && !/alta médica/i.test(tLower)
                            && !/alta medica/i.test(tLower);
        if (isRestauracion) {
            totalDientesCurados += qty;
        }
        
        // 2. Alta en curaciones
        if (r.isDischarge === true || /alta\s*(en\s*curaciones)?/i.test(tLower)) {
            totalAltas += 1;
        }
        
        // 3. Controles de ortodoncia
        const isControlOrto = /ortodoncia/i.test(tLower) && /control/i.test(tLower);
        if (isControlOrto) {
            totalControlesOrto += qty;
        }
        
        // 4. Cirugias
        const isCirugia = /cirug|extracc|exodoncia|molar|frenectom|gingivectom|apicectom|implante/i.test(tLower);
        if (isCirugia) {
            totalCirugias += qty;
        }
        
        // 5. Pacientes nuevos de ortodoncia (brackets superiores)
        const isNuevoOrto = (/bracket/i.test(tLower) && (/sup/i.test(tLower) || /instalac/i.test(tLower) || /colocac/i.test(tLower) || /nuevo/i.test(tLower)) && !/inferior/i.test(tLower)) 
                         || /instalaci[oó]n.*bracket.*sup/i.test(tLower)
                         || /instalaci[oó]n.*bracket/i.test(tLower)
                         || /brackets?\s+superiores?/i.test(tLower)
                         || /bracket\s+sup/i.test(tLower)
                         || /paciente.*nuevo.*ortodoncia/i.test(tLower);
        if (isNuevoOrto) {
            totalNuevosOrto += qty;
            if (rAmount === 0) {
                totalNuevosOrtoCostoCero += qty;
            }
        }
    });
    
    const totalNuevosOrtoProyeccion = totalNuevosOrtoCostoCero * 300;
    const grandTotal = totalCash + totalYape;
    const uniqueDays = new Set(records.map(r => r.date)).size;
    
    return {
        totalCash,
        totalYape,
        grandTotal,
        totalDientesCurados,
        totalAltas,
        totalControlesOrto,
        totalCirugias,
        totalNuevosOrto,
        totalNuevosOrtoCostoCero,
        totalNuevosOrtoProyeccion,
        uniqueDays
    };
}

// Build Comparative HTML Table for N periods
function buildComparativeKpiTableHtml(periods) {
    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
    };

    let headerHtml = `
        <thead>
            <tr>
                <th style="width: 32%;">INDICADOR / CONCEPTO</th>
    `;
    periods.forEach(p => {
        const kpi = p.kpi || calculatePeriodKpis(p.data || []);
        headerHtml += `
            <th class="text-center" style="vertical-align: top;">
                <div style="font-weight: 700; font-size: 0.95rem;">${p.label}</div>
                <div style="font-size: 0.75rem; font-weight: normal; color: #555; margin-top: 2px;">${formatDate(p.start)} al ${formatDate(p.end)}</div>
                <div style="font-size: 0.75rem; font-weight: 600; color: #4338ca; margin-top: 2px;">${kpi.uniqueDays} ${kpi.uniqueDays === 1 ? 'Turno' : 'Turnos'}</div>
            </th>
        `;
    });
    headerHtml += `</tr></thead>`;

    let bodyHtml = `
        <tbody>
            <tr>
                <td class="fw-bold">RESTAURACIONES POR DIENTES:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center fw-bold">${kpi.totalDientesCurados}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td class="fw-bold">ALTA EN CURACIONES:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center fw-bold">${kpi.totalAltas}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td class="fw-bold">CONTROLES DE ORTODONCIA:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center fw-bold">${kpi.totalControlesOrto}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td class="fw-bold">CIRUGIAS:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center fw-bold">${kpi.totalCirugias}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td>
                    <div class="fw-bold">PACIENTES NUEVOS DE ORTODONCIA:</div>
                    <div style="font-size: 0.75rem; color: #555;">(Instalación de Brackets Superiores)</div>
                </td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `
                        <td class="text-center">
                            <div class="fw-bold">${kpi.totalNuevosOrto}</div>
                            ${kpi.totalNuevosOrtoCostoCero > 0 ? `
                                <div style="font-size: 0.72rem; color: #dc2626; font-weight: 600; margin-top: 2px;">
                                    Sin costo: ${kpi.totalNuevosOrtoCostoCero}
                                </div>
                                <div style="font-size: 0.70rem; color: #475569; font-weight: 500;">
                                    Proy: S/ ${kpi.totalNuevosOrtoProyeccion.toFixed(2)}
                                </div>
                            ` : `
                                <div style="font-size: 0.70rem; color: #94a3b8; margin-top: 2px;">
                                    Sin costo: 0
                                </div>
                            `}
                        </td>
                    `;
                }).join('')}
            </tr>
            <tr class="kpi-total-row">
                <td class="fw-bold" style="font-size: 1rem;">TOTAL DE PRODUCCIÓN:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center fw-bold" style="font-size: 1.05rem; color: #111;">S/ ${kpi.grandTotal.toFixed(2)}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td style="padding-left: 20px; color: #555; font-size: 0.82rem;">↳ Ingresos en Efectivo:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center text-green" style="font-size: 0.85rem; font-weight: 600;">S/ ${kpi.totalCash.toFixed(2)}</td>`;
                }).join('')}
            </tr>
            <tr>
                <td style="padding-left: 20px; color: #555; font-size: 0.82rem;">↳ Ingresos por Yape / Plin:</td>
                ${periods.map(p => {
                    const kpi = p.kpi || calculatePeriodKpis(p.data || []);
                    return `<td class="text-center text-purple" style="font-size: 0.85rem; font-weight: 600;">S/ ${kpi.totalYape.toFixed(2)}</td>`;
                }).join('')}
            </tr>
        </tbody>
    `;

    return `<table class="summary-kpi-table comparative-kpi-table">${headerHtml}${bodyHtml}</table>`;
}

// Print Comparative Summary Report from Analytics
function printAnalyticsSummaryReport() {
    try {
        const periodCards = document.querySelectorAll('.period-card');
        if (periodCards.length === 0) {
            alert('Por favor agrega al menos un período para generar el reporte comparativo.');
            return;
        }
        
        const periods = [];
        let hasInvalidDates = false;
        
        periodCards.forEach(card => {
            const label = card.querySelector('.period-label').value.trim() || 'Sin Nombre';
            const start = card.querySelector('.period-start').value;
            const end = card.querySelector('.period-end').value;
            
            if (!start || !end) {
                hasInvalidDates = true;
            }
            
            const data = appState.records.filter(r => r.date >= start && r.date <= end);
            const kpi = calculatePeriodKpis(data);
            periods.push({ label, start, end, data, kpi });
        });
        
        if (hasInvalidDates) {
            alert('Por favor asegúrate de llenar todas las fechas de inicio y fin de cada período.');
            return;
        }

        // Render table in analytics on screen too
        if (DOM.analyticsComparativeTableContainer) {
            DOM.analyticsComparativeTableContainer.innerHTML = buildComparativeKpiTableHtml(periods);
        }
        
        // Hide standard and single summary, show comparative
        if (DOM.printStandardReport) DOM.printStandardReport.classList.add('hidden');
        if (DOM.printSummaryReport) DOM.printSummaryReport.classList.add('hidden');
        if (DOM.printAnalyticsSummaryReport) DOM.printAnalyticsSummaryReport.classList.remove('hidden');
        
        if (window.CloudManager) window.CloudManager.applySignatureLabels(appState.config.doctorTitle || 'Doctor');
        // Populate config & title
        if (DOM.printAnalyticsClinicName) DOM.printAnalyticsClinicName.textContent = appState.config.clinicName || 'REPORTE DENTAL';
        if (DOM.printAnalyticsDoctorName) DOM.printAnalyticsDoctorName.textContent = appState.config.doctorName || '-';
        if (DOM.printAnalyticsSignDoctorName) DOM.printAnalyticsSignDoctorName.textContent = appState.config.doctorName || '';
        if (DOM.printAnalyticsOfficeNumber) DOM.printAnalyticsOfficeNumber.textContent = appState.config.officeNumber || '';
        
        if (DOM.printAnalyticsDateRange) {
            DOM.printAnalyticsDateRange.textContent = `Comparativa de ${periods.length} ${periods.length === 1 ? 'Período' : 'Períodos'}: ` + periods.map(p => p.label).join(' vs ');
        }
        
        // Insert Comparative Table into Print Container
        if (DOM.printAnalyticsComparativeTableWrapper) {
            DOM.printAnalyticsComparativeTableWrapper.innerHTML = buildComparativeKpiTableHtml(periods);
        }
        
        const options = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
        if (DOM.printAnalyticsGenerationDate) DOM.printAnalyticsGenerationDate.textContent = new Date().toLocaleDateString('es-PE', options);
        
        window.print();
    } catch (err) {
        console.error('Error al imprimir reporte comparativo:', err);
        alert('Hubo un error al preparar la impresión del reporte comparativo: ' + err.message);
    }
}

// Boot
document.addEventListener('DOMContentLoaded', init);
