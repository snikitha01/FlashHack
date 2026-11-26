import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Database, RotateCcw, ShieldAlert, Terminal } from 'lucide-react';
import {
  MAX_DEPARTMENTS,
  MAX_DEPENDENCIES,
  MAX_TASKS,
  scheduleFestival,
  type DependencyEdge,
  type ScheduleResult,
  type TaskNode,
} from '../engine/scheduler';
import {
  IMPOSSIBLE_DEMO_DEPENDENCIES,
  IMPOSSIBLE_DEMO_TASKS,
  VALID_DEMO_DEPENDENCIES,
  VALID_DEMO_TASKS,
  type NodePosition,
  type ToastItem,
} from '../types/festival';
import { DependencyLab } from './DependencyLab';
import { InteractiveGraph } from './InteractiveGraph';
import { MagneticButton } from './MagneticButton';
import { ScheduleOutput } from './ScheduleOutput';
import { TaskStudio } from './TaskStudio';

const STORAGE_KEY_TASKS = 'festival-os:v1:tasks';
const STORAGE_KEY_DEPS = 'festival-os:v1:deps';
const STORAGE_KEY_POS = 'festival-os:v1:positions';

interface PlannerWorkspaceProps {
  onNotify: (toast: Omit<ToastItem, 'id'>) => void;
}

type WorkspaceNav = 'PLANNER' | 'GRAPH' | 'SCHEDULE';

