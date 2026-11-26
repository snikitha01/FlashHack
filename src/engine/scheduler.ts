/**
 * Festival OS — Grouped Topological Scheduling Engine
 * ====================================================
 * Solves the "Circular Plan" / Contiguous-Department DAG Scheduling Problem.
 *
 * Formal Problem Statement:
 * Given a set of tasks V where each task u ∈ V belongs to exactly one department dept(u),
 * and a set of directed precedence edges E ⊆ V × V (u → v means u must precede v),
 * find a linear ordering π of V such that:
 *   1. Precedence Constraint: For every edge (u → v) ∈ E, pos(u) < pos(v).
 *   2. Contiguity Constraint: For every department D, the set of tasks { u ∈ V | dept(u) = D }
 *      occupies a single uninterrupted contiguous interval in π.
 *
 * Two-Level Graph Reduction (Quotient / Condensation + Subgraph Decomposition):
 *   Level 1 — Department Graph G_D:
 *     Vertices: distinct departments present in V.
 *     Edges: For every (u → v) ∈ E with dept(u) ≠ dept(v), add directed edge dept(u) → dept(v)
 *            (deduplicated).
 *
 *   Level 2 — Internal Task Graphs G_T(D) for each department D:
 *     Vertices: tasks belonging to department D.
 *     Edges: For every (u → v) ∈ E with dept(u) = dept(v) = D, add directed edge u → v
 *            (deduplicated).
 *
 * Correctness Theorem:
 *   A valid contiguous schedule exists if and only if:
 *     (a) G_D is a Directed Acyclic Graph (DAG), AND
 *     (b) G_T(D) is a DAG for every department D.
 *
 *   Proof sketch:
 *     - Necessity: If a valid schedule exists, every department D forms a contiguous block.
 *       Any cross-department edge u → v forces D(u)'s entire block before D(v)'s entire block,
 *       so G_D cannot contain a cycle. Likewise, internal edges cannot form a cycle in G_T(D).
 *     - Sufficiency: Topologically sorting G_D yields department order D_1, D_2, ..., D_m.
 *       Topologically sorting each G_T(D_i) yields task sequence T_i.
 *       Concatenating T_1 || T_2 || ... || T_m keeps every department contiguous, satisfies
 *       all internal edges within each T_i, and satisfies all cross-department edges because
 *       dept(u) appears strictly before dept(v) in the department topological order.
 *
 * Implementation Notes:
 *   - Uses manually implemented Kahn's algorithm (explicit indegree table + FIFO queue
 *     with head pointer for O(V + E) time complexity, zero third-party graph libraries).
 *   - Supports up to 300 tasks, 600 dependencies, and 15 departments effortlessly.
 */

export const MAX_TASKS = 300;
export const MAX_DEPENDENCIES = 600;
export const MAX_DEPARTMENTS = 15;

export interface TaskNode {
  id: string;
  department: string;
}

export interface DependencyEdge {
  from: string; // Prerequisite task ID
  to: string; // Dependent task ID
}

export interface DepartmentScheduleBlock {
  department: string;
  tasks: string[];
}

export interface AlgorithmTraceStep {
  level: 'DEPARTMENT' | 'TASK';
  department?: string;
  orderedNodes: string[];
}

export interface ConflictDetail {
  type: 'CROSS_DEPARTMENT_CYCLE' | 'INTERNAL_TASK_CYCLE' | 'INVALID_REFERENCE';
  department?: string;
  cyclePath: string[];
  involvedNodes: string[];
  message: string;
}

export interface ScheduleMetrics {
  totalTasks: number;
  totalDepartments: number;
  uniqueDependencies: number;
  crossDepartmentEdges: number;
  internalEdges: number;
  executionTimeMs: number;
}

