import { describe, expect, it } from 'vitest';
import {
  scheduleFestival,
  verifyScheduleValidity,
  type DependencyEdge,
  type TaskNode,
} from './scheduler';

describe('Festival OS Grouped Topological Scheduler', () => {
  it('handles empty input gracefully', () => {
    const res = scheduleFestival([], []);
    expect(res.status).toBe('EMPTY');
    expect(res.metrics.totalTasks).toBe(0);
  });

  it('solves the canonical festival demo case accurately', () => {
    const tasks: TaskNode[] = [
      { id: 'P', department: 'PREPARATION' },
      { id: 'S1', department: 'SOUND' },
      { id: 'S2', department: 'SOUND' },
      { id: 'L1', department: 'LIGHTING' },
      { id: 'L2', department: 'LIGHTING' },
    ];
    const deps: DependencyEdge[] = [
      { from: 'P', to: 'S1' },
      { from: 'S1', to: 'S2' },
      { from: 'S2', to: 'L1' },
      { from: 'L1', to: 'L2' },
    ];

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('SUCCESS');
    if (res.status !== 'SUCCESS') return;

    expect(res.departmentBlocks).toEqual([
      { department: 'PREPARATION', tasks: ['P'] },
      { department: 'SOUND', tasks: ['S1', 'S2'] },
      { department: 'LIGHTING', tasks: ['L1', 'L2'] },
    ]);
    expect(res.flattenedOrder).toEqual(['P', 'S1', 'S2', 'L1', 'L2']);
    expect(verifyScheduleValidity(tasks, deps, res.flattenedOrder)).toEqual({ valid: true });
  });

  it('detects the impossible contiguity conflict (A1 -> B1 -> A2)', () => {
    const tasks: TaskNode[] = [
      { id: 'A1', department: 'DEPARTMENT A' },
      { id: 'A2', department: 'DEPARTMENT A' },
      { id: 'B1', department: 'DEPARTMENT B' },
    ];
    const deps: DependencyEdge[] = [
      { from: 'A1', to: 'B1' },
      { from: 'B1', to: 'A2' },
    ];

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('IMPOSSIBLE');
    if (res.status !== 'IMPOSSIBLE') return;

    expect(res.conflicts[0].type).toBe('CROSS_DEPARTMENT_CYCLE');
    expect(res.conflicts[0].cyclePath).toContain('DEPARTMENT A');
    expect(res.conflicts[0].cyclePath).toContain('DEPARTMENT B');
  });

  it('detects internal task cycles within a single department', () => {
    const tasks: TaskNode[] = [
      { id: 'S1', department: 'SOUND' },
      { id: 'S2', department: 'SOUND' },
      { id: 'S3', department: 'SOUND' },
      { id: 'P1', department: 'PREP' },
    ];
    const deps: DependencyEdge[] = [
      { from: 'P1', to: 'S1' },
      { from: 'S1', to: 'S2' },
      { from: 'S2', to: 'S3' },
      { from: 'S3', to: 'S1' },
    ];

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('IMPOSSIBLE');
    if (res.status !== 'IMPOSSIBLE') return;

    expect(res.conflicts.some((c) => c.type === 'INTERNAL_TASK_CYCLE' && c.department === 'SOUND')).toBe(
      true
    );
  });

  it('detects multi-department cross-cycles (3 departments)', () => {
    const tasks: TaskNode[] = [
      { id: 'A1', department: 'ALPHA' },
      { id: 'B1', department: 'BETA' },
      { id: 'C1', department: 'GAMMA' },
    ];
    const deps: DependencyEdge[] = [
      { from: 'A1', to: 'B1' },
      { from: 'B1', to: 'C1' },
      { from: 'C1', to: 'A1' },
    ];

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('IMPOSSIBLE');
    if (res.status !== 'IMPOSSIBLE') return;

    expect(res.conflicts[0].type).toBe('CROSS_DEPARTMENT_CYCLE');
  });

  it('handles single-task departments, independent tasks, and duplicate dependencies', () => {
    const tasks: TaskNode[] = [
      { id: 'T1', department: 'STAGE' },
      { id: 'T2', department: 'STAGE' },
      { id: 'T3', department: 'SECURITY' },
      { id: 'T4', department: 'CATERING' },
      { id: 'T5', department: 'LIGHTING' },
    ];
    const deps: DependencyEdge[] = [
      { from: 'T1', to: 'T2' },
      { from: 'T1', to: 'T2' }, // duplicate
      { from: 'T2', to: 'T5' },
      { from: 'T2', to: 'T5' }, // duplicate
    ];

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('SUCCESS');
    if (res.status !== 'SUCCESS') return;

    expect(res.metrics.uniqueDependencies).toBe(2);
    expect(verifyScheduleValidity(tasks, deps, res.flattenedOrder)).toEqual({ valid: true });
  });

  it('handles maximum scale: 300 tasks, 15 departments, 600 dependencies', () => {
    const tasks: TaskNode[] = [];
    const deps: DependencyEdge[] = [];

    for (let d = 0; d < 15; d++) {
      const dept = `DEPT_${d + 1}`;
      for (let t = 0; t < 20; t++) {
        tasks.push({ id: `T_${d}_${t}`, department: dept });
      }
    }

    // 19 internal edges per dept = 285 edges, plus cross-dept forward edges up to 600
    for (let d = 0; d < 15; d++) {
      for (let t = 0; t < 19; t++) {
        deps.push({ from: `T_${d}_${t}`, to: `T_${d}_${t + 1}` });
      }
    }
    let idx = 0;
    while (deps.length < 600) {
      const d1 = idx % 14;
      const d2 = d1 + 1 + (idx % (14 - d1));
      const t1 = idx % 20;
      const t2 = (idx * 3) % 20;
      deps.push({ from: `T_${d1}_${t1}`, to: `T_${d2}_${t2}` });
      idx++;
    }

    const res = scheduleFestival(tasks, deps);
    expect(res.status).toBe('SUCCESS');
    if (res.status !== 'SUCCESS') return;

    expect(res.flattenedOrder.length).toBe(300);
    expect(res.departmentBlocks.length).toBe(15);
    expect(res.metrics.executionTimeMs).toBeLessThan(50);
    expect(verifyScheduleValidity(tasks, deps, res.flattenedOrder)).toEqual({ valid: true });
  });
});
