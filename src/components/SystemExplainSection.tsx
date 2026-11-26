import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, GitMerge, Layers, Sparkles } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

interface SystemExplainSectionProps {
  onGoToPlanner: () => void;
}

type StageStep = 1 | 2 | 3;

const STEPS: Array<{
  id: StageStep;
  num: string;
  title: string;
  caption: string;
  accent: string;
  icon: typeof Layers;
}> = [
  {
    id: 1,
    num: '01',
    title: 'DEFINE TASKS',
    caption: 'Organise festival tasks into departments.',
    accent: '#FF5C7A',
    icon: Layers,
  },
  {
    id: 2,
    num: '02',
    title: 'CONNECT DEPENDENCIES',
    caption: 'Establish which tasks must happen first.',
    accent: '#FFBE55',
    icon: GitMerge,
  },
  {
    id: 3,
    num: '03',
    title: 'GENERATE THE PLAN',
    caption: 'Find a valid order that respects dependencies and department boundaries.',
    accent: '#75E0B3',
    icon: Sparkles,
  },
];

interface MiniNode {
  id: string;
  dept: 'PREPARATION' | 'SOUND' | 'LIGHTING';
  color: string;
  scattered: { x: number; y: number };
  grouped: { x: number; y: number };
  ordered: { x: number; y: number };
}

const MINI_NODES: MiniNode[] = [
  {
    id: 'P',
    dept: 'PREPARATION',
    color: '#FF5C7A',
    scattered: { x: 105, y: 175 },
    grouped: { x: 110, y: 170 },
    ordered: { x: 96, y: 170 },
  },
  {
    id: 'S1',
    dept: 'SOUND',
    color: '#FFBE55',
    scattered: { x: 350, y: 80 },
    grouped: { x: 255, y: 120 },
    ordered: { x: 224, y: 170 },
  },
  {
    id: 'S2',
    dept: 'SOUND',
    color: '#FFBE55',
    scattered: { x: 205, y: 245 },
    grouped: { x: 315, y: 215 },
    ordered: { x: 320, y: 170 },
  },
  {
    id: 'L1',
    dept: 'LIGHTING',
    color: '#B9A7FF',
    scattered: { x: 470, y: 230 },
    grouped: { x: 455, y: 120 },
    ordered: { x: 448, y: 170 },
  },
  {
    id: 'L2',
    dept: 'LIGHTING',
    color: '#B9A7FF',
    scattered: { x: 520, y: 100 },
    grouped: { x: 515, y: 215 },
    ordered: { x: 544, y: 170 },
  },
];

const MINI_EDGES: Array<{ from: string; to: string }> = [
  { from: 'P', to: 'S1' },
  { from: 'S1', to: 'S2' },
  { from: 'S2', to: 'L1' },
  { from: 'L1', to: 'L2' },
];

