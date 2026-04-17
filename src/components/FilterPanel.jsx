import { useState } from 'react';
import './FilterPanel.css';

export default function FilterPanel({
  relationshipTypes,
  characterRoles,
  characters,
  hiddenLabels,
  hiddenRoles,
  focusCharId,
  onToggleLabel,
  onToggleRole,
  onFocusChar,
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`filter-panel ${collapsed ? 'filter-panel--collapsed' : ''}`}>
      <div className="filter-panel-header">
        {!collapsed && <span className="filter-panel-title">Filters</span>}
        <button
          className="filter-toggle-btn"
          onClick={() => setCollapsed(c => !c)}
          title={collapsed ? 'Expand filters' : 'Collapse filters'}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {!collapsed && (
        <div className="filter-panel-body">
          <div className="filter-section">
            <span className="filter-section-title">Relationship Types</span>
            {relationshipTypes.length === 0 ? (
              <p className="filter-empty">No types yet.</p>
            ) : (
              <ul className="filter-list">
                {relationshipTypes.map(type => (
                  <li
                    key={type.id}
                    className={`filter-item ${hiddenLabels.has(type.name) ? 'filter-item--hidden' : ''}`}
                  >
                    <span className="filter-color-dot" style={{ background: type.color }} />
                    <span className="filter-label">{type.name}</span>
                    <button
                      className="filter-visibility-btn"
                      onClick={() => onToggleLabel(type.name)}
                      title={hiddenLabels.has(type.name) ? 'Show' : 'Hide'}
                    >
                      {hiddenLabels.has(type.name) ? '○' : '●'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="filter-section">
            <span className="filter-section-title">Character Roles</span>
            {characterRoles.length === 0 ? (
              <p className="filter-empty">No roles yet.</p>
            ) : (
              <ul className="filter-list">
                {characterRoles.map(role => (
                  <li
                    key={role.id}
                    className={`filter-item ${hiddenRoles.has(role.id) ? 'filter-item--hidden' : ''}`}
                  >
                    <span className="filter-color-dot" style={{ background: role.color }} />
                    <span className="filter-label">{role.name}</span>
                    <button
                      className="filter-visibility-btn"
                      onClick={() => onToggleRole(role.id)}
                      title={hiddenRoles.has(role.id) ? 'Show' : 'Hide'}
                    >
                      {hiddenRoles.has(role.id) ? '○' : '●'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="filter-section">
            <span className="filter-section-title">Focus</span>
            <select
              className="filter-focus-select"
              value={focusCharId ?? ''}
              onChange={e => onFocusChar(e.target.value || null)}
            >
              <option value="">All characters</option>
              {characters.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </aside>
  );
}
