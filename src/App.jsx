import { useState, useEffect, useMemo, useCallback } from 'react';
import GraphCanvas from './components/GraphCanvas.jsx';
import Sidebar from './components/Sidebar.jsx';
import FilterPanel from './components/FilterPanel.jsx';
import CharacterModal from './components/CharacterModal.jsx';
import RelationshipModal from './components/RelationshipModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import SavesPanel from './components/SavesPanel.jsx';
import './App.css';

const STORAGE_KEY = 'character-map-v1';

export const DEFAULT_CHARACTER_ROLES = [
  { id: 'protagonist', name: 'Protagonist', color: '#4a7fb5' },
  { id: 'antagonist', name: 'Antagonist', color: '#b54040' },
  { id: 'supporting', name: 'Supporting', color: '#4a8a5a' },
  { id: 'minor', name: 'Minor', color: '#b88a30' },
  { id: 'other', name: 'Other', color: '#7a7060' },
];

function freshData() {
  return {
    characters: [],
    relationships: [],
    relationshipTypes: [],
    characterRoles: [...DEFAULT_CHARACTER_ROLES],
  };
}

function migrateData(parsed) {
  if (!parsed.relationshipTypes) {
    parsed.relationshipTypes = parsed.labelColors
      ? Object.entries(parsed.labelColors).map(([name, color]) => ({
          id: crypto.randomUUID(), name, color,
        }))
      : [];
  }
  if (!parsed.characterRoles) {
    parsed.characterRoles = [...DEFAULT_CHARACTER_ROLES];
  }
  return parsed;
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshData();
    return migrateData(JSON.parse(raw));
  } catch {
    return freshData();
  }
}

