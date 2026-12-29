'use client';

// Cytoscape integration for the 1:1 concept-map replica. Lazy-loaded by
// ConceptMapCanvas (CLAUDE.md: no next/dynamic({ ssr:false }) on Next 16).
// Uses the original concept_map.js stylesheet (round-rect nodes coloured by
// era, dashed/dotted cross-era & custom variants, labelled bezier edges) and
// reports node/edge taps (with rendered positions) up to React, which drives
// the context menu / edge-label popup.

import { useEffect, useMemo, useRef } from 'react';
import cytoscape, {
  type Core,
  type ElementDefinition,
  type EventObject,
} from 'cytoscape';

import { prefersReducedMotion } from '@/lib/motion';
import type { ConceptMapGraph } from '@/types/laHistory';

export type CyApi = {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  layout: () => void;
  /** The free place for a new node nearest the middle of what's on screen. */
  freeSpot: () => { x: number; y: number };
  selected: () => { id: string; kind: 'node' | 'edge' } | null;
};

type Props = {
  graph: ConceptMapGraph;
  locked: boolean;
  pendingSourceId: string | null;
  accentColor: string;
  isDark: boolean;
  /** Text at 12px instead of 11: phones and tablets don't shrink the page's 75%. */
  largeType: boolean;
  /** Room the tools take along the bottom of the canvas, in pixels. */
  toolRoom: number;
  onNodeTap: (id: string, pos: { x: number; y: number }) => void;
  onEdgeTap: (id: string, pos: { x: number; y: number }) => void;
  onBackgroundTap: () => void;
  onCommitPositions: (elements: ElementDefinition[]) => void;
  onApiReady: (api: CyApi | null) => void;
};

function shortLabelFor(s: string): string {
  return s.length > 22 ? `${s.slice(0, 21)}…` : s;
}

function buildStylesheet(
  accentColor: string,
  isDark: boolean,
  largeType: boolean,
): cytoscape.StylesheetJson {
  const edgeColor = isDark ? '#6b5d48' : '#c4a97a';
  const edgeLabelBg = isDark ? '#1e1a14' : '#fdf8f0';
  const edgeLabelColor = isDark ? '#c8b898' : '#5a4232';
  return [
    {
      selector: 'node',
      style: {
        'background-color': 'data(color)',
        'background-opacity': 0.92,
        label: 'data(shortLabel)',
        color: '#fff',
        'text-wrap': 'wrap',
        'text-max-width': largeType ? '108px' : '96px',
        'font-size': largeType ? '13px' : '11.5px',
        'font-weight': 600,
        'font-family': 'var(--lah-font-sans), DM Sans, system-ui, sans-serif',
        width: 'label',
        height: 'label',
        padding: '11px 14px',
        shape: 'roundrectangle',
        'text-valign': 'center',
        'text-halign': 'center',
        'border-width': 2,
        'border-color': 'data(borderColor)',
        'border-opacity': 0.6,
        'min-width': '70px',
        'min-height': '38px',
        'text-outline-width': 0,
        'overlay-opacity': 0,
      },
    },
    {
      selector: 'node[?cross_era]',
      style: {
        'border-style': 'dashed',
        'border-color': '#a09070',
        'border-opacity': 0.7,
        'background-opacity': 0.72,
      },
    },
    {
      selector: 'node[?custom]',
      style: {
        'border-style': 'dotted',
        'border-width': 2.5,
        'border-color': '#a070d0',
        'border-opacity': 0.9,
        'background-color': '#7c4daf',
      },
    },
    {
      selector: 'node.selected-source',
      style: {
        'border-color': '#f0c040',
        'border-width': 3,
        'border-opacity': 1,
      },
    },
    {
      selector: 'node:selected',
      style: {
        'border-color': '#b8731a',
        'border-width': 3,
        'border-opacity': 1,
      },
    },
    {
      selector: 'edge',
      style: {
        width: 2.5,
        'line-color': edgeColor,
        'target-arrow-color': edgeColor,
        'target-arrow-shape': 'triangle',
        'arrow-scale': 1.1,
        'curve-style': 'bezier',
        label: 'data(label)',
        'font-size': largeType ? '12.5px' : '10.5px',
        'font-weight': 500,
        'font-family': 'var(--lah-font-sans), DM Sans, system-ui, sans-serif',
        color: edgeLabelColor,
        'text-background-color': edgeLabelBg,
        'text-background-opacity': 1,
        'text-background-padding': '4px',
        'text-background-shape': 'roundrectangle',
        'text-border-opacity': 0,
        'text-rotation': 'autorotate',
        'overlay-opacity': 0,
      },
    },
    {
      selector: 'edge[?cross_era]',
      style: {
        'line-style': 'dashed',
        'line-dash-pattern': [8, 4],
        'line-color': isDark ? '#5a4e3c' : '#b0a080',
        'target-arrow-color': isDark ? '#5a4e3c' : '#b0a080',
      },
    },
    {
      selector: 'edge:selected',
      style: {
        'line-color': '#b8731a',
        'target-arrow-color': '#b8731a',
        width: 3,
      },
    },
  ];
}

