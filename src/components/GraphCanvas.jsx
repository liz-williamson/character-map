import { useEffect, useRef, useCallback } from 'react';
import cytoscape from 'cytoscape';
import './GraphCanvas.css';

// Build cytoscape style based on current theme
function buildStyle(theme) {
  const isDark = theme === 'dark';
  return [
    {
      selector: 'node',
      style: {
        'background-color': isDark ? '#252010' : '#ece4d0',
        'border-width': 2,
        'border-color': 'data(roleColor)',
        'label': 'data(label)',
        'color': isDark ? '#ede3cc' : '#180e04',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': '13px',
        'font-weight': '600',
        'font-family': '"DM Sans", -apple-system, sans-serif',
        'shape': 'roundrectangle',
        'padding': '14px',
        'width': 'label',
        'height': 'label',
        'text-wrap': 'wrap',
        'text-max-width': '120px',
        'transition-property': 'background-color, border-color, opacity',
        'transition-duration': '0.2s',
      },
    },
    {
      selector: 'node:selected',
      style: {
        'background-color': isDark ? '#2a1010' : '#f5dede',
        'border-color': isDark ? '#c94040' : '#b83030',
        'border-width': 3,
      },
    },
    {
      selector: 'node.dimmed',
      style: { 'opacity': 0.2 },
    },
    {
      selector: 'node.role-hidden',
      style: { 'display': 'none' },
    },
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': 'data(color)',
        'target-arrow-color': 'data(color)',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier',
        'arrow-scale': 1.2,
        'label': '',
        'transition-property': 'line-color, target-arrow-color, opacity',
        'transition-duration': '0.15s',
      },
    },
    {
      selector: 'edge.hovered',
      style: {
        'label': 'data(label)',
        'font-size': '11px',
        'font-family': '"DM Sans", -apple-system, sans-serif',
        'color': isDark ? '#ddd0b8' : '#2c2218',
        'text-background-opacity': 1,
        'text-background-color': isDark ? '#1f1c16' : '#faf5ea',
        'text-background-padding': '4px',
        'text-border-opacity': 1,
        'text-border-width': 1,
        'text-border-color': isDark ? '#33302a' : '#c8b898',
        'width': 2.5,
      },
    },
    {
      selector: 'edge:selected',
      style: {
        'label': 'data(label)',
        'font-size': '11px',
        'font-family': '"DM Sans", -apple-system, sans-serif',
        'color': isDark ? '#ede3cc' : '#180e04',
        'text-background-opacity': 1,
        'text-background-color': isDark ? '#1f1c16' : '#faf5ea',
        'text-background-padding': '4px',
        'text-border-opacity': 1,
        'text-border-width': 1,
        'text-border-color': isDark ? '#33302a' : '#c8b898',
        'width': 3,
      },
    },
    {
      selector: 'edge.dimmed',
      style: { 'opacity': 0.08 },
    },
    {
      selector: 'edge.label-hidden',
      style: { 'opacity': 0.12 },
    },
    {
      selector: 'edge.role-hidden',
      style: { 'display': 'none' },
    },
  ];
}

const LAYOUT_OPTIONS = {
  name: 'cose',
  animate: true,
  animationDuration: 600,
  animationEasing: 'ease-out',
  randomize: false,
  nodeRepulsion: () => 8000,
  nodeOverlap: 20,
  idealEdgeLength: () => 120,
  edgeElasticity: () => 100,
  nestingFactor: 5,
  gravity: 0.25,
  numIter: 1000,
  initialTemp: 200,
  coolingFactor: 0.95,
  minTemp: 1.0,
  fit: true,
  padding: 60,
};

