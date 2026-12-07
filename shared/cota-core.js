(function (global) {
  'use strict';

  const WORKSPACE_KEY = 'cota_workspace_v1';
  const TASKS_KEY = 'cota_pwa_state_v2';
  const FINANCE_KEYS = ['cota_finanzas_v6', 'cota_finanzas_v5', 'cota_finanzas_v4', 'cota_finanzas_v3', 'cota_finanzas_v2', 'cota_finanzas_v1'];
  const BACKUP_FORMAT = 'cota-full-backup';
  const BACKUP_STORAGE_KEYS = [
    TASKS_KEY,
    'cota_pwa_state_v1',
    ...FINANCE_KEYS,
    WORKSPACE_KEY,
    'raiz-study-notes-v1',
    'raiz-cota-migration-v1',
    'miBitacora_historial',
    'miBitacora_etiquetas',
    'miBitacora_tema',
    'miBitacora_archivo_legado'
  ];
  const DEFAULT_TAGS = ['fe', 'hogar', 'familia', 'trabajo', 'finanzas', 'aprendizaje', 'creatividad', 'salud'];
  const AREAS = [
    { id: 'fe', label: 'Fe y espiritualidad' },
    { id: 'hogar', label: 'Hogar' },
    { id: 'familia', label: 'Familia y relaciones' },
    { id: 'trabajo', label: 'Trabajo y negocio' },
    { id: 'finanzas', label: 'Finanzas' },
    { id: 'aprendizaje', label: 'Aprendizaje' },
    { id: 'creatividad', label: 'Creatividad' },
    { id: 'salud', label: 'Salud y energía' }
  ];
  const PROJECT_TEMPLATES = [
    { id: 'general', label: 'Proyecto general', area: '', tags: [], tasks: [] },
    { id: 'hogar', label: 'Hogar y mantenimiento', area: 'hogar', tags: ['hogar'], tasks: ['Definir reparación o mejora y resultado esperado', 'Revisar materiales y presupuesto', 'Programar fecha y responsables', 'Registrar resultado y próximo mantenimiento'] },
    { id: 'evento', label: 'Evento o encuentro', area: 'familia', tags: ['evento'], tasks: ['Definir propósito, fecha y asistentes', 'Confirmar lugar, proveedores y presupuesto', 'Preparar agenda y lista de materiales', 'Revisar logística el día anterior', 'Cerrar pendientes y registrar aprendizajes'] },
    { id: 'editorial', label: 'Contenido editorial', area: 'creatividad', tags: ['editorial'], tasks: ['Definir audiencia y mensaje central', 'Crear esquema o guion', 'Preparar borrador y recursos', 'Revisar y publicar', 'Registrar resultado y siguiente idea'] },
    { id: 'estudio', label: 'Estudio y aprendizaje', area: 'aprendizaje', tags: ['estudio'], tasks: ['Definir pregunta de estudio', 'Reunir fuentes confiables', 'Sintetizar hallazgos', 'Registrar aplicación o siguiente paso'] },
    { id: 'biblico', label: 'Estudio bíblico', area: 'fe', tags: ['fe', 'estudio-biblico'], tasks: ['Delimitar pasaje y contexto', 'Registrar observaciones del texto', 'Contrastar interpretación y fuentes', 'Escribir aplicación y preguntas abiertas'] }
  ];
  const NOTE_TEMPLATES = [
    { id: 'rapida', label: 'Nota rápida', body: '' },
    { id: 'lectura', label: 'Lectura', body: 'Idea principal:\n\nIdeas clave:\n\nPreguntas o conexiones:\n\n' },
    { id: 'reunion', label: 'Reunión', body: 'Propósito:\n\nDecisiones:\n\nAcuerdos y responsables:\n\nPróximo paso:\n' },
    { id: 'recurso', label: 'Recurso', body: 'Fuente o enlace:\n\nResumen:\n\nCuándo puede ser útil:\n\n' },
    { id: 'reflexion', label: 'Reflexión', body: 'Qué ocurrió o qué estoy pensando:\n\nQué es importante para mí:\n\nSiguiente paso:\n' }
  ];
  const STUDY_TEMPLATES = [
    { id: 'pasaje', label: 'Exégesis de pasaje', observations: 'Género y forma:\n\nEstructura y flujo:\n\nPalabras o ideas repetidas:\n\nDetalles gramaticales relevantes:\n', wordStudy: 'Término:\nIdioma y forma:\nUso en el contexto:\nFuentes consultadas:\n', interpretation: '¿Qué comunicaba el pasaje en su contexto original?\n\n¿Qué evidencia textual sostiene esta lectura?\n\n¿Qué preguntas siguen abiertas?\n' },
    { id: 'palabra', label: 'Estudio de palabra', observations: 'Palabra y forma en el texto:\n\nFrase y función:\n', wordStudy: 'Término original y transliteración:\nDefinición en léxicos:\nUsos en el mismo libro:\nUsos en otros contextos:\n', interpretation: 'Sentido más probable en este pasaje:\n\nAlternativas y razones para descartarlas:\n' },
    { id: 'tema', label: 'Estudio temático', observations: 'Pregunta del estudio:\n\nPasajes relevantes:\n\nDiferencias entre contextos:\n', wordStudy: 'Términos clave y variantes:\n', interpretation: 'Síntesis que respeta el contexto de cada pasaje:\n\nTensiones o límites:\n' }
  ];

  function createId(prefix) {
    const uuid = global.crypto && typeof global.crypto.randomUUID === 'function'
      ? global.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    return `${prefix}-${uuid}`;
  }

  function normalizeTags(value) {
    const values = Array.isArray(value) ? value : String(value || '').split(/[,\n]/);
    return Array.from(new Set(values
      .map(tag => String(tag || '').trim().replace(/^#/, '').toLocaleLowerCase())
      .filter(Boolean)));
  }

  function freshWorkspace() {
    return { version: 1, tags: DEFAULT_TAGS.slice(), notes: [], studies: [] };
  }

  function loadWorkspace() {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return freshWorkspace();
    try {
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') throw new Error('El espacio compartido no es un objeto válido.');
      return {
        version: 1,
        tags: Array.from(new Set(DEFAULT_TAGS.concat(normalizeTags(saved.tags)))),
        notes: Array.isArray(saved.notes) ? saved.notes : [],
        studies: Array.isArray(saved.studies) ? saved.studies : []
      };
    } catch (error) {
      console.error('No se pudo leer el espacio compartido de Cota:', error);
      return freshWorkspace();
    }
  }

  function saveWorkspace(workspace) {
    const normalized = {
      version: 1,
      tags: Array.from(new Set(DEFAULT_TAGS.concat(normalizeTags(workspace.tags)))),
      notes: Array.isArray(workspace.notes) ? workspace.notes : [],
      studies: Array.isArray(workspace.studies) ? workspace.studies : []
    };
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(normalized));
    global.dispatchEvent(new CustomEvent('cota:workspace-updated'));
    return normalized;
  }

  function saveRecord(collection, record, prefix) {
    const workspace = loadWorkspace();
    const now = new Date().toISOString();
    const normalized = {
      ...record,
      id: record.id || createId(prefix),
      tags: normalizeTags(record.tags),
      relatedNoteIds: Array.isArray(record.relatedNoteIds) ? record.relatedNoteIds : [],
      relatedStudyIds: Array.isArray(record.relatedStudyIds) ? record.relatedStudyIds : [],
      createdAt: record.createdAt || now,
      updatedAt: now
    };
    const existingIndex = workspace[collection].findIndex(item => item.id === normalized.id);
    if (existingIndex < 0) workspace[collection].unshift(normalized);
    else workspace[collection][existingIndex] = normalized;
    if (collection === 'notes') {
      workspace.studies.forEach(study => {
        study.relatedNoteIds = (study.relatedNoteIds || []).filter(id => id !== normalized.id);
      });
      normalized.relatedStudyIds.forEach(studyId => {
        const study = workspace.studies.find(item => item.id === studyId);
        if (study) study.relatedNoteIds = Array.from(new Set((study.relatedNoteIds || []).concat(normalized.id)));
      });
    } else {
      workspace.notes.forEach(note => {
        note.relatedStudyIds = (note.relatedStudyIds || []).filter(id => id !== normalized.id);
      });
      normalized.relatedNoteIds.forEach(noteId => {
        const note = workspace.notes.find(item => item.id === noteId);
        if (note) note.relatedStudyIds = Array.from(new Set((note.relatedStudyIds || []).concat(normalized.id)));
      });
    }
    workspace.tags = workspace.tags.concat(normalized.tags);
    saveWorkspace(workspace);
    return normalized;
  }

  function parseLocalState(keys) {
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const state = JSON.parse(raw);
        if (state && typeof state === 'object') return state;
      } catch (error) {
        console.error(`No se pudo leer el almacenamiento ${key}:`, error);
      }
    }
    return null;
  }

  function getProjects() {
    const tasksState = getTaskState();
    return Array.isArray(tasksState?.projects) ? tasksState.projects.map(project => ({
      id: project.id,
      name: project.name,
      area: project.area || '',
      tags: normalizeTags(project.tags)
    })) : [];
  }

  function getTaskState() {
    return parseLocalState([TASKS_KEY, 'cota_pwa_state_v1']);
  }

  function getFinanceState() {
    return parseLocalState(FINANCE_KEYS);
  }

  function getTags() {
    const workspace = loadWorkspace();
    const allTags = DEFAULT_TAGS.concat(workspace.tags);
    workspace.notes.concat(workspace.studies).forEach(item => allTags.push(...normalizeTags(item.tags)));
    getProjects().forEach(project => allTags.push(...project.tags));
    const finance = getFinanceState();
    (finance?.transactions || []).concat(finance?.commitments || []).forEach(item => allTags.push(...normalizeTags(item.tags)));
    return Array.from(new Set(normalizeTags(allTags))).sort();
  }

  function rememberTags(tags) {
    const workspace = loadWorkspace();
    workspace.tags = workspace.tags.concat(normalizeTags(tags));
    saveWorkspace(workspace);
  }

  function removeRecord(collection, id) {
    const workspace = loadWorkspace();
    workspace[collection] = workspace[collection].filter(item => item.id !== id);
    if (collection === 'notes') {
      workspace.studies.forEach(study => {
        study.relatedNoteIds = (study.relatedNoteIds || []).filter(noteId => noteId !== id);
      });
    } else {
      workspace.notes.forEach(note => {
        note.relatedStudyIds = (note.relatedStudyIds || []).filter(studyId => studyId !== id);
      });
    }
    saveWorkspace(workspace);
  }

  function createFullBackup() {
    const storage = {};
    BACKUP_STORAGE_KEYS.forEach(key => {
      storage[key] = localStorage.getItem(key);
    });
    return {
      format: BACKUP_FORMAT,
      version: 1,
      exportedAt: new Date().toISOString(),
      storage
    };
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function isValidBackupValue(key, rawValue) {
    if (rawValue === null) return true;
    if (typeof rawValue !== 'string') return false;
    if (key === 'miBitacora_tema' || key === 'raiz-cota-migration-v1') return rawValue.length <= 100;

    let value;
    try {
      value = JSON.parse(rawValue);
    } catch {
      return false;
    }

    if (key === TASKS_KEY || key === 'cota_pwa_state_v1') {
      return isPlainObject(value) && Array.isArray(value.tasks);
    }
    if (FINANCE_KEYS.includes(key)) {
      return isPlainObject(value) && Array.isArray(value.transactions);
    }
    if (key === WORKSPACE_KEY) {
      return isPlainObject(value) && Array.isArray(value.notes) && Array.isArray(value.studies) &&
        (value.tags === undefined || Array.isArray(value.tags));
    }
    if (key === 'raiz-study-notes-v1') return isPlainObject(value);
    if (key === 'miBitacora_historial' || key === 'miBitacora_etiquetas') return Array.isArray(value);
    if (key === 'miBitacora_archivo_legado') {
      return isPlainObject(value) && value.version === 1 &&
        Array.isArray(value.registros) && Array.isArray(value.etiquetas);
    }
    return false;
  }

  function restoreFullBackup(backup) {
    if (!isPlainObject(backup) || backup.format !== BACKUP_FORMAT || backup.version !== 1 || !isPlainObject(backup.storage)) {
      throw new Error('El archivo no es un respaldo completo válido de Cota.');
    }

    const storage = backup.storage;
    const providedKeys = Object.keys(storage);
    if (providedKeys.length !== BACKUP_STORAGE_KEYS.length ||
        BACKUP_STORAGE_KEYS.some(key => !Object.prototype.hasOwnProperty.call(storage, key))) {
      throw new Error('El respaldo no contiene todas las colecciones esperadas de Cota.');
    }
    BACKUP_STORAGE_KEYS.forEach(key => {
      if (!isValidBackupValue(key, storage[key])) {
        throw new Error(`El respaldo contiene datos no válidos para "${key}".`);
      }
    });

    const previousStorage = {};
    BACKUP_STORAGE_KEYS.forEach(key => {
      previousStorage[key] = localStorage.getItem(key);
    });

    try {
      BACKUP_STORAGE_KEYS.forEach(key => {
        if (storage[key] === null) localStorage.removeItem(key);
        else localStorage.setItem(key, storage[key]);
      });
    } catch (error) {
      try {
        BACKUP_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
        BACKUP_STORAGE_KEYS.forEach(key => {
          if (previousStorage[key] !== null) localStorage.setItem(key, previousStorage[key]);
        });
      } catch (rollbackError) {
        throw new Error(`Falló la importación (${error.message}) y no se pudo restaurar el estado anterior (${rollbackError.message}).`);
      }
      throw new Error(`No se pudo restaurar el respaldo: ${error.message}`);
    }

    global.dispatchEvent(new CustomEvent('cota:workspace-updated'));
  }

  global.CotaCore = Object.freeze({
    areas: AREAS,
    projectTemplates: PROJECT_TEMPLATES,
    noteTemplates: NOTE_TEMPLATES,
    studyTemplates: STUDY_TEMPLATES,
    createId,
    normalizeTags,
    loadWorkspace,
    saveWorkspace,
    getNotes: () => loadWorkspace().notes,
    getStudies: () => loadWorkspace().studies,
    saveNote: note => saveRecord('notes', note, 'note'),
    saveStudy: study => saveRecord('studies', study, 'study'),
    deleteNote: id => removeRecord('notes', id),
    deleteStudy: id => removeRecord('studies', id),
    getProjects,
    getTaskState,
    getFinanceState,
    getTags,
    rememberTags,
    createFullBackup,
    restoreFullBackup,
    getProjectTemplate: id => PROJECT_TEMPLATES.find(template => template.id === id) || PROJECT_TEMPLATES[0],
    getNoteTemplate: id => NOTE_TEMPLATES.find(template => template.id === id) || NOTE_TEMPLATES[0],
    getStudyTemplate: id => STUDY_TEMPLATES.find(template => template.id === id) || STUDY_TEMPLATES[0]
  });
})(window);
