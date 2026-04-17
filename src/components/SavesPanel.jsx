import { useState } from 'react';
import './SavesPanel.css';

export default function SavesPanel({
  dirHandle,
  saveFiles,
  currentSave,
  onOpenFolder,
  onLoadSave,
  onSaveAs,
  onDeleteSave,
  onClose,
}) {
  const [saveAsName, setSaveAsName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveAs = async (e) => {
    e.preventDefault();
    const name = saveAsName.trim();
    if (!name) return;
    setError('');
    setSaving(true);
    try {
      await onSaveAs(name);
      setSaveAsName('');
    } catch (err) {
      setError('Could not save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal saves-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Saves</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body saves-body">
          {/* Folder selector */}
          <div className="saves-folder-row">
            <div className="saves-folder-info">
              {dirHandle
                ? <span className="saves-folder-name">{dirHandle.name}</span>
                : <span className="saves-no-folder">No folder selected</span>
              }
            </div>
            <button className="btn btn-secondary btn-sm" onClick={onOpenFolder}>
              {dirHandle ? 'Change Folder' : 'Select Folder'}
            </button>
          </div>

          {dirHandle && (
            <>
              {/* Save list */}
              <div className="saves-list-section">
                {saveFiles.length === 0 ? (
                  <p className="saves-empty">No saves in this folder yet.</p>
                ) : (
                  <ul className="saves-list">
                    {saveFiles.map(name => (
                      <SaveItem
                        key={name}
                        name={name}
                        isCurrent={name === currentSave}
                        onLoad={() => onLoadSave(name)}
                        onDelete={() => onDeleteSave(name)}
                      />
                    ))}
                  </ul>
                )}
              </div>

              {/* Save As */}
              <form className="saves-as-form" onSubmit={handleSaveAs}>
                <div className="field">
                  <label>Save current state as</label>
                  <div className="saves-as-row">
                    <input
                      type="text"
                      value={saveAsName}
                      onChange={e => setSaveAsName(e.target.value)}
                      placeholder="My Novel"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={!saveAsName.trim() || saving}
                    >
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
                {error && <p className="saves-error">{error}</p>}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SaveItem({ name, isCurrent, onLoad, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const displayName = name.replace(/\.json$/, '');

  if (confirmDelete) {
    return (
      <li className="saves-item saves-item--confirm">
        <span className="saves-item-confirm-msg">Delete "{displayName}"?</span>
        <div className="saves-item-actions">
          <button className="btn btn-danger btn-sm" onClick={onDelete}>Delete</button>
          <button className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
        </div>
      </li>
    );
  }

  return (
    <li className={`saves-item${isCurrent ? ' saves-item--current' : ''}`}>
      <span className="saves-item-name">{displayName}</span>
      <div className="saves-item-actions">
        <button className="btn btn-secondary btn-sm" onClick={onLoad}>Load</button>
        <button
          className="saves-item-delete"
          onClick={() => setConfirmDelete(true)}
          title="Delete"
        >
          ✕
        </button>
      </div>
    </li>
  );
}
