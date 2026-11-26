import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Compass } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

interface HeroSectionProps {
  onEnterPlanner: () => void;
  onExploreSystem: () => void;
}

interface HeroNode {
  id: string;
  label: string;
  dept: string;
  x: number;
  y: number;
  color: string;
  delay: number;
}

const HERO_NODES: HeroNode[] = [
  { id: 'P1', label: 'P1', dept: 'PREPARATION', x: 110, y: 120, color: '#FF5C7A', delay: 0.2 },
  { id: 'P2', label: 'P2', dept: 'PREPARATION', x: 185, y: 175, color: '#FF5C7A', delay: 0.35 },
  { id: 'S1', label: 'S1', dept: 'SOUND', x: 345, y: 110, color: '#FFBE55', delay: 0.5 },
  { id: 'S2', label: 'S2', dept: 'SOUND', x: 420, y: 185, color: '#FFBE55', delay: 0.65 },
  { id: 'L1', label: 'L1', dept: 'LIGHTING', x: 575, y: 120, color: '#B9A7FF', delay: 0.8 },
  { id: 'L2', label: 'L2', dept: 'LIGHTING', x: 645, y: 205, color: '#B9A7FF', delay: 0.95 },
  { id: 'G1', label: 'G1', dept: 'STAGE', x: 790, y: 150, color: '#75E0B3', delay: 1.1 },
];

const HERO_EDGES: Array<{ from: string; to: string; path: string; cross: boolean; delay: number }> = [
  { from: 'P1', to: 'P2', path: 'M 110 120 C 145 120, 150 175, 185 175', cross: false, delay: 0.3 },
  { from: 'P2', to: 'S1', path: 'M 185 175 C 255 175, 275 110, 345 110', cross: true, delay: 0.5 },
  { from: 'S1', to: 'S2', path: 'M 345 110 C 382 110, 385 185, 420 185', cross: false, delay: 0.65 },
  { from: 'S2', to: 'L1', path: 'M 420 185 C 495 185, 505 120, 575 120', cross: true, delay: 0.8 },
  { from: 'L1', to: 'L2', path: 'M 575 120 C 612 120, 610 205, 645 205', cross: false, delay: 0.95 },
  { from: 'L2', to: 'G1', path: 'M 645 205 C 715 205, 725 150, 790 150', cross: true, delay: 1.1 },
];

const TITLE_LINES = ['FESTIVAL', 'OS.'];

