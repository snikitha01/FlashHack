import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, Minimize2, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { DependencyEdge, ScheduleResult, TaskNode } from '../engine/scheduler';
import { getDepartmentAccent, type NodePosition } from '../types/festival';

interface InteractiveGraphProps {
  tasks: TaskNode[];
  dependencies: DependencyEdge[];
  orderedDepartments: string[];
  nodePositions: Record<string, NodePosition>;
  onUpdateNodePosition: (id: string, pos: NodePosition) => void;
  onResetLayout: () => void;
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  scheduleResult: ScheduleResult | null;
  activeSweepIds: string[];
}

const CANVAS_W = 920;
const CANVAS_H = 540;

/**
 * Computes deterministic auto-layout positions grouping tasks into department zones.
 * Scales smoothly from 1 task up to 300 tasks across 15 departments.
 */
export function computeAutoLayout(
  tasks: TaskNode[],
  orderedDepartments: string[]
): Record<string, NodePosition> {
  const positions: Record<string, NodePosition> = {};
  if (tasks.length === 0) return positions;

  const deptCount = orderedDepartments.length;
  const cols = deptCount <= 3 ? deptCount : deptCount <= 6 ? 3 : deptCount <= 12 ? 4 : 5;
  const rows = Math.ceil(deptCount / cols);

  const marginX = 56;
  const marginY = 56;
  const cellW = (CANVAS_W - marginX * 2) / Math.max(1, cols);
  const cellH = (CANVAS_H - marginY * 2) / Math.max(1, rows);

  const byDept = new Map<string, TaskNode[]>();
  for (const d of orderedDepartments) byDept.set(d, []);
  for (const t of tasks) byDept.get(t.department)?.push(t);

  orderedDepartments.forEach((dept, deptIdx) => {
    const col = deptIdx % cols;
    const row = Math.floor(deptIdx / cols);
    const zoneCx = marginX + col * cellW + cellW / 2;
    const zoneCy = marginY + row * cellH + cellH / 2 + 8;

    const list = byDept.get(dept) ?? [];
    const n = list.length;
    const innerCols = n <= 2 ? 1 : n <= 6 ? 2 : n <= 12 ? 3 : 4;
    const innerRows = Math.ceil(n / innerCols);
    const stepX = Math.min(72, (cellW - 44) / Math.max(1, innerCols));
    const stepY = Math.min(64, (cellH - 54) / Math.max(1, innerRows));

    list.forEach((task, i) => {
      const ix = i % innerCols;
      const iy = Math.floor(i / innerCols);
      const offsetX = (ix - (innerCols - 1) / 2) * stepX;
      const offsetY = (iy - (innerRows - 1) / 2) * stepY;
      positions[task.id] = {
        x: Math.round(zoneCx + offsetX),
        y: Math.round(zoneCy + offsetY),
      };
    });
  });

  return positions;
}

