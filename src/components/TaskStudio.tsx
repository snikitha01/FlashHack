import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { MAX_DEPARTMENTS, MAX_TASKS, type DependencyEdge, type TaskNode } from '../engine/scheduler';
import { getDepartmentAccent } from '../types/festival';
import { MagneticButton } from './MagneticButton';

interface TaskStudioProps {
  tasks: TaskNode[];
  dependencies: DependencyEdge[];
  orderedDepartments: string[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
  onAddTask: (id: string, department: string) => { ok: boolean; error?: string };
  onDeleteTask: (id: string) => void;
}

export function TaskStudio({
  tasks,
  dependencies,
  orderedDepartments,
  selectedNodeId,
  onSelectNode,
  onAddTask,
  onDeleteTask,
}: TaskStudioProps) {
  const [taskIdInput, setTaskIdInput] = useState('');
  const [deptInput, setDeptInput] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddTask(taskIdInput, deptInput);
    if (!res.ok) {
      setInlineError(res.error ?? 'Invalid task input.');
      return;
    }
    setInlineError(null);
    setTaskIdInput('');
  };

  // Group tasks by department preserving department order
  const tasksByDept = new Map<string, TaskNode[]>();
  for (const dept of orderedDepartments) {
    tasksByDept.set(dept, []);
  }
  for (const task of tasks) {
    if (!tasksByDept.has(task.department)) {
      tasksByDept.set(task.department, []);
    }
    tasksByDept.get(task.department)!.push(task);
  }

  return (
    <section className="studio-panel surface-panel" aria-label="Task Studio">
      <div className="panel-header">
        <div>
          <span className="font-mono-code panel-kicker">01 // TASK STUDIO</span>
          <h3 className="panel-title font-display">Departments &amp; Tasks</h3>
        </div>
        <span className="font-mono-code panel-limit">
          {tasks.length}/{MAX_TASKS} TASKS · {orderedDepartments.length}/{MAX_DEPARTMENTS} DEPTS
        </span>
      </div>

      {/* Live Statistics Strip */}
      <div className="stats-strip">
        <div className="stat-cell">
          <span className="stat-cell__label font-mono-code">TOTAL TASKS</span>
          <span className="stat-cell__value font-display">{tasks.length}</span>
        </div>
        <div className="stat-cell">
          <span className="stat-cell__label font-mono-code">DEPARTMENTS</span>
          <span className="stat-cell__value font-display" style={{ color: '#FFBE55' }}>
            {orderedDepartments.length}
          </span>
        </div>
        <div className="stat-cell">
          <span className="stat-cell__label font-mono-code">DEPENDENCIES</span>
          <span className="stat-cell__value font-display" style={{ color: '#B9A7FF' }}>
            {dependencies.length}
          </span>
        </div>
      </div>

      {/* Task Entry Form */}
      <form className="studio-form" onSubmit={handleSubmit} noValidate>
        <div className="studio-form__fields">
          <div className="field-group">
            <label htmlFor="task-id-input" className="field-label font-mono-code">
              TASK ID
            </label>
            <input
              id="task-id-input"
              type="text"
              value={taskIdInput}
              onChange={(e) => {
                setTaskIdInput(e.target.value);
                if (inlineError) setInlineError(null);
              }}
              placeholder="e.g. S1"
              maxLength={24}
              autoComplete="off"
              className="studio-input font-mono-code"
            />
          </div>

          <div className="field-group">
            <label htmlFor="dept-name-input" className="field-label font-mono-code">
              DEPARTMENT
            </label>
            <input
              id="dept-name-input"
              type="text"
              value={deptInput}
              onChange={(e) => {
                setDeptInput(e.target.value);
                if (inlineError) setInlineError(null);
              }}
              placeholder="e.g. SOUND"
              maxLength={32}
              autoComplete="off"
              className="studio-input"
            />
          </div>
        </div>

        {/* Quick-select existing departments */}
        {orderedDepartments.length > 0 && (
          <div className="dept-quick-picks" aria-label="Existing departments">
            <span className="font-mono-code dept-quick-picks__label">QUICK DEPT:</span>
            {orderedDepartments.map((dept) => {
              const accent = getDepartmentAccent(dept, orderedDepartments);
              const isSelected = deptInput.trim().toUpperCase() === dept.toUpperCase();
              return (
                <button
                  key={dept}
                  type="button"
                  data-cursor="button"
                  onClick={() => {
                    setDeptInput(dept);
                    if (inlineError) setInlineError(null);
                  }}
                  className={`dept-pick-chip font-mono-code ${isSelected ? 'is-selected' : ''}`}
                  style={{
                    borderColor: isSelected ? accent.hex : accent.border,
                    backgroundColor: isSelected ? accent.softBg : 'transparent',
                    color: accent.tagText,
                  }}
                >
                  {dept}
                </button>
              );
            })}
          </div>
        )}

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

        <MagneticButton type="submit" variant="primary" className="studio-submit-btn">
          <Plus size={15} />
          <span>ADD TASK</span>
        </MagneticButton>
      </form>

      {/* Grouped Department & Task Roster */}
      <div className="roster-scroll">
        {tasks.length === 0 ? (
          <div className="empty-mini-state">
            <p className="font-mono-code">NO TASKS DEFINED</p>
            <span>Add a task above or load Demo Data to populate departments.</span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {orderedDepartments.map((dept) => {
              const deptTasks = tasksByDept.get(dept) ?? [];
              const accent = getDepartmentAccent(dept, orderedDepartments);
              return (
                <motion.div
                  key={dept}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="dept-group-card"
                  style={{ borderLeftColor: accent.hex }}
                >
                  <div className="dept-group-card__head">
                    <div className="dept-group-card__title-wrap">
                      <span
                        className="dept-dot"
                        style={{ backgroundColor: accent.hex }}
                        aria-hidden="true"
                      />
                      <span className="dept-group-card__name font-mono-code">{dept}</span>
                    </div>
                    <span
                      className="dept-group-card__count font-mono-code"
                      style={{ color: accent.tagText }}
                    >
                      {deptTasks.length} {deptTasks.length === 1 ? 'TASK' : 'TASKS'}
                    </span>
                  </div>

                  <div className="dept-task-list">
                    <AnimatePresence initial={false}>
                      {deptTasks.map((task) => {
                        const isSelected = selectedNodeId === task.id;
                        return (
                          <motion.div
                            key={task.id}
                            layout
                            initial={{ opacity: 0, scale: 0.88 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.84 }}
                            transition={{ duration: 0.2 }}
                            className={`task-pill ${isSelected ? 'is-selected' : ''}`}
                            style={{
                              borderColor: isSelected ? accent.hex : 'rgba(255,255,255,0.1)',
                              backgroundColor: isSelected ? accent.softBg : 'var(--bg-elevated)',
                            }}
                          >
                            <button
                              type="button"
                              data-cursor="node"
                              className="task-pill__select font-mono-code"
                              onClick={() => onSelectNode(isSelected ? null : task.id)}
                              title={`Inspect task ${task.id}`}
                            >
                              {task.id}
                            </button>
                            <button
                              type="button"
                              data-cursor="button"
                              aria-label={`Delete task ${task.id}`}
                              className="task-pill__delete"
                              onClick={() => onDeleteTask(task.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}