export function HeroSection({ onEnterPlanner, onExploreSystem }: HeroSectionProps) {
  return (
    <section className="hero-section blueprint-grid" aria-label="Festival OS Hero">
      {/* Animated Graph Topology Background */}
      <div className="hero-bg-layer" aria-hidden="true">
        <svg
          className="hero-ambient-svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <radialGradient id="heroSpotA" cx="72%" cy="32%" r="48%">
              <stop offset="0%" stopColor="#FF5C7A" stopOpacity="0.11" />
              <stop offset="55%" stopColor="#B9A7FF" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#100E17" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heroSpotB" cx="18%" cy="78%" r="42%">
              <stop offset="0%" stopColor="#FFBE55" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#100E17" stopOpacity="0" />
            </radialGradient>
            <marker
              id="heroArrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(185, 167, 255, 0.55)" />
            </marker>
          </defs>

          <rect width="1440" height="900" fill="url(#heroSpotA)" />
          <rect width="1440" height="900" fill="url(#heroSpotB)" />

          {/* Circular Plan orbital reference rings */}
          <motion.circle
            cx="1040"
            cy="390"
            r="270"
            fill="none"
            stroke="rgba(255,255,255,0.045)"
            strokeWidth="1"
            strokeDasharray="6 10"
            animate={{ rotate: 360 }}
            transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '1040px 390px' }}
          />
          <motion.circle
            cx="1040"
            cy="390"
            r="360"
            fill="none"
            stroke="rgba(185,167,255,0.06)"
            strokeWidth="1"
            strokeDasharray="2 14"
            animate={{ rotate: -360 }}
            transition={{ duration: 130, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '1040px 390px' }}
          />

          {/* Subtle ambient dependency network */}
          <g opacity="0.52">
            {[
              { d: 'M 780 200 C 900 120, 1060 150, 1180 260', color: 'rgba(255,92,122,0.34)', dur: 5.5 },
              { d: 'M 1180 260 C 1270 350, 1240 520, 1080 590', color: 'rgba(255,190,85,0.3)', dur: 6.2 },
              { d: 'M 1080 590 C 930 650, 770 570, 740 420', color: 'rgba(185,167,255,0.36)', dur: 7 },
              { d: 'M 740 420 C 720 310, 860 280, 990 360', color: 'rgba(117,224,179,0.3)', dur: 5.8 },
            ].map((edge, idx) => (
              <g key={idx}>
                <motion.path
                  d={edge.d}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth="1.25"
                  strokeDasharray="650"
                  markerEnd="url(#heroArrow)"
                  initial={{ strokeDashoffset: 650, opacity: 0 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 1.8, delay: 0.25 + idx * 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
                <circle r="2.6" fill="#F4F0F6" opacity="0.72">
                  <animateMotion dur={`${edge.dur}s`} repeatCount="indefinite" path={edge.d} />
                </circle>
              </g>
            ))}

            {[
              { cx: 780, cy: 200, c: '#FF5C7A', label: 'PREP' },
              { cx: 1180, cy: 260, c: '#FFBE55', label: 'SOUND' },
              { cx: 1080, cy: 590, c: '#B9A7FF', label: 'LIGHT' },
              { cx: 740, cy: 420, c: '#75E0B3', label: 'STAGE' },
              { cx: 990, cy: 360, c: '#F4F0F6', label: 'LIVE' },
            ].map((pt, i) => (
              <motion.g
                key={pt.label}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{
                  opacity: 0.9,
                  scale: 1,
                  y: [0, i % 2 === 0 ? -6 : 6, 0],
                }}
                transition={{
                  opacity: { duration: 0.6, delay: 0.3 + i * 0.14 },
                  scale: { duration: 0.6, delay: 0.3 + i * 0.14 },
                  y: { duration: 5 + i, repeat: Infinity, ease: 'easeInOut' },
                }}
              >
                <circle cx={pt.cx} cy={pt.cy} r="18" fill="#1B1825" stroke={pt.c} strokeWidth="1.2" />
                <text
                  x={pt.cx}
                  y={pt.cy + 3.5}
                  textAnchor="middle"
                  fill="#F4F0F6"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="0.08em"
                >
                  {pt.label}
                </text>
              </motion.g>
            ))}
          </g>
        </svg>
      </div>

      {/* Top Editorial Bar */}
      <motion.header
        className="hero-topbar"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="hero-brand">
          <span className="hero-brand__mark" />
          <span className="font-mono-code hero-brand__code">FESTIVAL OS // V.02</span>
        </div>
        <div className="hero-topbar__meta font-mono-code">
          <span>GROUPED DAG ENGINE</span>
          <span className="hero-topbar__dot" />
          <span>O(V + E) KAHN TOPOLOGY</span>
        </div>
      </motion.header>

      {/* Main Hero Content */}
      <div className="hero-container">
        <div className="hero-left">
          <motion.div
            className="hero-eyebrow font-mono-code"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Compass size={14} color="#FFBE55" />
            <span>THE FESTIVAL WITH A CIRCULAR PLAN</span>
          </motion.div>

          {/* Massive Staggered Display Title */}
          <h1 className="hero-title font-display" data-cursor="text">
            {TITLE_LINES.map((word, lineIdx) => (
              <span key={word} className="hero-title__line-wrap">
                <motion.span
                  className={`hero-title__line ${lineIdx === 1 ? 'hero-title__line--accent' : ''}`}
                  initial={{ y: '108%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: 0.85,
                    delay: 0.18 + lineIdx * 0.14,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          {/* Editorial Thesis & Supporting Copy */}
          <motion.p
            className="hero-manifesto font-serif-editorial"
            data-cursor="text"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            “Every event has a sequence.
            <br />
            Every sequence has a system.”
          </motion.p>

          <motion.p
            className="hero-support"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
          >
            Orchestrating the chaos behind every festival. Model department blocks, resolve
            task dependencies, and compute a mathematically valid execution order in real time.
          </motion.p>

          {/* Dual CTAs */}
          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <MagneticButton variant="primary" onClick={onEnterPlanner}>
              <span>BUILD YOUR FESTIVAL</span>
              <ArrowUpRight size={17} />
            </MagneticButton>
            <MagneticButton variant="ghost" onClick={onExploreSystem}>
              <span>EXPLORE THE SYSTEM</span>
              <ArrowDownRight size={16} />
            </MagneticButton>
          </motion.div>
        </div>

        {/* Animated Department-Block Dependency Schematic */}
        <motion.div
          className="hero-schematic surface-panel"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="hero-schematic__header">
            <span className="font-mono-code hero-schematic__label">
              LIVE TOPOLOGY PREVIEW // CONTIGUOUS BLOCKS
            </span>
            <span className="hero-schematic__badge font-mono-code">DAG VERIFIED</span>
          </div>

          <svg
            viewBox="0 0 880 295"
            className="hero-schematic__svg"
            role="img"
            aria-label="Animated preview of department blocks connected by task dependencies"
          >
            <defs>
              <marker
                id="schematicArrow"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#B9A7FF" />
              </marker>
            </defs>

            {/* Department Group Enclosures */}
            {[
              { x: 52, y: 45, w: 185, h: 205, title: '01 // PREPARATION', color: '#FF5C7A' },
              { x: 288, y: 45, w: 185, h: 205, title: '02 // SOUND', color: '#FFBE55' },
              { x: 524, y: 45, w: 175, h: 205, title: '03 // LIGHTING', color: '#B9A7FF' },
              { x: 740, y: 68, w: 102, h: 162, title: '04 // STAGE', color: '#75E0B3' },
            ].map((block, idx) => (
              <motion.g
                key={block.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.55 + idx * 0.14 }}
              >
                <rect
                  x={block.x}
                  y={block.y}
                  width={block.w}
                  height={block.h}
                  rx="4"
                  fill="rgba(16, 14, 23, 0.72)"
                  stroke={block.color}
                  strokeOpacity="0.34"
                  strokeDasharray="4 4"
                />
                <text
                  x={block.x + 12}
                  y={block.y + 22}
                  fill={block.color}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="0.08em"
                >
                  {block.title}
                </text>
              </motion.g>
            ))}

            {/* Animated Directed Edges + Data Pulse Particles */}
            {HERO_EDGES.map((edge) => (
              <g key={`${edge.from}-${edge.to}`}>
                <motion.path
                  d={edge.path}
                  fill="none"
                  stroke={edge.cross ? '#B9A7FF' : 'rgba(244, 240, 246, 0.42)'}
                  strokeWidth={edge.cross ? 1.8 : 1.35}
                  strokeDasharray={edge.cross ? '260' : '4 3'}
                  markerEnd="url(#schematicArrow)"
                  initial={{ strokeDashoffset: edge.cross ? 260 : 28, opacity: 0 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 0.9, delay: edge.delay, ease: [0.22, 1, 0.36, 1] }}
                />
                <circle r="3" fill={edge.cross ? '#FFBE55' : '#FF5C7A'}>
                  <animateMotion dur="3.6s" repeatCount="indefinite" path={edge.path} />
                </circle>
              </g>
            ))}

            {/* Task Nodes */}
            {HERO_NODES.map((node) => (
              <motion.g
                key={node.id}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: node.delay, ease: [0.22, 1, 0.36, 1] }}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="22"
                  fill="#252130"
                  stroke={node.color}
                  strokeWidth="1.75"
                />
                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  fill="#F4F0F6"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.label}
                </text>
              </motion.g>
            ))}
          </svg>

          <div className="hero-schematic__footer font-mono-code">
            <span>EXECUTION STREAM:</span>
            <span className="hero-schematic__stream">
              P1 → P2 → S1 → S2 → L1 → L2 → G1
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
