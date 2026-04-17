import './Sidebar.css';

export default function Sidebar({
  character,
  relationship,
  characters,
  relationships,
  characterRoles,
  labelColorMap,
  onEditCharacter,
  onDeleteCharacter,
  onEditRelationship,
  onDeleteRelationship,
  onClose,
  onSelectCharacter,
  onAddRelationshipFrom,
}) {
  const isOpen = character !== null || relationship !== null;

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
      {character && (
        <CharacterPanel
          character={character}
          characters={characters}
          relationships={relationships}
          characterRoles={characterRoles}
          labelColorMap={labelColorMap}
          onEdit={() => onEditCharacter(character)}
          onDelete={() => onDeleteCharacter(character.id)}
          onClose={onClose}
          onSelectCharacter={onSelectCharacter}
          onAddRelationship={() => onAddRelationshipFrom(character.id)}
        />
      )}
      {relationship && (
        <RelationshipPanel
          relationship={relationship}
          characters={characters}
          labelColorMap={labelColorMap}
          onEdit={() => onEditRelationship(relationship)}
          onDelete={() => onDeleteRelationship(relationship.id)}
          onClose={onClose}
          onSelectCharacter={onSelectCharacter}
        />
      )}
    </aside>
  );
}

function CharacterPanel({
  character,
  characters,
  relationships,
  characterRoles,
  labelColorMap,
  onEdit,
  onDelete,
  onClose,
  onSelectCharacter,
  onAddRelationship,
}) {
  const outgoing = relationships.filter(r => r.source === character.id);
  const incoming = relationships.filter(r => r.target === character.id);
  const role = characterRoles.find(r => r.id === character.role);

  const charName = (id) => characters.find(c => c.id === id)?.name ?? '(unknown)';

  return (
    <div className="sidebar-panel">
      <div className="sidebar-header">
        <div className="sidebar-title-row">
          <h2 className="sidebar-title">{character.name}</h2>
          {role && (
            <span
              className="role-badge"
              style={{ background: role.color + '28', color: role.color, border: `1px solid ${role.color}55` }}
            >
              {role.name}
            </span>
          )}
        </div>
        <button className="sidebar-close" onClick={onClose}>✕</button>
      </div>

      <div className="sidebar-body">
        {character.description && (
          <section className="sidebar-section">
            <p className="sidebar-description">{character.description}</p>
          </section>
        )}

        {character.notes && (
          <section className="sidebar-section">
            <h3 className="sidebar-section-title">Notes</h3>
            <p className="sidebar-notes">{character.notes}</p>
          </section>
        )}

        {outgoing.length > 0 && (
          <section className="sidebar-section">
            <h3 className="sidebar-section-title">
              {character.name} thinks of…
            </h3>
            <ul className="rel-list">
              {outgoing.map(r => (
                <RelItem
                  key={r.id}
                  label={r.label}
                  charName={charName(r.target)}
                  charId={r.target}
                  color={labelColorMap[r.label]}
                  direction="outgoing"
                  onSelectChar={onSelectCharacter}
                />
              ))}
            </ul>
          </section>
        )}

        {incoming.length > 0 && (
          <section className="sidebar-section">
            <h3 className="sidebar-section-title">
              Others think of {character.name}…
            </h3>
            <ul className="rel-list">
              {incoming.map(r => (
                <RelItem
                  key={r.id}
                  label={r.label}
                  charName={charName(r.source)}
                  charId={r.source}
                  color={labelColorMap[r.label]}
                  direction="incoming"
                  onSelectChar={onSelectCharacter}
                />
              ))}
            </ul>
          </section>
        )}

        {outgoing.length === 0 && incoming.length === 0 && (
          <p className="sidebar-empty">No relationships yet.</p>
        )}
      </div>

      <div className="sidebar-footer">
        <button className="btn btn-sm btn-secondary" onClick={onAddRelationship}>
          + Relationship
        </button>
        <button className="btn btn-sm btn-secondary" onClick={onEdit}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
}

function RelItem({ label, charName, charId, color, direction, onSelectChar }) {
  return (
    <li className="rel-item">
      <span className="rel-dot" style={{ background: color ?? '#888' }} />
      <span className="rel-label">{label}</span>
      <span className="rel-arrow">{direction === 'outgoing' ? '→' : '←'}</span>
      <button className="rel-char-link" onClick={() => onSelectChar(charId)}>
        {charName}
      </button>
    </li>
  );
}

function RelationshipPanel({
  relationship,
  characters,
  labelColorMap,
  onEdit,
  onDelete,
  onClose,
  onSelectCharacter,
}) {
  const source = characters.find(c => c.id === relationship.source);
  const target = characters.find(c => c.id === relationship.target);
  const color = labelColorMap[relationship.label] ?? '#888';

  return (
    <div className="sidebar-panel">
      <div className="sidebar-header">
        <h2 className="sidebar-title">Relationship</h2>
        <button className="sidebar-close" onClick={onClose}>✕</button>
      </div>

      <div className="sidebar-body">
        <section className="sidebar-section">
          <div className="rel-flow">
            <button
              className="rel-flow-char"
              onClick={() => source && onSelectCharacter(source.id)}
            >
              {source?.name ?? '(deleted)'}
            </button>
            <div className="rel-flow-edge">
              <span className="rel-flow-label" style={{ color }}>
                {relationship.label}
              </span>
              <svg width="40" height="16" viewBox="0 0 40 16">
                <defs>
                  <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                    <path d="M0,0 L6,3 L0,6 Z" fill={color} />
                  </marker>
                </defs>
                <line x1="2" y1="8" x2="34" y2="8" stroke={color} strokeWidth="2" markerEnd="url(#arr)" />
              </svg>
            </div>
            <button
              className="rel-flow-char"
              onClick={() => target && onSelectCharacter(target.id)}
            >
              {target?.name ?? '(deleted)'}
            </button>
          </div>
        </section>

        {relationship.description && (
          <section className="sidebar-section">
            <h3 className="sidebar-section-title">Description</h3>
            <p className="sidebar-description">{relationship.description}</p>
          </section>
        )}

        {!relationship.description && (
          <p className="sidebar-empty">No description. Click Edit to add one.</p>
        )}
      </div>

      <div className="sidebar-footer">
        <button className="btn btn-sm btn-secondary" onClick={onEdit}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
}
