import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowLeftRight, ArrowRight, Link2, Trash2 } from 'lucide-react';
import { MAX_DEPENDENCIES, type DependencyEdge, type TaskNode } from '../engine/scheduler';
import { getDepartmentAccent } from '../types/festival';
import { MagneticButton } from './MagneticButton';

interface DependencyLabProps {
  tasks: TaskNode[];
  dependencies: DependencyEdge[];
  orderedDepartments: string[];
  onAddDependency: (from: string, to: string) => { ok: boolean; error?: string };
  onDeleteDependency: (from: string, to: string) => void;
}

export function DependencyLab({
  tasks,
  dependencies,
  orderedDepartments,
  onAddDependency,
  onDeleteDependency,
}: DependencyLabProps) {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const taskDeptMap = new Map(tasks.map((t) => [t.id, t.department]));

  useEffect(() => {
    if (fromId && !taskDeptMap.has(fromId)) setFromId('');
    if (toId && !taskDeptMap.has(toId)) setToId('');
  }, [tasks, fromId, toId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddDependency(fromId, toId);
    if (!res.ok) {
      setInlineError(res.error ?? 'Invalid dependency.');
      return;
    }
    setInlineError(null);
  };

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
    setInlineError(null);
  };

  return (
    <section className="studio-panel surface-panel" aria-label="Dependency Lab">
      <div className="panel-header">
        <div>
          <span className="font-mono-code panel-kicker">02 // DEPENDENCY LAB</span>
          <h3 className="panel-title font-display">Execution Edges</h3>
        </div>
        <span className="font-mono-code panel-limit">
          {dependencies.length}/{MAX_DEPENDENCIES} EDGES
        </span>
      </div>

      <form className="studio-form" onSubmit={handleSubmit} noValidate>
        <div className="dep-selectors">
          <div className="field-group">
            <label htmlFor="prereq-select" className="field-label font-mono-code">
              PREREQUISITE
            </label>
            <select
              id="prereq-select"
              value={fromId}
              onChange={(e) => {
                setFromId(e.target.value);
                if (inlineError) setInlineError(null);
              }}
              className="studio-select font-mono-code"
              disabled={tasks.length === 0}
            >
              <option value="">Select task...</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} ({t.department})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            data-cursor="button"
            className="dep-swap-btn"
            onClick={handleSwap}
            title="Swap prerequisite and dependent"
            aria-label="Swap prerequisite and dependent"
            disabled={tasks.length < 2}
          >
            <ArrowLeftRight size={14} />
          </button>

          <div className="field-group">
            <label htmlFor="dependent-select" className="field-label font-mono-code">
              DEPENDENT
            </label>
            <select
              id="dependent-select"
              value={toId}
              onChange={(e) => {
                setToId(e.target.value);
                if (inlineError) setInlineError(null);
              }}
              className="studio-select font-mono-code"
              disabled={tasks.length === 0}
            >
              <option value="">Select task...</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} ({t.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        <AnimatePresence>
          {inlineError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="inline-validation"
            >
              <AlertCircle size={14} />
              <span>{inlineError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <MagneticButton
          type="submit"
          variant="secondary"
          className="studio-submit-btn"
          disabled={tasks.length < 2}
        >
          <Link2 size={15} />
          <span>ADD DEPENDENCY</span>
        </MagneticButton>
      </form>

      {/* Dependency List */}
      <div className="roster-scroll dep-list-scroll">
        {dependencies.length === 0 ? (
          <div className="empty-mini-state">
            <p className="font-mono-code">NO DEPENDENCIES LINKED</p>
            <span>Select a prerequisite and dependent task above to create directed edges.</span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {dependencies.map((dep) => {
              const fromDept = taskDeptMap.get(dep.from) ?? '';
              const toDept = taskDeptMap.get(dep.to) ?? '';
              const isCross = fromDept !== toDept;
              const fromAccent = getDepartmentAccent(fromDept, orderedDepartments);
              const toAccent = getDepartmentAccent(toDept, orderedDepartments);

              return (
                <motion.div
                  key={`${dep.from}->${dep.to}`}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className="dep-row"
                >
                  <div className="dep-row__flow">
                    <span
                      className="dep-node-badge font-mono-code"
                      style={{ borderColor: fromAccent.border, color: fromAccent.tagText }}
                    >
                      {dep.from}
                    </span>
                    <ArrowRight size={13} color={isCross ? '#B9A7FF' : '#A39AAD'} />
                    <span
                      className="dep-node-badge font-mono-code"
                      style={{ borderColor: toAccent.border, color: toAccent.tagText }}
                    >
                      {dep.to}
                    </span>
                    <span
                      className={`dep-type-tag font-mono-code ${isCross ? 'is-cross' : 'is-internal'}`}
                    >
                      {isCross ? 'CROSS-DEPT' : 'INTERNAL'}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-cursor="button"
                    aria-label={`Remove dependency ${dep.from} to ${dep.to}`}
                    className="dep-row__delete"
                    onClick={() => onDeleteDependency(dep.from, dep.to)}
                  >
                    <Trash2 size={13} />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}