/** About the size of a node with a two-line name. */
const NODE = { w: 120, h: 54 };
/** Room to leave around a new node: enough to read a connection's label, or less if it's crowded. */
const GAPS = [64, 36, 14];

/** Somewhere on screen for a new node, as near the middle as it can be without touching another. */
function freeSpot(cy: Core, below: number): { x: number; y: number } {
  const seen = cy.extent();
  const bottom = seen.y2 - below / cy.zoom();
  const middle = { x: (seen.x1 + seen.x2) / 2, y: (seen.y1 + bottom) / 2 };
  const taken = cy.nodes().map((n) => n.boundingBox());
  const isFree = (x: number, y: number, gap: number) =>
    taken.every(
      (b) =>
        x + NODE.w / 2 + gap < b.x1 ||
        x - NODE.w / 2 - gap > b.x2 ||
        y + NODE.h / 2 + gap < b.y1 ||
        y - NODE.h / 2 - gap > b.y2,
    );
  const onScreen = (x: number, y: number) =>
    x - NODE.w / 2 > seen.x1 + 8 &&
    x + NODE.w / 2 < seen.x2 - 8 &&
    y - NODE.h / 2 > seen.y1 + 8 &&
    y + NODE.h / 2 < bottom - 8;
  /** Looks around the middle in wider and wider circles. */
  const search = (gap: number, anywhere: boolean) => {
    for (let ring = 0; ring < 40; ring += 1) {
      const tries = Math.max(1, ring * 6);
      for (let i = 0; i < tries; i += 1) {
        const angle = Math.PI / 2 + (i / tries) * Math.PI * 2;
        const x = middle.x + Math.cos(angle) * ring * 24;
        const y = middle.y + Math.sin(angle) * ring * 24;
        if (isFree(x, y, gap) && (anywhere || onScreen(x, y))) return { x, y };
      }
    }
    return null;
  };
  for (const gap of GAPS) {
    const spot = search(gap, false);
    if (spot) return spot;
  }
  return search(GAPS[0]!, true) ?? middle;
}

/** Shows the whole map, clear of the tools that stand along the bottom of a small screen. */
function fitAll(cy: Core, pad: number, below: number) {
  if (below === 0) {
    cy.fit(undefined, pad);
    return;
  }
  const b = cy.elements().boundingBox();
  const w = cy.width() - pad * 2;
  const h = cy.height() - pad * 2 - below;
  if (b.w === 0 || b.h === 0 || w <= 0 || h <= 0) return;
  const zoom = Math.max(cy.minZoom(), Math.min(cy.maxZoom(), w / b.w, h / b.h));
  cy.viewport({
    zoom,
    pan: {
      x: pad + w / 2 - (zoom * (b.x1 + b.x2)) / 2,
      y: pad + h / 2 - (zoom * (b.y1 + b.y2)) / 2,
    },
  });
}

const ARRANGE = {
  name: 'cose',
  idealEdgeLength: () => 130,
  nodeRepulsion: () => 9000,
};

type Box = { id: string; x: number; y: number; w: number; h: number };
type Area = { x1: number; y1: number; x2: number; y2: number };

/** Nudges overlapping nodes apart inside `area`. False if they can't all fit. */
function pushApart(boxes: Box[], area: Area): boolean {
  const gap = 14;
  for (let turn = 0; turn < 300; turn += 1) {
    let moved = false;
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        const overX = (a.w + b.w) / 2 + gap - Math.abs(b.x - a.x);
        const overY = (a.h + b.h) / 2 + gap - Math.abs(b.y - a.y);
        if (overX <= 0.5 || overY <= 0.5) continue;
        moved = true;
        const axis = overX < overY ? 'x' : 'y';
        const push = (Math.min(overX, overY) / 2) * (b[axis] >= a[axis] ? 1 : -1);
        a[axis] -= push;
        b[axis] += push;
      }
    });
    for (const b of boxes) {
      b.x = Math.min(area.x2 - b.w / 2, Math.max(area.x1 + b.w / 2, b.x));
      b.y = Math.min(area.y2 - b.h / 2, Math.max(area.y1 + b.h / 2, b.y));
    }
    if (!moved) return true;
  }
  return false;
}

/**
 * Auto-arrange for a phone. Left to itself the layout takes a square, which a phone
 * can only show with the text shrunk. This one takes the shape of the canvas, and
 * grows past it only when the nodes can't all stand apart in there.
 */
