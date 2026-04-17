import { useState } from 'react';
import './SettingsModal.css';

export default function SettingsModal({
  relationshipTypes,
  characterRoles,
  relationships,
  characters,
  onAddRelType,
  onUpdateRelType,
  onDeleteRelType,
  onAddCharRole,
  onUpdateCharRole,
  onDeleteCharRole,
  onClose,
}) {
  const [tab, setTab] = useState('reltypes');

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal settings-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="settings-tabs">
          <button
            className={`settings-tab ${tab === 'reltypes' ? 'settings-tab--active' : ''}`}
            onClick={() => setTab('reltypes')}
          >
            Relationship Types
          </button>
          <button
            className={`settings-tab ${tab === 'roles' ? 'settings-tab--active' : ''}`}
            onClick={() => setTab('roles')}
          >
            Character Roles
          </button>
        </div>

        <div className="modal-body settings-body">
          {tab === 'reltypes' && (
            <TypeEditor
              items={relationshipTypes}
              entityName="relationship type"
              getUsageCount={(item) => relationships.filter(r => r.label === item.name).length}
              usageLabel="relationship"
              onAdd={onAddRelType}
              onUpdate={onUpdateRelType}
              onDelete={onDeleteRelType}
            />
          )}
          {tab === 'roles' && (
            <TypeEditor
              items={characterRoles}
              entityName="role"
              getUsageCount={(item) => characters.filter(c => c.role === item.id).length}
              usageLabel="character"
              onAdd={onAddCharRole}
              onUpdate={onUpdateCharRole}
              onDelete={onDeleteCharRole}
            />
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

function TypeEditor({ items, entityName, getUsageCount, usageLabel, onAdd, onUpdate, onDelete }) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#888888');
  const [addError, setAddError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null); // id of item pending delete

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) { setAddError('Name is required.'); return; }
    if (items.some(i => i.name.toLowerCase() === trimmed.toLowerCase())) {
      setAddError('That name already exists.');
      return;
    }
    onAdd(trimmed, newColor);
    setNewName('');
    setNewColor('#888888');
    setAddError('');
  };

  const handleDeleteClick = (id) => {
    const count = getUsageCount(items.find(i => i.id === id));
    if (count > 0) {
      setDeleteConfirm(id);
    } else {
      onDelete(id);
    }
  };

  return (
    <div className="type-editor">
      {items.length === 0 && (
        <p className="type-editor-empty">No {entityName}s yet. Add one below.</p>
      )}

      <ul className="type-list">
        {items.map(item => (
          <TypeItem
            key={item.id}
            item={item}
            usageCount={getUsageCount(item)}
            usageLabel={usageLabel}
            onColorChange={(color) => onUpdate(item.id, { color })}
            onNameChange={(name) => onUpdate(item.id, { name })}
            onDelete={() => handleDeleteClick(item.id)}
            confirmDelete={deleteConfirm === item.id}
            onConfirmDelete={() => { onDelete(item.id); setDeleteConfirm(null); }}
            onCancelDelete={() => setDeleteConfirm(null)}
          />
        ))}
      </ul>

      <form className="type-add-form" onSubmit={handleAdd}>
        <h3 className="type-add-title">Add {entityName}</h3>
        <div className="type-add-row">
          <input
            type="color"
            className="type-color-input"
            value={newColor}
            onChange={e => setNewColor(e.target.value)}
            title="Pick a color"
          />
          <input
            type="text"
            className="type-name-input"
            value={newName}
            onChange={e => { setNewName(e.target.value); setAddError(''); }}
            placeholder={`${entityName.charAt(0).toUpperCase() + entityName.slice(1)} name…`}
          />
          <button type="submit" className="btn btn-primary btn-sm">Add</button>
        </div>
        {addError && <p className="type-add-error">{addError}</p>}
      </form>
    </div>
  );
}

function TypeItem({
  item,
  usageCount,
  usageLabel,
  onColorChange,
  onNameChange,
  onDelete,
  confirmDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  const [editingName, setEditingName] = useState(item.name);

  const handleNameBlur = () => {
    const trimmed = editingName.trim();
    if (trimmed && trimmed !== item.name) onNameChange(trimmed);
    else setEditingName(item.name); // revert if empty
  };

  if (confirmDelete) {
    return (
      <li className="type-item type-item--confirm">
        <span className="type-item-confirm-msg">
          Delete <strong>{item.name}</strong>? It's used by {usageCount} {usageLabel}{usageCount !== 1 ? 's' : ''}.
        </span>
        <div className="type-item-confirm-actions">
          <button className="btn btn-sm btn-danger" onClick={onConfirmDelete}>Delete</button>
          <button className="btn btn-sm btn-secondary" onClick={onCancelDelete}>Cancel</button>
        </div>
      </li>
    );
  }

  return (
    <li className="type-item">
      <input
        type="color"
        className="type-color-input"
        value={item.color}
        onChange={e => onColorChange(e.target.value)}
        title="Change color"
      />
      <input
        type="text"
        className="type-name-input type-name-editable"
        value={editingName}
        onChange={e => setEditingName(e.target.value)}
        onBlur={handleNameBlur}
        onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { setEditingName(item.name); e.target.blur(); } }}
      />
      {usageCount > 0 && (
        <span className="type-usage">{usageCount} {usageLabel}{usageCount !== 1 ? 's' : ''}</span>
      )}
      <button className="type-delete-btn" onClick={onDelete} title="Delete">✕</button>
    </li>
  );
}