export type ScheduleResult =
  | {
      status: 'EMPTY';
      metrics: ScheduleMetrics;
      message: string;
    }
  | {
      status: 'SUCCESS';
      departmentBlocks: DepartmentScheduleBlock[];
      flattenedOrder: string[];
      trace: AlgorithmTraceStep[];
      metrics: ScheduleMetrics;
    }
  | {
      status: 'IMPOSSIBLE';
      conflicts: ConflictDetail[];
      summaryReason: string;
      trace: AlgorithmTraceStep[];
      metrics: ScheduleMetrics;
    };

/**
 * Manual implementation of Kahn's Algorithm for topological sorting.
 *
 * Time Complexity: O(|V| + |E|)
 * Space Complexity: O(|V| + |E|)
 *
 * @param nodesOrdered - Deterministic list of vertex IDs.
 * @param adjacency - Directed adjacency list (u -> Set of outgoing neighbors v).
 * @returns Sorted node list if acyclic, plus residual nodes that could not be peeled.
 */
function runKahnsAlgorithm(
  nodesOrdered: string[],
  adjacency: Map<string, Set<string>>
): {
  sorted: string[];
  hasCycle: boolean;
  residualNodes: string[];
} {
  // 1. Initialize indegree map to 0 for every vertex
  const indegree = new Map<string, number>();
  for (const node of nodesOrdered) {
    indegree.set(node, 0);
  }

  // 2. Compute indegrees from deduplicated directed edges
  for (const u of nodesOrdered) {
    const neighbors = adjacency.get(u);
    if (!neighbors) continue;
    for (const v of neighbors) {
      indegree.set(v, (indegree.get(v) ?? 0) + 1);
    }
  }

  // 3. Seed FIFO queue with all vertices having indegree === 0
  const queue: string[] = [];
  for (const node of nodesOrdered) {
    if ((indegree.get(node) ?? 0) === 0) {
      queue.push(node);
    }
  }

  // 4. Process queue using an explicit head pointer (O(1) dequeue)
  const sorted: string[] = [];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    sorted.push(current);

    const neighbors = adjacency.get(current);
    if (!neighbors) continue;

    for (const next of neighbors) {
      const updatedIndegree = (indegree.get(next) ?? 0) - 1;
      indegree.set(next, updatedIndegree);
      if (updatedIndegree === 0) {
        queue.push(next);
      }
    }
  }

  // 5. Any vertex not emitted into `sorted` belongs to or depends on a cycle
  const visitedSet = new Set(sorted);
  const residualNodes = nodesOrdered.filter((n) => !visitedSet.has(n));

  return {
    sorted,
    hasCycle: sorted.length !== nodesOrdered.length,
    residualNodes,
  };
}

/**
 * Extracts one actual simple directed cycle from a residual cyclic subgraph
 * using standard 3-color DFS (0 = unvisited, 1 = visiting/on-stack, 2 = done).
 * Never fabricates edges: traverses only the real adjacency lists of residual nodes.
 */
function findExactCycle(
  residualNodes: string[],
  adjacency: Map<string, Set<string>>
): string[] {
  const residualSet = new Set(residualNodes);
  const color = new Map<string, 0 | 1 | 2>();
  const parent = new Map<string, string | null>();

  for (const node of residualNodes) {
    color.set(node, 0);
    parent.set(node, null);
  }

  for (const start of residualNodes) {
    if (color.get(start) !== 0) continue;

    // Iterative DFS stack storing [node, iterator over neighbors]
    const stack: Array<{ node: string; neighbors: string[]; idx: number }> = [
      {
        node: start,
        neighbors: Array.from(adjacency.get(start) ?? []).filter((n) => residualSet.has(n)),
        idx: 0,
      },
    ];
    color.set(start, 1);

    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (frame.idx < frame.neighbors.length) {
        const next = frame.neighbors[frame.idx++];
        const nextColor = color.get(next) ?? 0;

        if (nextColor === 1) {
          // Found back-edge frame.node -> next: reconstruct exact cycle
          const cycle: string[] = [next];
          let curr: string | null = frame.node;
          while (curr !== null && curr !== next) {
            cycle.push(curr);
            curr = parent.get(curr) ?? null;
          }
          cycle.push(next);
          cycle.reverse();
          return cycle;
        }

        if (nextColor === 0) {
          parent.set(next, frame.node);
          color.set(next, 1);
          stack.push({
            node: next,
            neighbors: Array.from(adjacency.get(next) ?? []).filter((n) => residualSet.has(n)),
            idx: 0,
          });
        }
      } else {
        color.set(frame.node, 2);
        stack.pop();
      }
    }
  }

  return residualNodes;
}