function arrangeToFit(cy: Core, below: number, onDone: () => void) {
  const nodes = cy.nodes();
  if (nodes.length === 0) return;
  const pad = 14;
  const room = { w: cy.width() - pad * 2, h: cy.height() - below - pad * 2 };
  if (room.w <= NODE.w || room.h <= NODE.h) return;

  const before = new Map(nodes.map((n) => [n.id(), { ...n.position() }]));
  cy.layout({
    ...ARRANGE,
    animate: false,
    fit: false,
    boundingBox: {
      x1: NODE.w / 2,
      y1: NODE.h / 2,
      w: room.w - NODE.w,
      h: room.h - NODE.h,
    },
  } as cytoscape.LayoutOptions).run();
  const boxes: Box[] = nodes.map((n) => ({
    id: n.id(),
    ...n.position(),
    w: n.outerWidth(),
    h: n.outerHeight(),
  }));

  let grown = 1;
  while (
    !pushApart(boxes, { x1: 0, y1: 0, x2: room.w * grown, y2: room.h * grown }) &&
    grown < 3
  ) {
    grown *= 1.12;
  }

  const x1 = Math.min(...boxes.map((b) => b.x - b.w / 2));
  const x2 = Math.max(...boxes.map((b) => b.x + b.w / 2));
  const y1 = Math.min(...boxes.map((b) => b.y - b.h / 2));
  const y2 = Math.max(...boxes.map((b) => b.y + b.h / 2));
  const zoom = Math.max(cy.minZoom(), Math.min(1, room.w / (x2 - x1), room.h / (y2 - y1)));
  const pan = {
    x: pad + room.w / 2 - (zoom * (x1 + x2)) / 2,
    y: pad + room.h / 2 - (zoom * (y1 + y2)) / 2,
  };

  const after = new Map(boxes.map((b) => [b.id, { x: b.x, y: b.y }]));
  if (!prefersReducedMotion()) nodes.positions((n) => before.get(n.id())!);
  cy.layout({
    name: 'preset',
    positions: (n: cytoscape.NodeSingular) => after.get(n.id())!,
    zoom,
    pan,
    fit: false,
    animate: !prefersReducedMotion(),
    animationDuration: 450,
    animationEasing: 'ease-out-cubic',
    stop: () => {
      if (!cy.destroyed()) onDone();
    },
  } as cytoscape.LayoutOptions).run();
}

/** A saved map can have been drawn on a bigger screen: if any of it is out of sight, fit it all. */
function showSavedMap(cy: Core, below: number) {
  const nodes = cy.nodes();
  if (nodes.length === 0) return;
  const b = nodes.renderedBoundingBox();
  if (b.x1 >= 0 && b.y1 >= 0 && b.x2 <= cy.width() && b.y2 <= cy.height() - below) return;
  fitAll(cy, 30, below);
  if (cy.zoom() > 1) {
    cy.zoom(1);
    cy.center();
  }
}