export function PlannerWorkspace({ onNotify }: PlannerWorkspaceProps) {
  const [tasks, setTasks] = useState<TaskNode[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TASKS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return VALID_DEMO_TASKS;
  });

  const [dependencies, setDependencies] = useState<DependencyEdge[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DEPS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return VALID_DEMO_DEPENDENCIES;
  });

  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_POS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return {};
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResult | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isComputing, setIsComputing] = useState(false);
  const [activeSweepIds, setActiveSweepIds] = useState<string[]>([]);
  const [activeNav, setActiveNav] = useState<WorkspaceNav>('PLANNER');

  const sweepTimersRef = useRef<number[]>([]);

  const clearSweepTimers = useCallback(() => {
    sweepTimersRef.current.forEach((id) => window.clearTimeout(id));
    sweepTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearSweepTimers();
  }, [clearSweepTimers]);

  // Persist workspace state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
      localStorage.setItem(STORAGE_KEY_DEPS, JSON.stringify(dependencies));
      localStorage.setItem(STORAGE_KEY_POS, JSON.stringify(nodePositions));
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks, dependencies, nodePositions]);

  // Ordered unique departments
  const orderedDepartments = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const t of tasks) {
      if (!seen.has(t.department)) {
        seen.add(t.department);
        list.push(t.department);
      }
    }
    return list;
  }, [tasks]);

  const markModified = () => {
    if (scheduleResult) setHasUnsavedChanges(true);
  };

  const handleAddTask = (rawId: string, rawDept: string): { ok: boolean; error?: string } => {
    const id = rawId.trim();
    const department = rawDept.trim().toUpperCase();

    if (!id) {
      return { ok: false, error: 'Task ID cannot be empty.' };
    }
    if (!department) {
      return { ok: false, error: 'Department name cannot be empty.' };
    }
    if (tasks.length >= MAX_TASKS) {
      return { ok: false, error: `Maximum limit of ${MAX_TASKS} tasks reached.` };
    }
    if (tasks.some((t) => t.id.toLowerCase() === id.toLowerCase())) {
      return { ok: false, error: `Duplicate task ID "${id}". Every task ID must be unique.` };
    }
    if (!orderedDepartments.includes(department) && orderedDepartments.length >= MAX_DEPARTMENTS) {
      return {
        ok: false,
        error: `Maximum limit of ${MAX_DEPARTMENTS} departments reached.`,
      };
    }

    setTasks((prev) => [...prev, { id, department }]);
    markModified();
    onNotify({
      kind: 'success',
      title: `Task ${id} added`,
      detail: `Assigned to ${department}`,
    });
    return { ok: true };
  };

  const handleDeleteTask = (id: string) => {
    const removedDeps = dependencies.filter((d) => d.from === id || d.to === id).length;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setDependencies((prev) => prev.filter((d) => d.from !== id && d.to !== id));
    setNodePositions((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (selectedNodeId === id) setSelectedNodeId(null);
    markModified();
    onNotify({
      kind: 'info',
      title: `Task ${id} removed`,
      detail:
        removedDeps > 0
          ? `${removedDeps} connected ${removedDeps === 1 ? 'dependency' : 'dependencies'} cleared`
          : undefined,
    });
  };

  const handleAddDependency = (rawFrom: string, rawTo: string): { ok: boolean; error?: string } => {
    const from = rawFrom.trim();
    const to = rawTo.trim();

    if (!from || !to) {
      return { ok: false, error: 'Select both a prerequisite task and a dependent task.' };
    }
    if (from === to) {
      return { ok: false, error: `Self-dependency rejected (${from} → ${to}).` };
    }
    const existsFrom = tasks.some((t) => t.id === from);
    const existsTo = tasks.some((t) => t.id === to);
    if (!existsFrom || !existsTo) {
      return { ok: false, error: 'Both tasks must exist in the Task Studio.' };
    }
    if (dependencies.some((d) => d.from === from && d.to === to)) {
      return { ok: false, error: `Dependency ${from} → ${to} already exists.` };
    }
    if (dependencies.length >= MAX_DEPENDENCIES) {
      return { ok: false, error: `Maximum limit of ${MAX_DEPENDENCIES} dependencies reached.` };
    }

    setDependencies((prev) => [...prev, { from, to }]);
    markModified();
    onNotify({
      kind: 'success',
      title: `Linked ${from} → ${to}`,
    });
    return { ok: true };
  };

  const handleDeleteDependency = (from: string, to: string) => {
    setDependencies((prev) => prev.filter((d) => !(d.from === from && d.to === to)));
    markModified();
    onNotify({
      kind: 'info',
      title: `Removed ${from} → ${to}`,
    });
  };

  const handleUpdateNodePosition = useCallback((id: string, pos: NodePosition) => {
    setNodePositions((prev) => ({ ...prev, [id]: pos }));
  }, []);

  const handleResetLayout = () => {
    setNodePositions({});
    onNotify({
      kind: 'info',
      title: 'Graph auto-layout restored',
    });
  };

  const handleLoadValidDemo = () => {
    clearSweepTimers();
    setActiveSweepIds([]);
    setTasks(VALID_DEMO_TASKS);
    setDependencies(VALID_DEMO_DEPENDENCIES);
    setNodePositions({});
    setSelectedNodeId(null);
    setScheduleResult(null);
    setHasUnsavedChanges(false);
    onNotify({
      kind: 'info',
      title: 'Demo Data loaded',
      detail: 'PREPARATION, SOUND, and LIGHTING tasks ready to edit or solve.',
    });
  };

  const handleLoadImpossibleDemo = () => {
    clearSweepTimers();
    setActiveSweepIds([]);
    setTasks(IMPOSSIBLE_DEMO_TASKS);
    setDependencies(IMPOSSIBLE_DEMO_DEPENDENCIES);
    setNodePositions({});
    setSelectedNodeId(null);
    setScheduleResult(null);
    setHasUnsavedChanges(false);
    onNotify({
      kind: 'warning',
      title: 'Impossible Case loaded',
      detail: 'A1 → B1 → A2 breaks DEPARTMENT A contiguity.',
    });
  };

  const handleResetPlanner = () => {
    clearSweepTimers();
    setActiveSweepIds([]);
    setTasks([]);
    setDependencies([]);
    setNodePositions({});
    setSelectedNodeId(null);
    setScheduleResult(null);
    setHasUnsavedChanges(false);
    onNotify({
      kind: 'info',
      title: 'Planner reset',
      detail: 'All tasks and dependencies cleared.',
    });
  };

  const handleGenerateSchedule = () => {
    clearSweepTimers();
    setActiveSweepIds([]);
    setIsComputing(true);

    // Run the real grouped topological sorting algorithm right now
    const computed = scheduleFestival(tasks, dependencies);

    const finishRun = () => {
      setIsComputing(false);
      setScheduleResult(computed);
      setHasUnsavedChanges(false);

      if (computed.status === 'SUCCESS') {
        onNotify({
          kind: 'success',
          title: 'Plan successfully generated',
          detail: `${computed.departmentBlocks.length} blocks · ${computed.flattenedOrder.length} tasks`,
        });

        // Animate graph nodes progressively in the actual topological order
        const limitSweep = computed.flattenedOrder.slice(0, 30);
        limitSweep.forEach((taskId, i) => {
          const tId = window.setTimeout(() => {
            setActiveSweepIds((prev) => [...prev, taskId]);
          }, i * 75);
          sweepTimersRef.current.push(tId);
        });
        const clearId = window.setTimeout(() => {
          setActiveSweepIds([]);
        }, limitSweep.length * 75 + 900);
        sweepTimersRef.current.push(clearId);
      } else if (computed.status === 'IMPOSSIBLE') {
        onNotify({
          kind: 'error',
          title: 'Plan could not be generated',
          detail: computed.summaryReason,
        });
      } else {
        onNotify({
          kind: 'warning',
          title: 'Empty planner',
          detail: computed.message,
        });
      }
    };

    // Short, purposeful transition (longer only if tasks exist so UI reveals cleanly)
    const delayMs = tasks.length === 0 ? 120 : 320;
    const timer = window.setTimeout(finishRun, delayMs);
    sweepTimersRef.current.push(timer);
  };

  const handleExportTxt = () => {
    if (!scheduleResult || scheduleResult.status !== 'SUCCESS') return;
    const lines: string[] = [
      'FESTIVAL OS — EXECUTION PLAN',
      '============================',
      `Generated: ${new Date().toISOString()}`,
      `Tasks: ${scheduleResult.metrics.totalTasks}`,
      `Departments: ${scheduleResult.metrics.totalDepartments}`,
      `Dependencies: ${scheduleResult.metrics.uniqueDependencies}`,
      '',
      'DEPARTMENT BLOCKS:',
    ];

    scheduleResult.departmentBlocks.forEach((block, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      lines.push(`${num} / ${block.department}`);
      lines.push(`    ${block.tasks.join(' -> ')}`);
    });

    lines.push('');
    lines.push('FINAL UNINTERRUPTED ORDER:');
    lines.push(scheduleResult.flattenedOrder.join(' -> '));
    lines.push('');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'festival-os-schedule.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onNotify({
      kind: 'success',
      title: 'Schedule exported',
      detail: 'Saved as festival-os-schedule.txt',
    });
  };

  const scrollToRegion = (nav: WorkspaceNav) => {
    setActiveNav(nav);
    const targetId =
      nav === 'PLANNER' ? 'planner' : nav === 'GRAPH' ? 'graph-panel' : 'schedule-panel';
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const statusIndicator = isComputing
    ? { label: 'SOLVING DAG', color: '#FFBE55' }
    : scheduleResult?.status === 'IMPOSSIBLE' && !hasUnsavedChanges
      ? { label: 'CONFLICT DETECTED', color: '#FF6868' }
      : scheduleResult?.status === 'SUCCESS' && !hasUnsavedChanges
        ? { label: 'PLAN VERIFIED', color: '#75E0B3' }
        : { label: 'SYSTEM READY', color: '#75E0B3' };

  return (
    <section id="planner" className="planner-section" aria-label="Festival Planner Workspace">
      {/* Compact Sticky Workspace Header */}
      <header className="workspace-header">
        <div className="workspace-header__inner">
          <div className="workspace-brand">
            <span className="workspace-brand__mark" />
            <span className="font-display workspace-brand__name">FESTIVAL OS</span>
          </div>

          <nav className="workspace-nav" aria-label="Workspace regions">
            {(['PLANNER', 'GRAPH', 'SCHEDULE'] as WorkspaceNav[]).map((item) => (
              <button
                key={item}
                type="button"
                data-cursor="button"
                onClick={() => scrollToRegion(item)}
                className={`workspace-nav__link font-mono-code ${
                  activeNav === item ? 'is-active' : ''
                }`}
              >
                {item}
              </button>
            ))}
          </nav>

          <div className="system-status font-mono-code" aria-live="polite">
            <motion.span
              className="system-status__dot"
              style={{ backgroundColor: statusIndicator.color }}
              animate={{ opacity: [0.45, 1, 0.45], scale: [1, 1.18, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span>{statusIndicator.label}</span>
          </div>
        </div>
      </header>

      <div className="section-shell planner-shell">
        {/* Workspace Control Bar */}
        <div className="workspace-toolbar">
          <div className="workspace-toolbar__intro">
            <span className="font-mono-code section-kicker">WORKSPACE // PLANNER STUDIO</span>
            <h2 className="workspace-title font-display" data-cursor="text">
              Orchestrate Your Festival Graph
            </h2>
          </div>

          <div className="workspace-toolbar__presets">
            <MagneticButton variant="secondary" onClick={handleLoadValidDemo}>
              <Database size={14} />
              <span>DEMO DATA</span>
            </MagneticButton>
            <MagneticButton variant="danger" onClick={handleLoadImpossibleDemo}>
              <ShieldAlert size={14} />
              <span>IMPOSSIBLE CASE</span>
            </MagneticButton>
            <MagneticButton variant="ghost" onClick={handleResetPlanner}>
              <RotateCcw size={14} />
              <span>RESET PLANNER</span>
            </MagneticButton>
          </div>
        </div>

        {/* Asymmetric Split Workspace */}
        <div className="workspace-asymmetric-grid">
          <div className="workspace-left-rail">
            <TaskStudio
              tasks={tasks}
              dependencies={dependencies}
              orderedDepartments={orderedDepartments}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
            />

            <DependencyLab
              tasks={tasks}
              dependencies={dependencies}
              orderedDepartments={orderedDepartments}
              onAddDependency={handleAddDependency}
              onDeleteDependency={handleDeleteDependency}
            />
          </div>

          <div className="workspace-right-stage">
            <InteractiveGraph
              tasks={tasks}
              dependencies={dependencies}
              orderedDepartments={orderedDepartments}
              nodePositions={nodePositions}
              onUpdateNodePosition={handleUpdateNodePosition}
              onResetLayout={handleResetLayout}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              scheduleResult={hasUnsavedChanges ? null : scheduleResult}
              activeSweepIds={activeSweepIds}
            />

            <ScheduleOutput
              result={scheduleResult}
              orderedDepartments={orderedDepartments}
              isComputing={isComputing}
              hasUnsavedChanges={hasUnsavedChanges}
              onGenerate={handleGenerateSchedule}
              onExportTxt={handleExportTxt}
              onLoadValidDemo={handleLoadValidDemo}
            />
          </div>
        </div>

        {/* Concise Algorithm Explainability Footer Card inside Workspace */}
        <aside className="algo-footnote surface-panel">
          <div className="algo-footnote__icon">
            <Terminal size={16} color="#FFBE55" />
          </div>
          <div className="algo-footnote__text">
            <span className="font-mono-code algo-footnote__label">
              ENGINE NOTE // TWO-LEVEL KAHN TOPOLOGICAL SORT
            </span>
            <p>
              Every run builds a <strong>Department DAG</strong> from cross-department edges and
              individual <strong>Task DAGs</strong> per department from internal edges, deduplicates
              all edges, and executes Kahn’s indegree-queue sort at both levels in{' '}
              <code className="font-mono-code">O(V + E)</code> time. A cycle at either level proves
              contiguous scheduling is mathematically impossible.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
