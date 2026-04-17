import { useState } from 'react';
import './RelationshipModal.css';

const DEFAULT_FIELDS = { source: '', target: '', label: '', description: '' };

export default function RelationshipModal({
  mode,
  relationship,
  defaultSource,
  characters,
  relationshipTypes,
  onSave,
  onClose,
}) {
  const [fields, setFields] = useState(() => ({
    ...DEFAULT_FIELDS,
    label: relationshipTypes[0]?.name ?? '',
    source: defaultSource ?? '',
    ...(relationship ?? {}),
  }));
  const [errors, setErrors] = useState({});

  const set = (key, val) => setFields(f => ({ ...f, [key]: val }));

  const swapSourceTarget = () => {
    setFields(f => ({ ...f, source: f.target, target: f.source }));
  };

  const validate = () => {
    const errs = {};
    if (!fields.source) errs.source = 'Required';
    if (!fields.target) errs.target = 'Required';
    if (fields.source && fields.target && fields.source === fields.target) {
      errs.target = 'Must be different from source';
    }
    if (!fields.label) errs.label = 'Required';
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave(fields);
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{mode === 'add' ? 'Add Relationship' : 'Edit Relationship'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="rel-char-row">
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="rel-source">From (tail)</label>
                <select
                  id="rel-source"
                  value={fields.source}
                  onChange={e => { set('source', e.target.value); setErrors(er => ({ ...er, source: '' })); }}
                >
                  <option value="">Select…</option>
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {errors.source && <span className="field-hint" style={{ color: 'var(--danger)' }}>{errors.source}</span>}
              </div>

              <button type="button" className="swap-btn" onClick={swapSourceTarget} title="Swap">⇄</button>

              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="rel-target">To (head)</label>
                <select
                  id="rel-target"
                  value={fields.target}
                  onChange={e => { set('target', e.target.value); setErrors(er => ({ ...er, target: '' })); }}
                >
                  <option value="">Select…</option>
                  {characters.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {errors.target && <span className="field-hint" style={{ color: 'var(--danger)' }}>{errors.target}</span>}
              </div>
            </div>

            <div className="field hint-row">
              <span className="field-hint">
                Arrow goes from <strong>From</strong> → <strong>To</strong>
              </span>
            </div>

            <div className="field">
              <label htmlFor="rel-label">Relationship Type *</label>
              <select
                id="rel-label"
                value={fields.label}
                onChange={e => { set('label', e.target.value); setErrors(er => ({ ...er, label: '' })); }}
              >
                <option value="">Select…</option>
                {relationshipTypes.map(t => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
              {errors.label && <span className="field-hint" style={{ color: 'var(--danger)' }}>{errors.label}</span>}
            </div>

            <div className="field">
              <label htmlFor="rel-desc">Description</label>
              <textarea
                id="rel-desc"
                value={fields.description}
                onChange={e => set('description', e.target.value)}
                placeholder="Describe the nature of this relationship…"
                rows={4}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {mode === 'add' ? 'Add Relationship' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