export function InteractiveGraph({
  tasks,
  dependencies,
  orderedDepartments,
  nodePositions,
  onUpdateNodePosition,
  onResetLayout,
  selectedNodeId,
  onSelectNode,
  scheduleResult,
  activeSweepIds,
}: InteractiveGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);

  const autoPositions = useMemo(
    () => computeAutoLayout(tasks, orderedDepartments),
    [tasks, orderedDepartments]
  );

  const resolvedPos = useMemo(() => {
    const out: Record<string, NodePosition> = {};
    for (const task of tasks) {
      out[task.id] = nodePositions[task.id] ?? autoPositions[task.id] ?? { x: 460, y: 270 };
    }
    return out;
  }, [tasks, nodePositions, autoPositions]);

  // Compute conflict nodes & edges if schedule is IMPOSSIBLE
  const conflictHighlight = useMemo(() => {
    const nodeSet = new Set<string>();
    const deptSet = new Set<string>();
    if (scheduleResult?.status === 'IMPOSSIBLE') {
      for (const c of scheduleResult.conflicts) {
        if (c.type === 'INTERNAL_TASK_CYCLE') {
          c.involvedNodes.forEach((n) => nodeSet.add(n));
        } else if (c.type === 'CROSS_DEPARTMENT_CYCLE') {
          c.involvedNodes.forEach((d) => deptSet.add(d));
        }
      }
    }
    return { nodeSet, deptSet };
  }, [scheduleResult]);

  // Execution rank map if SUCCESS
  const executionRank = useMemo(() => {
    const map = new Map<string, number>();
    if (scheduleResult?.status === 'SUCCESS') {
      scheduleResult.flattenedOrder.forEach((id, idx) => map.set(id, idx + 1));
    }
    return map;
  }, [scheduleResult]);

  // Compute dynamic bounding boxes around each department's nodes
  const deptZones = useMemo(() => {
    const zones: Array<{
      dept: string;
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      border: string;
    }> = [];

    for (const dept of orderedDepartments) {
      const members = tasks.filter((t) => t.department === dept);
      if (members.length === 0) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const m of members) {
        const p = resolvedPos[m.id];
        if (!p) continue;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const accent = getDepartmentAccent(dept, orderedDepartments);
      const padX = 46;
      const padTop = 48;
      const padBottom = 38;
      zones.push({
        dept,
        x: minX - padX,
        y: minY - padTop,
        w: Math.max(120, maxX - minX + padX * 2),
        h: Math.max(94, maxY - minY + padTop + padBottom),
        color: accent.hex,
        border: accent.border,
      });
    }
    return zones;
  }, [orderedDepartments, tasks, resolvedPos]);

  const activeInspectId = hoveredId ?? selectedNodeId;
  const incomingIds = useMemo(
    () =>
      activeInspectId
        ? dependencies.filter((d) => d.to === activeInspectId).map((d) => d.from)
        : [],
    [activeInspectId, dependencies]
  );
  const outgoingIds = useMemo(
    () =>
      activeInspectId
        ? dependencies.filter((d) => d.from === activeInspectId).map((d) => d.to)
        : [],
    [activeInspectId, dependencies]
  );

  // Convert pointer coordinates to SVG viewBox space
  const clientToSvg = (clientX: number, clientY: number): NodePosition => {
    const svg = svgRef.current;
    if (!svg) return { x: 460, y: 270 };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 460, y: 270 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const mapped = pt.matrixTransform(ctm.inverse());
    return {
      x: Math.max(34, Math.min(CANVAS_W - 34, mapped.x)),
      y: Math.max(38, Math.min(CANVAS_H - 34, mapped.y)),
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, id: string) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDraggingId(id);
    onSelectNode(id);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    const pos = clientToSvg(e.clientX, e.clientY);
    onUpdateNodePosition(draggingId, pos);
  };

  const handleSvgPointerUp = () => {
    if (draggingId) setDraggingId(null);
  };

  const taskDeptMap = useMemo(() => new Map(tasks.map((t) => [t.id, t.department])), [tasks]);

  const nodeRadius = tasks.length > 60 ? 12 : tasks.length > 24 ? 17 : 22;
  const labelSize = tasks.length > 60 ? 7.5 : tasks.length > 24 ? 9.5 : 11;

  // Compute zoomed viewBox centered on canvas
  const vbW = CANVAS_W / zoom;
  const vbH = CANVAS_H / zoom;
  const vbX = (CANVAS_W - vbW) / 2;
  const vbY = (CANVAS_H - vbH) / 2;

  return (
    <section
      id="graph-panel"
      className={`graph-panel surface-panel ${expanded ? 'is-expanded' : ''}`}
      aria-label="Interactive Dependency Graph"
    >
      <div className="graph-panel__toolbar">
        <div className="graph-panel__title-group">
          <span className="font-mono-code panel-kicker">03 // DEPENDENCY TOPOLOGY</span>
          <span className="graph-panel__sub font-mono-code">
            <Move size={12} /> DRAG NODES TO REPOSITION · HOVER TO TRACE EDGES
          </span>
        </div>

        <div className="graph-controls">
          <button
            type="button"
            data-cursor="button"
            className="graph-ctrl-btn font-mono-code"
            onClick={() => setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out graph"
            title="Zoom out"
          >
            <ZoomOut size={14} />
          </button>
          <span className="graph-zoom-readout font-mono-code">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            data-cursor="button"
            className="graph-ctrl-btn font-mono-code"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in graph"
            title="Zoom in"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            data-cursor="button"
            className="graph-ctrl-btn font-mono-code"
            onClick={() => {
              setZoom(1);
              onResetLayout();
            }}
            title="Reset node layout"
          >
            <RotateCcw size={13} />
            <span>AUTO-LAYOUT</span>
          </button>
          <button
            type="button"
            data-cursor="button"
            className="graph-ctrl-btn font-mono-code"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Exit expanded graph' : 'Expand graph'}
            title={expanded ? 'Compact view' : 'Expand canvas'}
          >
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      <div className="graph-canvas-wrap blueprint-grid">
        {tasks.length === 0 ? (
          <div className="graph-empty">
            <span className="font-mono-code graph-empty__tag">EMPTY GRAPH</span>
            <h4 className="font-display">Your festival topology appears here.</h4>
            <p>
              Add tasks in the Task Studio or load Demo Data to inspect nodes, department zones,
              and directed dependency edges.
            </p>
          </div>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="graph-svg"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onClick={() => onSelectNode(null)}
            role="img"
            aria-label="Interactive directed graph of festival tasks grouped by department"
          >
            <defs>
              <marker
                id="edgeArrowDefault"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="rgba(244, 240, 246, 0.52)" />
              </marker>
              <marker
                id="edgeArrowCross"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#B9A7FF" />
              </marker>
              <marker
                id="edgeArrowIn"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#FFBE55" />
              </marker>
              <marker
                id="edgeArrowOut"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#75E0B3" />
              </marker>
              <marker
                id="edgeArrowConflict"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#FF6868" />
              </marker>
            </defs>

            {/* Department Group Bounding Zones */}
            {deptZones.map((zone) => {
              const isConflictDept = conflictHighlight.deptSet.has(zone.dept);
              return (
                <g key={zone.dept}>
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    rx="4"
                    fill={isConflictDept ? 'rgba(255, 104, 104, 0.07)' : 'rgba(16, 14, 23, 0.56)'}
                    stroke={isConflictDept ? '#FF6868' : zone.color}
                    strokeOpacity={isConflictDept ? 0.72 : 0.34}
                    strokeWidth={isConflictDept ? 1.5 : 1}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={zone.x + 10}
                    y={zone.y + 17}
                    fill={isConflictDept ? '#FF6868' : zone.color}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    letterSpacing="0.08em"
                  >
                    {zone.dept}
                  </text>
                </g>
              );
            })}

            {/* Directed Dependency Edges */}
            {dependencies.map((dep) => {
              const pFrom = resolvedPos[dep.from];
              const pTo = resolvedPos[dep.to];
              if (!pFrom || !pTo) return null;

              const fromDept = taskDeptMap.get(dep.from);
              const toDept = taskDeptMap.get(dep.to);
              const isCross = fromDept !== toDept;

              const dx = pTo.x - pFrom.x;
              const dy = pTo.y - pFrom.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              // Curve slightly perpendicular to avoid overlapping bi-directional edges
              const nx = -uy;
              const ny = ux;
              const curveOffset = Math.min(34, dist * 0.14);
              const cx = (pFrom.x + pTo.x) / 2 + nx * curveOffset;
              const cy = (pFrom.y + pTo.y) / 2 + ny * curveOffset;

              // Trim start/end cleanly at node circumference
              const startX = pFrom.x + ux * nodeRadius;
              const startY = pFrom.y + uy * nodeRadius;
              const endX = pTo.x - ux * (nodeRadius + 4);
              const endY = pTo.y - uy * (nodeRadius + 4);
              const pathD = `M ${startX} ${startY} Q ${cx} ${cy} ${endX} ${endY}`;

              const isIncoming = activeInspectId === dep.to;
              const isOutgoing = activeInspectId === dep.from;
              const isHighlighted = isIncoming || isOutgoing;
              const isConflictEdge =
                scheduleResult?.status === 'IMPOSSIBLE' &&
                ((conflictHighlight.nodeSet.has(dep.from) && conflictHighlight.nodeSet.has(dep.to)) ||
                  (fromDept &&
                    toDept &&
                    fromDept !== toDept &&
                    conflictHighlight.deptSet.has(fromDept) &&
                    conflictHighlight.deptSet.has(toDept)));

              const dimmed = activeInspectId !== null && !isHighlighted;

              let stroke = isCross ? '#B9A7FF' : 'rgba(244, 240, 246, 0.42)';
              let marker = isCross ? 'url(#edgeArrowCross)' : 'url(#edgeArrowDefault)';
              if (isConflictEdge) {
                stroke = '#FF6868';
                marker = 'url(#edgeArrowConflict)';
              }
              if (isIncoming) {
                stroke = '#FFBE55';
                marker = 'url(#edgeArrowIn)';
              } else if (isOutgoing) {
                stroke = '#75E0B3';
                marker = 'url(#edgeArrowOut)';
              }

              const isSolid = isCross || isHighlighted || isConflictEdge;
              return (
                <motion.path
                  key={`${dep.from}->${dep.to}`}
                  d={pathD}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isHighlighted || isConflictEdge ? 2.2 : isCross ? 1.65 : 1.25}
                  strokeDasharray={isSolid ? '900' : '4 3'}
                  markerEnd={marker}
                  initial={{ strokeDashoffset: isSolid ? 900 : 32, opacity: 0 }}
                  animate={{ strokeDashoffset: 0, opacity: dimmed ? 0.14 : 0.96 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              );
            })}

            {/* Task Nodes */}
            {tasks.map((task) => {
              const p = resolvedPos[task.id];
              if (!p) return null;
              const accent = getDepartmentAccent(task.department, orderedDepartments);
              const isHovered = hoveredId === task.id;
              const isSelected = selectedNodeId === task.id;
              const isNeighbor =
                activeInspectId !== null &&
                (incomingIds.includes(task.id) || outgoingIds.includes(task.id));
              const isSweeping = activeSweepIds.includes(task.id);
              const isConflictNode =
                conflictHighlight.nodeSet.has(task.id) ||
                conflictHighlight.deptSet.has(task.department);
              const rank = executionRank.get(task.id);

              const dimmed =
                activeInspectId !== null &&
                activeInspectId !== task.id &&
                !isNeighbor;

              return (
                <g
                  key={task.id}
                  data-cursor="node"
                  transform={`translate(${p.x}, ${p.y})`}
                  style={{
                    cursor: draggingId === task.id ? 'grabbing' : 'grab',
                    opacity: dimmed ? 0.25 : 1,
                    transition: draggingId === task.id ? 'none' : 'opacity 0.2s ease',
                  }}
                  onPointerDown={(e) => handleNodePointerDown(e, task.id)}
                  onMouseEnter={() => setHoveredId(task.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode(isSelected ? null : task.id);
                  }}
                >
                  {/* Subtle halo on active/sweep/conflict */}
                  {(isSelected || isHovered || isSweeping || isConflictNode) && (
                    <circle
                      cx={0}
                      cy={0}
                      r={nodeRadius + 6}
                      fill="none"
                      stroke={
                        isConflictNode
                          ? '#FF6868'
                          : isSweeping
                            ? '#75E0B3'
                            : isSelected
                              ? '#F4F0F6'
                              : accent.hex
                      }
                      strokeOpacity="0.65"
                      strokeWidth="1.2"
                      strokeDasharray={isSelected ? 'none' : '3 3'}
                    />
                  )}

                  <circle
                    cx={0}
                    cy={0}
                    r={nodeRadius}
                    fill={isSweeping ? '#1D332B' : '#252130'}
                    stroke={
                      isConflictNode
                        ? '#FF6868'
                        : isSweeping
                          ? '#75E0B3'
                          : accent.hex
                    }
                    strokeWidth={isHovered || isSelected ? 2.4 : 1.6}
                  />

                  <text
                    x={0}
                    y={labelSize * 0.35}
                    textAnchor="middle"
                    fill="#F4F0F6"
                    fontSize={labelSize}
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {task.id.length > 7 ? `${task.id.slice(0, 6)}…` : task.id}
                  </text>

                  {/* Order rank badge when schedule is generated */}
                  {rank !== undefined && tasks.length <= 60 && (
                    <g transform={`translate(${nodeRadius - 2}, ${-nodeRadius + 2})`}>
                      <circle cx={0} cy={0} r={8.5} fill="#75E0B3" />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        fill="#100E17"
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {rank}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {/* Graph Inspector HUD */}
        {activeInspectId && taskDeptMap.has(activeInspectId) && (
          <div className="graph-inspector-hud font-mono-code">
            <span className="graph-inspector-hud__node">
              NODE <strong>{activeInspectId}</strong> ({taskDeptMap.get(activeInspectId)})
            </span>
            <span className="graph-inspector-hud__rel is-in">
              IN: {incomingIds.length > 0 ? incomingIds.join(', ') : 'NONE'}
            </span>
            <span className="graph-inspector-hud__rel is-out">
              OUT: {outgoingIds.length > 0 ? outgoingIds.join(', ') : 'NONE'}
            </span>
          </div>
        )}
      </div>

      {/* Compact Legend */}
      <div className="graph-legend font-mono-code">
        <span>
          <i className="legend-line legend-line--internal" /> INTERNAL EDGE
        </span>
        <span>
          <i className="legend-line legend-line--cross" /> CROSS-DEPARTMENT EDGE
        </span>
        <span>
          <i className="legend-line legend-line--in" /> PREREQUISITE
        </span>
        <span>
          <i className="legend-line legend-line--out" /> DEPENDENT
        </span>
      </div>
    </section>
  );
}