/**
 * Computes a valid contiguous-department festival execution plan,
 * or reports IMPOSSIBLE with mathematically verified conflict details.
 */
export function scheduleFestival(
  tasks: TaskNode[],
  dependencies: DependencyEdge[]
): ScheduleResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const elapsed = () =>
    Math.max(0.01, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);

  // Handle empty input cleanly
  if (tasks.length === 0) {
    return {
      status: 'EMPTY',
      metrics: {
        totalTasks: 0,
        totalDepartments: 0,
        uniqueDependencies: 0,
        crossDepartmentEdges: 0,
        internalEdges: 0,
        executionTimeMs: elapsed(),
      },
      message: 'No tasks have been added yet. Add tasks or load Demo Data to generate a schedule.',
    };
  }

  // Map tasks by ID and group tasks by department (preserving insertion order)
  const taskDeptMap = new Map<string, string>();
  const deptTasksMap = new Map<string, string[]>();
  const departmentList: string[] = [];

  for (const task of tasks) {
    const id = task.id.trim();
    const dept = task.department.trim();
    if (!id || !dept) continue;

    if (taskDeptMap.has(id)) {
      return {
        status: 'IMPOSSIBLE',
        conflicts: [
          {
            type: 'INVALID_REFERENCE',
            cyclePath: [id],
            involvedNodes: [id],
            message: `Duplicate task ID detected: "${id}". Every task ID must be unique.`,
          },
        ],
        summaryReason: `Duplicate task ID "${id}" violates unique task identification.`,
        trace: [],
        metrics: {
          totalTasks: taskDeptMap.size,
          totalDepartments: departmentList.length,
          uniqueDependencies: 0,
          crossDepartmentEdges: 0,
          internalEdges: 0,
          executionTimeMs: elapsed(),
        },
      };
    }

    taskDeptMap.set(id, dept);
    if (!deptTasksMap.has(dept)) {
      deptTasksMap.set(dept, []);
      departmentList.push(dept);
    }
    deptTasksMap.get(dept)!.push(id);
  }

  // Prepare Level 1 (Department DAG) & Level 2 (Per-Department Internal DAG) adjacency maps
  const deptAdj = new Map<string, Set<string>>();
  for (const dept of departmentList) {
    deptAdj.set(dept, new Set<string>());
  }

  const internalTaskAdj = new Map<string, Map<string, Set<string>>>();
  for (const [dept, deptTasks] of deptTasksMap.entries()) {
    const adj = new Map<string, Set<string>>();
    for (const taskId of deptTasks) {
      adj.set(taskId, new Set<string>());
    }
    internalTaskAdj.set(dept, adj);
  }

  // Deduplicate dependency edges and partition into cross-department vs internal edges
  const seenEdgeKeys = new Set<string>();
  let crossDepartmentEdges = 0;
  let internalEdges = 0;

  for (const dep of dependencies) {
    const from = dep.from.trim();
    const to = dep.to.trim();

    if (!taskDeptMap.has(from) || !taskDeptMap.has(to)) {
      const missing = !taskDeptMap.has(from) ? from : to;
      return {
        status: 'IMPOSSIBLE',
        conflicts: [
          {
            type: 'INVALID_REFERENCE',
            cyclePath: [from, to],
            involvedNodes: [from, to],
            message: `Dependency "${from} → ${to}" references nonexistent task "${missing}".`,
          },
        ],
        summaryReason: `Dependency references nonexistent task "${missing}".`,
        trace: [],
        metrics: {
          totalTasks: taskDeptMap.size,
          totalDepartments: departmentList.length,
          uniqueDependencies: seenEdgeKeys.size,
          crossDepartmentEdges,
          internalEdges,
          executionTimeMs: elapsed(),
        },
      };
    }

    if (from === to) {
      return {
        status: 'IMPOSSIBLE',
        conflicts: [
          {
            type: 'INTERNAL_TASK_CYCLE',
            department: taskDeptMap.get(from),
            cyclePath: [from, from],
            involvedNodes: [from],
            message: `Self-dependency detected on task "${from}" (${from} → ${from}).`,
          },
        ],
        summaryReason: `Task "${from}" depends on itself.`,
        trace: [],
        metrics: {
          totalTasks: taskDeptMap.size,
          totalDepartments: departmentList.length,
          uniqueDependencies: seenEdgeKeys.size + 1,
          crossDepartmentEdges,
          internalEdges,
          executionTimeMs: elapsed(),
        },
      };
    }

    const edgeKey = `${from}\u0000${to}`;
    if (seenEdgeKeys.has(edgeKey)) {
      continue; // Deduplicate identical dependencies
    }
    seenEdgeKeys.add(edgeKey);

    const fromDept = taskDeptMap.get(from)!;
    const toDept = taskDeptMap.get(to)!;

    if (fromDept === toDept) {
      // Internal dependency inside the same department
      internalTaskAdj.get(fromDept)!.get(from)!.add(to);
      internalEdges++;
    } else {
      // Cross-department dependency induces a directed constraint fromDept → toDept
      const deptNeighbors = deptAdj.get(fromDept)!;
      if (!deptNeighbors.has(toDept)) {
        deptNeighbors.add(toDept);
      }
      crossDepartmentEdges++;
    }
  }

  const metricsBase = {
    totalTasks: taskDeptMap.size,
    totalDepartments: departmentList.length,
    uniqueDependencies: seenEdgeKeys.size,
    crossDepartmentEdges,
    internalEdges,
  };

  const trace: AlgorithmTraceStep[] = [];
  const conflicts: ConflictDetail[] = [];

  // Step A: Run Kahn's algorithm on the Department-level graph G_D
  const deptResult = runKahnsAlgorithm(departmentList, deptAdj);
  if (deptResult.hasCycle) {
    const cyclePath = findExactCycle(deptResult.residualNodes, deptAdj);
    conflicts.push({
      type: 'CROSS_DEPARTMENT_CYCLE',
      cyclePath,
      involvedNodes: deptResult.residualNodes,
      message: `Cross-department cycle breaks contiguous grouping: ${cyclePath.join(' → ')}.`,
    });
  } else {
    trace.push({
      level: 'DEPARTMENT',
      orderedNodes: deptResult.sorted,
    });
  }

  // Step B: Run Kahn's algorithm on every Department's internal task graph G_T(D)
  // Iterate in topological department order when available, else declaration order
  const deptIterationOrder = deptResult.hasCycle ? departmentList : deptResult.sorted;
  const sortedTasksByDept = new Map<string, string[]>();

  for (const dept of deptIterationOrder) {
    const deptTasks = deptTasksMap.get(dept)!;
    const taskAdj = internalTaskAdj.get(dept)!;
    const taskResult = runKahnsAlgorithm(deptTasks, taskAdj);

    if (taskResult.hasCycle) {
      const cyclePath = findExactCycle(taskResult.residualNodes, taskAdj);
      conflicts.push({
        type: 'INTERNAL_TASK_CYCLE',
        department: dept,
        cyclePath,
        involvedNodes: taskResult.residualNodes,
        message: `Internal dependency cycle inside department "${dept}": ${cyclePath.join(' → ')}.`,
      });
    } else {
      sortedTasksByDept.set(dept, taskResult.sorted);
      trace.push({
        level: 'TASK',
        department: dept,
        orderedNodes: taskResult.sorted,
      });
    }
  }

  // If either level has a cycle, the grouped schedule is mathematically IMPOSSIBLE
  if (conflicts.length > 0) {
    const hasCross = conflicts.some((c) => c.type === 'CROSS_DEPARTMENT_CYCLE');
    const hasInternal = conflicts.some((c) => c.type === 'INTERNAL_TASK_CYCLE');

    let summaryReason = conflicts[0].message;
    if (hasCross && hasInternal) {
      summaryReason =
        'Both a cross-department ordering cycle and an internal department task cycle prevent a valid schedule.';
    } else if (hasCross) {
      summaryReason =
        'Cross-department dependencies create a cycle between departments, making uninterrupted department blocks impossible.';
    } else if (hasInternal) {
      summaryReason =
        'Circular dependencies exist within one or more departments, preventing topological ordering of tasks.';
    }

    return {
      status: 'IMPOSSIBLE',
      conflicts,
      summaryReason,
      trace,
      metrics: {
        ...metricsBase,
        executionTimeMs: elapsed(),
      },
    };
  }

  // Step C: Assemble contiguous department blocks in department topological order
  const departmentBlocks: DepartmentScheduleBlock[] = [];
  const flattenedOrder: string[] = [];

  for (const dept of deptResult.sorted) {
    const orderedTasks = sortedTasksByDept.get(dept)!;
    departmentBlocks.push({
      department: dept,
      tasks: orderedTasks,
    });
    for (const taskId of orderedTasks) {
      flattenedOrder.push(taskId);
    }
  }

  return {
    status: 'SUCCESS',
    departmentBlocks,
    flattenedOrder,
    trace,
    metrics: {
      ...metricsBase,
      executionTimeMs: elapsed(),
    },
  };
}

