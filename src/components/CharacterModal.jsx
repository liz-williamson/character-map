import { useState } from 'react';

const DEFAULT_FIELDS = { name: '', description: '', role: 'other', notes: '' };

export default function CharacterModal({ mode, character, characterRoles, onSave, onClose }) {
  const [fields, setFields] = useState(() => ({
    ...DEFAULT_FIELDS,
    ...(character ?? {}),
  }));
  const [error, setError] = useState('');

  const set = (key, val) => setFields(f => ({ ...f, [key]: val }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fields.name.trim()) {
      setError('Name is required.');
      return;
    }
    onSave({ ...fields, name: fields.name.trim() });
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{mode === 'add' ? 'Add Character' : 'Edit Character'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-row">
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="char-name">Name *</label>
                <input
                  id="char-name"
                  type="text"
                  value={fields.name}
                  onChange={e => { set('name', e.target.value); setError(''); }}
                  placeholder="Character name"
                  autoFocus
                />
                {error && <span className="field-hint" style={{ color: 'var(--danger)' }}>{error}</span>}
              </div>
            </div>

            <div className="field">
              <label htmlFor="char-role">Role</label>
              <select id="char-role" value={fields.role} onChange={e => set('role', e.target.value)}>
                {characterRoles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="char-desc">Short Description</label>
              <textarea
                id="char-desc"
                value={fields.description}
                onChange={e => set('description', e.target.value)}
                placeholder="Brief description shown in the sidebar…"
                rows={3}
              />
            </div>

            <div className="field">
              <label htmlFor="char-notes">Notes</label>
              <textarea
                id="char-notes"
                value={fields.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Longer notes, backstory, etc…"
                rows={4}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {mode === 'add' ? 'Add Character' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