export default function GraphCanvas({
  characters,
  relationships,
  characterRoles,
  labelColorMap,
  hiddenLabels,
  hiddenRoles,
  focusCharId,
  selected,
  theme,
  onSelect,
}) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const prevNodeCountRef = useRef(0);

  // Initialize Cytoscape once
  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      container: containerRef.current,
      style: buildStyle(theme),
      layout: { name: 'preset' },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      minZoom: 0.2,
      maxZoom: 3,
      wheelSensitivity: 0.2,
    });

    cyRef.current = cy;
    prevNodeCountRef.current = 0; // reset so layout always runs on first sync after mount

    cy.on('tap', 'node', (e) => {
      onSelect({ type: 'character', id: e.target.id() });
    });

    cy.on('tap', 'edge', (e) => {
      onSelect({ type: 'relationship', id: e.target.id() });
    });

    cy.on('tap', (e) => {
      if (e.target === cy) onSelect(null);
    });

    cy.on('mouseover', 'edge', (e) => {
      e.target.addClass('hovered');
    });
    cy.on('mouseout', 'edge', (e) => {
      e.target.removeClass('hovered');
    });

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-apply style when theme changes
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.style(buildStyle(theme));
  }, [theme]);

  // Sync elements (characters / relationships) to Cytoscape
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const prevCount = prevNodeCountRef.current;
    const nextCount = characters.length;

    // ---- Nodes ----
    const charIds = new Set(characters.map(c => c.id));

    cy.nodes().forEach(n => {
      if (!charIds.has(n.id())) n.remove();
    });

    characters.forEach(char => {
      const roleColor = characterRoles.find(r => r.id === char.role)?.color ?? '#5c7cfa';
      const existing = cy.getElementById(char.id);
      if (existing.length === 0) {
        const pos = {
          x: 400 + (Math.random() - 0.5) * 200,
          y: 300 + (Math.random() - 0.5) * 200,
        };
        cy.add({
          group: 'nodes',
          data: { id: char.id, label: char.name, role: char.role, roleColor },
          position: pos,
        });
      } else {
        existing.data('label', char.name);
        existing.data('role', char.role);
        existing.data('roleColor', roleColor);
      }
    });

    // ---- Edges ----
    const relIds = new Set(relationships.map(r => r.id));

    cy.edges().forEach(e => {
      if (!relIds.has(e.id())) e.remove();
    });

    relationships.forEach(rel => {
      const color = labelColorMap[rel.label] ?? '#888';
      const existing = cy.getElementById(rel.id);
      if (existing.length === 0) {
        if (cy.getElementById(rel.source).length && cy.getElementById(rel.target).length) {
          cy.add({
            group: 'edges',
            data: { id: rel.id, source: rel.source, target: rel.target, label: rel.label, color },
          });
        }
      } else {
        existing.data('label', rel.label);
        existing.data('color', color);
      }
    });

    // ---- Layout ----
    if (nextCount > 0 && nextCount !== prevCount) {
      const isFirst = prevCount === 0;
      cy.layout({ ...LAYOUT_OPTIONS, randomize: isFirst }).run();
      prevNodeCountRef.current = nextCount;
    }

    applyHiddenLabels(cy, hiddenLabels);
    applyHiddenRoles(cy, hiddenRoles);
    applyFocus(cy, focusCharId);
  }, [characters, relationships, labelColorMap, characterRoles]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync hidden labels
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    applyHiddenLabels(cy, hiddenLabels);
  }, [hiddenLabels]);

  // Sync hidden roles
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    applyHiddenRoles(cy, hiddenRoles);
  }, [hiddenRoles]);

  // Sync focus character
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    applyFocus(cy, focusCharId);
  }, [focusCharId]);

  // Sync selected element
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.elements().unselect();
    if (selected?.id) {
      cy.getElementById(selected.id).select();
    }
  }, [selected]);

  const handleFit = () => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.fit(cy.elements(':visible'), 60);
  };

  return (
    <div className="graph-canvas-wrapper">
      <div ref={containerRef} className="graph-canvas" />
      {characters.length === 0 && (
        <div className="graph-empty">
          <div className="graph-empty-ornament" />
          <p className="graph-empty-title">Your story begins here.</p>
          <p>Click <strong>+ Character</strong> to introduce your first character.</p>
        </div>
      )}
      {characters.length > 0 && (
        <button className="graph-fit-btn" onClick={handleFit} title="Fit to screen">⊡</button>
      )}
    </div>
  );
}

function applyHiddenLabels(cy, hiddenLabels) {
  cy.edges().forEach(edge => {
    const label = edge.data('label');
    if (hiddenLabels.has(label)) {
      edge.addClass('label-hidden');
      edge.removeClass('hovered');
    } else {
      edge.removeClass('label-hidden');
    }
  });
}

function applyHiddenRoles(cy, hiddenRoles) {
  cy.nodes().forEach(n => {
    if (hiddenRoles.has(n.data('role'))) {
      n.addClass('role-hidden');
    } else {
      n.removeClass('role-hidden');
    }
  });
  cy.edges().forEach(e => {
    const srcRole = cy.getElementById(e.data('source')).data('role');
    const tgtRole = cy.getElementById(e.data('target')).data('role');
    if (hiddenRoles.has(srcRole) || hiddenRoles.has(tgtRole)) {
      e.addClass('role-hidden');
    } else {
      e.removeClass('role-hidden');
    }
  });
}

function applyFocus(cy, focusCharId) {
  if (!focusCharId) {
    cy.elements().removeClass('dimmed');
    return;
  }
  const focused = cy.getElementById(focusCharId);
  const neighborhood = focused.closedNeighborhood();
  cy.elements().addClass('dimmed');
  neighborhood.removeClass('dimmed');
}