/**
 * Independent verifier used in tests & diagnostics to assert mathematical validity
 * of any generated schedule against both rules.
 */
export function verifyScheduleValidity(
  tasks: TaskNode[],
  dependencies: DependencyEdge[],
  flattenedOrder: string[]
): { valid: boolean; error?: string } {
  if (flattenedOrder.length !== tasks.length) {
    return { valid: false, error: 'Schedule length does not match task count.' };
  }

  const pos = new Map<string, number>();
  const deptOf = new Map<string, string>();
  for (const t of tasks) {
    deptOf.set(t.id.trim(), t.department.trim());
  }

  for (let i = 0; i < flattenedOrder.length; i++) {
    const id = flattenedOrder[i];
    if (pos.has(id)) {
      return { valid: false, error: `Duplicate task "${id}" in schedule.` };
    }
    pos.set(id, i);
  }

  // Check rule 1: precedence constraints
  for (const dep of dependencies) {
    const pFrom = pos.get(dep.from.trim());
    const pTo = pos.get(dep.to.trim());
    if (pFrom === undefined || pTo === undefined) {
      return { valid: false, error: `Missing task from dependency ${dep.from} -> ${dep.to}.` };
    }
    if (pFrom >= pTo) {
      return {
        valid: false,
        error: `Dependency violated: ${dep.from} (pos ${pFrom}) must precede ${dep.to} (pos ${pTo}).`,
      };
    }
  }

  // Check rule 2: department contiguity
  const completedDepts = new Set<string>();
  let currentDept: string | null = null;
  for (const id of flattenedOrder) {
    const dept = deptOf.get(id);
    if (!dept) {
      return { valid: false, error: `Unknown task "${id}".` };
    }
    if (dept !== currentDept) {
      if (completedDepts.has(dept)) {
        return {
          valid: false,
          error: `Department "${dept}" is fragmented (appears in multiple non-contiguous blocks).`,
        };
      }
      if (currentDept !== null) {
        completedDepts.add(currentDept);
      }
      currentDept = dept;
    }
  }

  return { valid: true };
}