export default function App() {
  const [data, setData] = useState(loadData);
  const [theme, setTheme] = useState(() => localStorage.getItem('character-map-theme') ?? 'dark');
  const [selected, setSelected] = useState(null);
  const [charModal, setCharModal] = useState(null);
  const [relModal, setRelModal] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [hiddenLabels, setHiddenLabels] = useState(new Set());
  const [hiddenRoles, setHiddenRoles] = useState(new Set());
  const [focusCharId, setFocusCharId] = useState(null);

  // ── Saves state ─────────────────────────────────────────────
  const [dirHandle, setDirHandle] = useState(null);
  const [saveFiles, setSaveFiles] = useState([]);
  const [currentSave, setCurrentSave] = useState(null);
  const [showSaves, setShowSaves] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem('character-map-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Derived map: type name → color (for passing to graph/sidebar)
  const labelColorMap = useMemo(
    () => Object.fromEntries(data.relationshipTypes.map(t => [t.name, t.color])),
    [data.relationshipTypes]
  );

  // ── Saves functions ──────────────────────────────────────────
  const refreshSaves = useCallback(async (handle) => {
    const names = [];
    for await (const [name, entry] of handle.entries()) {
      if (entry.kind === 'file' && name.endsWith('.json')) names.push(name);
    }
    names.sort((a, b) => a.localeCompare(b));
    setSaveFiles(names);
  }, []);

  const openFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      setDirHandle(handle);
      await refreshSaves(handle);
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    }
  };

  const loadSave = async (filename) => {
    try {
      const fileHandle = await dirHandle.getFileHandle(filename);
      const file = await fileHandle.getFile();
      const text = await file.text();
      const parsed = migrateData(JSON.parse(text));
      setData(parsed);
      setCurrentSave(filename);
      setSelected(null);
      setFocusCharId(null);
      setHiddenLabels(new Set());
      setHiddenRoles(new Set());
      setShowSaves(false);
    } catch (err) {
      console.error('Failed to load save:', err);
    }
  };

  const saveAs = async (name) => {
    const filename = name.endsWith('.json') ? name : `${name}.json`;
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(data, null, 2));
    await writable.close();
    setCurrentSave(filename);
    await refreshSaves(dirHandle);
  };

  const overwriteSave = async () => {
    if (!currentSave || !dirHandle) return;
    const fileHandle = await dirHandle.getFileHandle(currentSave, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(data, null, 2));
    await writable.close();
  };

  const deleteSave = async (filename) => {
    await dirHandle.removeEntry(filename);
    if (currentSave === filename) setCurrentSave(null);
    await refreshSaves(dirHandle);
  };

  // ── Character CRUD ──────────────────────────────────────────
  const addCharacter = (fields) =>
    setData(d => ({ ...d, characters: [...d.characters, { ...fields, id: crypto.randomUUID() }] }));

  const updateCharacter = (id, fields) =>
    setData(d => ({ ...d, characters: d.characters.map(c => c.id === id ? { ...c, ...fields } : c) }));

  const deleteCharacter = (id) => {
    setData(d => ({
      ...d,
      characters: d.characters.filter(c => c.id !== id),
      relationships: d.relationships.filter(r => r.source !== id && r.target !== id),
    }));
    if (selected?.id === id) setSelected(null);
    if (focusCharId === id) setFocusCharId(null);
  };

  // ── Relationship CRUD ───────────────────────────────────────
  const addRelationship = (fields) =>
    setData(d => ({ ...d, relationships: [...d.relationships, { ...fields, id: crypto.randomUUID() }] }));

  const updateRelationship = (id, fields) =>
    setData(d => ({ ...d, relationships: d.relationships.map(r => r.id === id ? { ...r, ...fields } : r) }));

  const deleteRelationship = (id) => {
    setData(d => ({ ...d, relationships: d.relationships.filter(r => r.id !== id) }));
    if (selected?.id === id) setSelected(null);
  };

  // ── Relationship Type CRUD (Settings) ───────────────────────
  const addRelType = (name, color) =>
    setData(d => ({ ...d, relationshipTypes: [...d.relationshipTypes, { id: crypto.randomUUID(), name, color }] }));

  const updateRelType = (id, updates) =>
    setData(d => ({ ...d, relationshipTypes: d.relationshipTypes.map(t => t.id === id ? { ...t, ...updates } : t) }));

  const deleteRelType = (id) => {
    const type = data.relationshipTypes.find(t => t.id === id);
    setData(d => ({
      ...d,
      relationshipTypes: d.relationshipTypes.filter(t => t.id !== id),
    }));
    if (type) {
      setHiddenLabels(prev => { const next = new Set(prev); next.delete(type.name); return next; });
    }
  };

  // ── Character Role CRUD (Settings) ──────────────────────────
  const addCharRole = (name, color) =>
    setData(d => ({ ...d, characterRoles: [...d.characterRoles, { id: crypto.randomUUID(), name, color }] }));

  const updateCharRole = (id, updates) =>
    setData(d => ({ ...d, characterRoles: d.characterRoles.map(r => r.id === id ? { ...r, ...updates } : r) }));

  const deleteCharRole = (id) => {
    setData(d => ({ ...d, characterRoles: d.characterRoles.filter(r => r.id !== id) }));
    setHiddenRoles(prev => { const next = new Set(prev); next.delete(id); return next; });
  };

  // ── Filters ─────────────────────────────────────────────────
  const toggleLabel = (label) =>
    setHiddenLabels(prev => { const next = new Set(prev); next.has(label) ? next.delete(label) : next.add(label); return next; });

  const toggleRole = (roleId) =>
    setHiddenRoles(prev => { const next = new Set(prev); next.has(roleId) ? next.delete(roleId) : next.add(roleId); return next; });

  const selectedCharacter = selected?.type === 'character'
    ? data.characters.find(c => c.id === selected.id) ?? null : null;
  const selectedRelationship = selected?.type === 'relationship'
    ? data.relationships.find(r => r.id === selected.id) ?? null : null;

  return (
    <div className="app" data-theme={theme}>
      <header className="app-header">
        <span className="app-title">Character Map</span>
        <div className="header-actions">
          {currentSave && (
            <div className="saves-indicator">
              <span className="saves-indicator-name">{currentSave.replace(/\.json$/, '')}</span>
              <button className="btn btn-sm btn-secondary" onClick={overwriteSave}>Save</button>
            </div>
          )}
          <button className="btn btn-ghost" onClick={() => setShowSaves(true)}>
            Saves
          </button>
          <button className="btn btn-primary" onClick={() => setCharModal({ mode: 'add' })}>
            + Character
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setRelModal({ mode: 'add' })}
            disabled={data.characters.length < 2 || data.relationshipTypes.length === 0}
            title={
              data.characters.length < 2 ? 'Add at least 2 characters first'
              : data.relationshipTypes.length === 0 ? 'Add relationship types in Settings first'
              : undefined
            }
          >
            + Relationship
          </button>
          <button className="btn btn-ghost" onClick={() => setShowSettings(true)} title="Settings">
            ⚙
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
            title="Toggle theme"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <div className="app-body">
        <FilterPanel
          relationshipTypes={data.relationshipTypes}
          characterRoles={data.characterRoles}
          characters={data.characters}
          hiddenLabels={hiddenLabels}
          hiddenRoles={hiddenRoles}
          focusCharId={focusCharId}
          onToggleLabel={toggleLabel}
          onToggleRole={toggleRole}
          onFocusChar={setFocusCharId}
        />

        <GraphCanvas
          characters={data.characters}
          relationships={data.relationships}
          characterRoles={data.characterRoles}
          labelColorMap={labelColorMap}
          hiddenLabels={hiddenLabels}
          hiddenRoles={hiddenRoles}
          focusCharId={focusCharId}
          selected={selected}
          theme={theme}
          onSelect={setSelected}
        />

        <Sidebar
          character={selectedCharacter}
          relationship={selectedRelationship}
          characters={data.characters}
          relationships={data.relationships}
          characterRoles={data.characterRoles}
          labelColorMap={labelColorMap}
          onEditCharacter={(c) => setCharModal({ mode: 'edit', character: c })}
          onDeleteCharacter={deleteCharacter}
          onEditRelationship={(r) => setRelModal({ mode: 'edit', relationship: r })}
          onDeleteRelationship={deleteRelationship}
          onClose={() => setSelected(null)}
          onSelectCharacter={(id) => setSelected({ type: 'character', id })}
          onAddRelationshipFrom={(sourceId) => setRelModal({ mode: 'add', defaultSource: sourceId })}
        />
      </div>

      {charModal && (
        <CharacterModal
          mode={charModal.mode}
          character={charModal.character}
          characterRoles={data.characterRoles}
          onSave={(fields) => {
            charModal.mode === 'add' ? addCharacter(fields) : updateCharacter(charModal.character.id, fields);
            setCharModal(null);
          }}
          onClose={() => setCharModal(null)}
        />
      )}

      {relModal && (
        <RelationshipModal
          mode={relModal.mode}
          relationship={relModal.relationship}
          defaultSource={relModal.defaultSource}
          characters={data.characters}
          relationshipTypes={data.relationshipTypes}
          onSave={(fields) => {
            relModal.mode === 'add' ? addRelationship(fields) : updateRelationship(relModal.relationship.id, fields);
            setRelModal(null);
          }}
          onClose={() => setRelModal(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          relationshipTypes={data.relationshipTypes}
          characterRoles={data.characterRoles}
          relationships={data.relationships}
          characters={data.characters}
          onAddRelType={addRelType}
          onUpdateRelType={updateRelType}
          onDeleteRelType={deleteRelType}
          onAddCharRole={addCharRole}
          onUpdateCharRole={updateCharRole}
          onDeleteCharRole={deleteCharRole}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showSaves && (
        <SavesPanel
          dirHandle={dirHandle}
          saveFiles={saveFiles}
          currentSave={currentSave}
          onOpenFolder={openFolder}
          onLoadSave={loadSave}
          onSaveAs={saveAs}
          onDeleteSave={deleteSave}
          onClose={() => setShowSaves(false)}
        />
      )}
    </div>
  );
}