export function SystemExplainSection({ onGoToPlanner }: SystemExplainSectionProps) {
  const [activeStep, setActiveStep] = useState<StageStep>(2);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const getCoords = (node: MiniNode) => {
    if (activeStep === 1) return node.grouped;
    if (activeStep === 2) return node.grouped;
    return node.ordered;
  };

  const nodeMap = new Map(MINI_NODES.map((n) => [n.id, n]));

  return (
    <section id="system" className="system-section" aria-label="Explain the System">
      <div className="section-shell">
        <div className="system-grid">
          {/* Editorial Left Column */}
          <motion.div
            className="system-editorial"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="section-kicker font-mono-code">
              <span>00 // THE ARCHITECTURE</span>
            </div>

            <h2 className="system-headline font-display" data-cursor="text">
              Chaos isn’t the problem.
              <br />
              <span className="system-headline--accent">Unstructured chaos is.</span>
            </h2>

            <p className="system-lead">
              A festival cannot interleave departments arbitrarily. Sound crews cannot pack up
              halfway, hand off to lighting, and come back later. Festival OS reduces your
              schedule into two coupled Directed Acyclic Graphs so every department executes as one
              unbroken block.
            </p>

            {/* Interactive 3-Step Story Selector */}
            <div className="system-steps" role="tablist" aria-label="System stages">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const isActive = activeStep === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-cursor="button"
                    onClick={() => setActiveStep(step.id)}
                    className={`system-step-item ${isActive ? 'is-active' : ''}`}
                    style={{
                      borderColor: isActive ? step.accent : 'rgba(255,255,255,0.09)',
                    }}
                  >
                    <div className="system-step-item__top">
                      <span
                        className="font-mono-code system-step-item__num"
                        style={{ color: step.accent }}
                      >
                        {step.num} — {step.title}
                      </span>
                      <Icon size={15} color={isActive ? step.accent : '#A39AAD'} />
                    </div>
                    <p className="system-step-item__caption">{step.caption}</p>
                  </button>
                );
              })}
            </div>

            <div className="system-cta-row">
              <MagneticButton variant="secondary" onClick={onGoToPlanner}>
                <span>OPEN WORKSPACE</span>
                <ArrowRight size={16} />
              </MagneticButton>
            </div>
          </motion.div>

          {/* Interactive Mini-Graph Visualization */}
          <motion.div
            className="system-canvas surface-panel"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="system-canvas__header">
              <span className="font-mono-code system-canvas__title">
                INTERACTIVE MINI-GRAPH // STAGE {activeStep} OF 03
              </span>
              <span className="font-mono-code system-canvas__hint">
                {hoveredNodeId ? `INSPECTING NODE ${hoveredNodeId}` : 'HOVER NODES TO TRACE'}
              </span>
            </div>

            <svg
              viewBox="0 0 640 340"
              className="system-canvas__svg"
              role="img"
              aria-label="Interactive mini-graph showing task grouping, dependencies, and schedule generation"
            >
              <defs>
                <marker
                  id="miniArrowActive"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#B9A7FF" />
                </marker>
                <marker
                  id="miniArrowMint"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#75E0B3" />
                </marker>
              </defs>

              {/* Department Group Zones */}
              <AnimatePresence>
                {activeStep !== 3 ? (
                  <motion.g
                    key="grouped-zones"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    {[
                      { x: 54, y: 74, w: 112, h: 192, label: 'PREPARATION', color: '#FF5C7A' },
                      { x: 198, y: 66, w: 175, h: 208, label: 'SOUND', color: '#FFBE55' },
                      { x: 404, y: 66, w: 175, h: 208, label: 'LIGHTING', color: '#B9A7FF' },
                    ].map((zone) => (
                      <g key={zone.label}>
                        <rect
                          x={zone.x}
                          y={zone.y}
                          width={zone.w}
                          height={zone.h}
                          rx="4"
                          fill="rgba(16, 14, 23, 0.52)"
                          stroke={zone.color}
                          strokeOpacity="0.32"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={zone.x + 10}
                          y={zone.y + 18}
                          fill={zone.color}
                          fontSize="9.5"
                          fontFamily="JetBrains Mono, monospace"
                          letterSpacing="0.08em"
                        >
                          {zone.label}
                        </text>
                      </g>
                    ))}
                  </motion.g>
                ) : (
                  <motion.g
                    key="ordered-zones"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    {[
                      { x: 52, y: 102, w: 88, h: 136, label: '01 / PREP', color: '#FF5C7A' },
                      { x: 174, y: 102, w: 190, h: 136, label: '02 / SOUND', color: '#FFBE55' },
                      { x: 398, y: 102, w: 190, h: 136, label: '03 / LIGHTING', color: '#B9A7FF' },
                    ].map((zone) => (
                      <g key={zone.label}>
                        <rect
                          x={zone.x}
                          y={zone.y}
                          width={zone.w}
                          height={zone.h}
                          rx="4"
                          fill="rgba(117, 224, 179, 0.04)"
                          stroke={zone.color}
                          strokeOpacity="0.45"
                        />
                        <text
                          x={zone.x + 10}
                          y={zone.y + 20}
                          fill={zone.color}
                          fontSize="9.5"
                          fontFamily="JetBrains Mono, monospace"
                          letterSpacing="0.08em"
                        >
                          {zone.label}
                        </text>
                      </g>
                    ))}
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Edges (visible in stage 2 and stage 3) */}
              {activeStep >= 2 &&
                MINI_EDGES.map((edge, idx) => {
                  const u = nodeMap.get(edge.from)!;
                  const v = nodeMap.get(edge.to)!;
                  const pu = getCoords(u);
                  const pv = getCoords(v);
                  const dx = pv.x - pu.x;
                  const dy = pv.y - pu.y;
                  const dist = Math.hypot(dx, dy) || 1;
                  const r = 24;
                  const x1 = pu.x + (dx / dist) * r;
                  const y1 = pu.y + (dy / dist) * r;
                  const x2 = pv.x - (dx / dist) * (r + 4);
                  const y2 = pv.y - (dy / dist) * (r + 4);
                  const isConnectedToHover =
                    hoveredNodeId === edge.from || hoveredNodeId === edge.to;
                  const dimmed = hoveredNodeId !== null && !isConnectedToHover;

                  return (
                    <motion.line
                      key={`${edge.from}-${edge.to}`}
                      initial={{
                        x1,
                        y1,
                        x2,
                        y2,
                        opacity: 0,
                      }}
                      animate={{
                        x1,
                        y1,
                        x2,
                        y2,
                        opacity: dimmed ? 0.18 : 1,
                      }}
                      transition={{ duration: 0.55, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      stroke={activeStep === 3 ? '#75E0B3' : '#B9A7FF'}
                      strokeWidth={isConnectedToHover ? 2.4 : 1.65}
                      markerEnd={activeStep === 3 ? 'url(#miniArrowMint)' : 'url(#miniArrowActive)'}
                    />
                  );
                })}

              {/* Nodes */}
              {MINI_NODES.map((node) => {
                const pt = getCoords(node);
                const isHovered = hoveredNodeId === node.id;
                const isRelated =
                  hoveredNodeId === null ||
                  isHovered ||
                  MINI_EDGES.some(
                    (e) =>
                      (e.from === hoveredNodeId && e.to === node.id) ||
                      (e.to === hoveredNodeId && e.from === node.id)
                  );

                return (
                  <g
                    key={node.id}
                    data-cursor="node"
                    style={{
                      cursor: 'pointer',
                      opacity: isRelated ? 1 : 0.28,
                      transition: 'opacity 0.22s ease',
                    }}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                  >
                    <motion.circle
                      initial={{ cx: pt.x, cy: pt.y, r: 22 }}
                      animate={{
                        cx: pt.x,
                        cy: pt.y,
                        r: isHovered ? 24.5 : 22,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      fill="#252130"
                      stroke={activeStep === 3 ? '#75E0B3' : node.color}
                      strokeWidth={isHovered ? 2.4 : 1.6}
                    />
                    <motion.text
                      initial={{ x: pt.x, y: pt.y + 4 }}
                      animate={{ x: pt.x, y: pt.y + 4 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      textAnchor="middle"
                      fill="#F4F0F6"
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {node.id}
                    </motion.text>
                  </g>
                );
              })}
            </svg>

            <div className="system-canvas__footer font-mono-code">
              <span>
                {activeStep === 1 && 'RULE 01: TASKS CLUSTER BY SINGLE DEPARTMENT'}
                {activeStep === 2 && 'RULE 02: DIRECTED EDGES ENFORCE PREREQUISITES'}
                {activeStep === 3 && 'RESULT: P → S1 → S2 → L1 → L2 (CONTIGUOUS BLOCKS)'}
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