export function ConceptMapInner({
  graph,
  locked,
  pendingSourceId,
  accentColor,
  isDark,
  largeType,
  toolRoom,
  onNodeTap,
  onEdgeTap,
  onBackgroundTap,
  onCommitPositions,
  onApiReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const hasOpened = useRef(false);

  const callbacks = useRef({
    onNodeTap,
    onEdgeTap,
    onBackgroundTap,
    onCommitPositions,
    onApiReady,
  });
  useEffect(() => {
    callbacks.current = {
      onNodeTap,
      onEdgeTap,
      onBackgroundTap,
      onCommitPositions,
      onApiReady,
    };
  });

  const lockedRef = useRef(locked);
  const below = useRef(toolRoom);
  useEffect(() => {
    lockedRef.current = locked;
    below.current = toolRoom;
  }, [locked, toolRoom]);

  const stylesheet = useMemo(
    () => buildStylesheet(accentColor, isDark, largeType),
    [accentColor, isDark, largeType],
  );

  // Mount cytoscape once.
  useEffect(() => {
    if (!hostRef.current || cyRef.current) return;
    const cy = cytoscape({
      container: hostRef.current,
      elements: [],
      style: stylesheet,
      layout: { name: 'preset' },
      wheelSensitivity: 0.3,
      minZoom: 0.4,
      maxZoom: 2.5,
      boxSelectionEnabled: false,
    });
    cyRef.current = cy;

    cy.on('tap', 'node', (evt: EventObject) => {
      if (lockedRef.current) return;
      callbacks.current.onNodeTap(evt.target.id() as string, evt.renderedPosition);
    });
    cy.on('tap', 'edge', (evt: EventObject) => {
      if (lockedRef.current) return;
      callbacks.current.onEdgeTap(evt.target.id() as string, evt.renderedPosition);
    });
    cy.on('tap', (evt: EventObject) => {
      if (evt.target === cy) callbacks.current.onBackgroundTap();
    });
    cy.on('dragfree', 'node', () => {
      callbacks.current.onCommitPositions(serializeElements(cy));
    });

    // Highlight connected edges on node hover (gold), like the original.
    cy.on('mouseover', 'node', (evt: EventObject) => {
      evt.target.connectedEdges().style({
        'line-color': '#d4a843',
        'target-arrow-color': '#d4a843',
        width: 3.5,
      });
    });
    cy.on('mouseout', 'node', (evt: EventObject) => {
      const col = isDark ? '#6b5d48' : '#c4a97a';
      evt.target.connectedEdges().style({
        'line-color': col,
        'target-arrow-color': col,
        width: 2.5,
      });
    });

    const api: CyApi = {
      zoomIn: () =>
        cy.zoom({
          level: cy.zoom() * 1.2,
          renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
        }),
      zoomOut: () =>
        cy.zoom({
          level: cy.zoom() / 1.2,
          renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
        }),
      fit: () => fitAll(cy, 40, below.current),
      layout: () => {
        const save = () => {
          if (!cy.destroyed() && !lockedRef.current) {
            callbacks.current.onCommitPositions(serializeElements(cy));
          }
        };
        if (below.current > 0) {
          arrangeToFit(cy, below.current, save);
          return;
        }
        cy.layout({
          ...ARRANGE,
          animate: !prefersReducedMotion(),
          padding: 40,
          stop: save,
        } as cytoscape.LayoutOptions).run();
      },
      freeSpot: () => freeSpot(cy, below.current),
      selected: () => {
        const el = cy.$(':selected').first();
        if (el.length === 0) return null;
        return { id: el.id(), kind: el.isNode() ? 'node' : 'edge' };
      },
    };
    callbacks.current.onApiReady(api);

    return () => {
      callbacks.current.onApiReady(null);
      cy.destroy();
      cyRef.current = null;
      hasOpened.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-style on accent / theme change.
  useEffect(() => {
    cyRef.current?.style(stylesheet);
  }, [stylesheet]);

  // Sync incoming elements; enrich node data with the fields the stylesheet
  // expects (color / borderColor / shortLabel) for any legacy nodes.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    const incomingIds = new Set<string>();
    const newNodes: ElementDefinition[] = [];
    const newEdges: ElementDefinition[] = [];
    cy.batch(() => {
      for (const el of graph.elements) {
        const data = (el.data ?? {}) as Record<string, unknown> & {
          id?: string;
          label?: string;
          source?: string;
          target?: string;
        };
        if (!data.id) continue;
        incomingIds.add(data.id);
        const isEdge = !!(data.source && data.target);
        const enriched: Record<string, unknown> = { ...data };
        if (!isEdge) {
          if (!enriched.color) enriched.color = accentColor;
          if (!enriched.borderColor) enriched.borderColor = enriched.color;
          if (!enriched.shortLabel) {
            enriched.shortLabel = shortLabelFor(String(data.label ?? ''));
          }
        }
        const existing = cy.getElementById(data.id);
        if (existing.length === 0) {
          (isEdge ? newEdges : newNodes).push({
            group: isEdge ? 'edges' : 'nodes',
            data: enriched,
            position: (el as { position?: { x: number; y: number } }).position,
          });
        } else {
          existing.data('label', data.label ?? '');
          if (!isEdge) existing.data('shortLabel', enriched.shortLabel);
        }
      }
      cy.elements().forEach((el) => {
        if (!incomingIds.has(el.id())) el.remove();
      });
    });
    // Measure each new node before anything joins it. Cytoscape otherwise asks for
    // its width while its label is still unmeasured, remembers "zero", and never
    // draws that node or its connections.
    cy.add(newNodes).forEach((node) => {
      node.outerWidth();
      node.outerHeight();
    });
    cy.add(newEdges);

    if (!hasOpened.current) {
      hasOpened.current = true;
      showSavedMap(cy, below.current);
    }
  }, [graph, accentColor]);

  // Highlight the pending "connect source" node.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes().removeClass('selected-source');
    if (pendingSourceId) {
      cy.getElementById(pendingSourceId).addClass('selected-source');
    }
  }, [pendingSourceId]);

  // Lock interactions once submitted.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.autoungrabify(locked);
  }, [locked]);

  return (
    <div
      ref={hostRef}
      id="cm-canvas"
      role="application"
      aria-label="Concept map canvas"
      tabIndex={0}
    />
  );
}

function serializeElements(cy: Core): ElementDefinition[] {
  return cy.elements().map((el) => {
    const json = el.json() as ElementDefinition & {
      position?: { x: number; y: number };
    };
    return { data: json.data, position: json.position };
  });
}
