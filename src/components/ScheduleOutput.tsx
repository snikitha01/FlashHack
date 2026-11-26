import { motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  Play,
  Sparkles,
} from 'lucide-react';
import type { ScheduleResult } from '../engine/scheduler';
import { getDepartmentAccent } from '../types/festival';
import { MagneticButton } from './MagneticButton';

interface ScheduleOutputProps {
  result: ScheduleResult | null;
  orderedDepartments: string[];
  isComputing: boolean;
  hasUnsavedChanges: boolean;
  onGenerate: () => void;
  onExportTxt: () => void;
  onLoadValidDemo: () => void;
}

export function ScheduleOutput({
  result,
  orderedDepartments,
  isComputing,
  hasUnsavedChanges,
  onGenerate,
  onExportTxt,
  onLoadValidDemo,
}: ScheduleOutputProps) {
  return (
    <section id="schedule-panel" className="schedule-section surface-panel" aria-label="Schedule Output">
      {/* Action Header */}
      <div className="schedule-header">
        <div>
          <span className="font-mono-code panel-kicker">04 // SCHEDULE ENGINE</span>
          <h3 className="panel-title font-display">Circular Execution Plan</h3>
        </div>

        <div className="schedule-header__actions">
          <MagneticButton
            variant="ghost"
            onClick={onExportTxt}
            disabled={!result || result.status !== 'SUCCESS'}
          >
            <Download size={15} />
            <span>EXPORT TXT</span>
          </MagneticButton>

          <MagneticButton
            variant="mint"
            onClick={onGenerate}
            disabled={isComputing}
          >
            {isComputing ? <Cpu size={16} /> : <Play size={15} />}
            <span>{isComputing ? 'SOLVING TOPOLOGY...' : 'GENERATE FESTIVAL PLAN'}</span>
          </MagneticButton>
        </div>
      </div>

      {/* Stale Notice when edits occurred after last run */}
      {result && hasUnsavedChanges && (
        <div className="schedule-stale-banner font-mono-code">
          <span>GRAPH MODIFIED SINCE LAST RUN — CLICK “GENERATE FESTIVAL PLAN” TO RECOMPUTE</span>
        </div>
      )}

      {/* Output States (direct keyed transitions without mode="wait" lockups) */}
      {isComputing ? (
        <motion.div
          key="computing"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="schedule-state schedule-state--computing"
        >
          <div className="computing-bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <p className="font-mono-code">
            RUNNING TWO-LEVEL KAHN TOPOLOGICAL SORT ON DEPARTMENT &amp; TASK GRAPHS...
          </p>
        </motion.div>
      ) : !result ? (
        <motion.div
          key="idle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="schedule-state schedule-state--empty"
        >
          <Sparkles size={22} color="#B9A7FF" />
          <h4 className="font-display">Ready to Compute Execution Order</h4>
          <p>
            Click <strong>GENERATE FESTIVAL PLAN</strong> to verify department contiguity, detect
            cycles, and produce an uninterrupted festival schedule.
          </p>
        </motion.div>
      ) : result.status === 'EMPTY' ? (
        <motion.div
          key="empty"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="schedule-state schedule-state--empty"
        >
          <h4 className="font-display">No Festival Tasks Defined</h4>
          <p>{result.message}</p>
          <MagneticButton variant="secondary" onClick={onLoadValidDemo}>
            <span>LOAD DEMO DATA</span>
            <ArrowRight size={15} />
          </MagneticButton>
        </motion.div>
      ) : result.status === 'IMPOSSIBLE' ? (
        <motion.div
          key="impossible"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="schedule-result schedule-result--impossible"
          role="alert"
        >
          <div className="result-banner result-banner--error">
            <div className="result-banner__title-row">
              <AlertOctagon size={20} color="#FF6868" />
              <span className="font-mono-code result-badge result-badge--error">
                IMPOSSIBLE
              </span>
            </div>
            <h4 className="font-display result-heading">PLAN COULD NOT BE GENERATED</h4>
            <p className="result-subcopy">
              These constraints cannot be satisfied while preserving dependency order and
              department grouping.
            </p>
          </div>

          <div className="conflict-diagnostics">
            <span className="font-mono-code conflict-diagnostics__label">
              MATHEMATICAL CONFLICT DIAGNOSTICS
            </span>
            <p className="conflict-diagnostics__summary">{result.summaryReason}</p>

            <div className="conflict-list">
              {result.conflicts.map((conflict, idx) => (
                <div key={idx} className="conflict-card">
                  <span className="font-mono-code conflict-card__type">
                    {conflict.type.replace(/_/g, ' ')}
                    {conflict.department ? ` · ${conflict.department}` : ''}
                  </span>
                  <div className="conflict-card__cycle font-mono-code">
                    {conflict.cyclePath.join(' → ')}
                  </div>
                  <p className="conflict-card__msg">{conflict.message}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key={`success-${result.flattenedOrder.join('-')}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="schedule-result schedule-result--success"
        >
          <div className="result-banner result-banner--success">
            <div className="result-banner__left">
              <div className="result-banner__title-row">
                <CheckCircle2 size={20} color="#75E0B3" />
                <span className="font-mono-code result-badge result-badge--success">
                  VERIFIED VALID SCHEDULE
                </span>
              </div>
              <h4 className="font-display result-heading">PLAN SUCCESSFULLY GENERATED</h4>
            </div>

            <div className="result-metrics font-mono-code">
              <span>{result.departmentBlocks.length} CONTIGUOUS BLOCKS</span>
              <span>{result.flattenedOrder.length} ORDERED TASKS</span>
              <span>{result.metrics.executionTimeMs.toFixed(2)} MS</span>
            </div>
          </div>

          {/* Sequential Department Blocks */}
          <div className="schedule-blocks">
            {result.departmentBlocks.map((block, idx) => {
              const accent = getDepartmentAccent(block.department, orderedDepartments);
              const blockNum = String(idx + 1).padStart(2, '0');
              return (
                <motion.div
                  key={block.department}
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(0.6, idx * 0.1),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="schedule-block-row"
                >
                  <div className="schedule-block-card" style={{ borderLeftColor: accent.hex }}>
                    <div className="schedule-block-card__head">
                      <span
                        className="font-mono-code schedule-block-card__title"
                        style={{ color: accent.tagText }}
                      >
                        {blockNum} / {block.department}
                      </span>
                      <span className="font-mono-code schedule-block-card__count">
                        {block.tasks.length} {block.tasks.length === 1 ? 'TASK' : 'TASKS'}
                      </span>
                    </div>

                    <div className="schedule-block-card__chain">
                      {block.tasks.map((taskId, tIdx) => (
                        <span key={taskId} className="chain-item">
                          <span className="chain-node font-mono-code">{taskId}</span>
                          {tIdx < block.tasks.length - 1 && (
                            <ArrowRight size={14} className="chain-arrow" color="#75E0B3" />
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  {idx < result.departmentBlocks.length - 1 && (
                    <motion.div
                      className="block-connector"
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.3, delay: Math.min(0.65, idx * 0.1 + 0.08) }}
                      aria-hidden="true"
                    >
                      <span className="block-connector__line" />
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Final Flattened Execution Order */}
          <div className="flattened-order-box">
            <span className="font-mono-code flattened-order-box__label">
              FINAL UNINTERRUPTED EXECUTION ORDER
            </span>
            <div className="flattened-order-box__stream font-mono-code">
              {result.flattenedOrder.join(' → ')}
            </div>
          </div>
        </motion.div>
      )}
    </section>
  );
}
