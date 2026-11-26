import type { DependencyEdge, TaskNode } from '../engine/scheduler';

export interface NodePosition {
  x: number;
  y: number;
}

export interface DepartmentAccent {
  name: string;
  hex: string;
  softBg: string;
  border: string;
  tagText: string;
}

export interface ToastItem {
  id: string;
  kind: 'success' | 'error' | 'info' | 'warning';
  title: string;
  detail?: string;
}

const DEPARTMENT_ACCENTS: DepartmentAccent[] = [
  {
    name: 'Coral',
    hex: '#FF5C7A',
    softBg: 'rgba(255, 92, 122, 0.08)',
    border: 'rgba(255, 92, 122, 0.35)',
    tagText: '#FF8EA3',
  },
  {
    name: 'Amber',
    hex: '#FFBE55',
    softBg: 'rgba(255, 190, 85, 0.08)',
    border: 'rgba(255, 190, 85, 0.35)',
    tagText: '#FFD38A',
  },
  {
    name: 'Lavender',
    hex: '#B9A7FF',
    softBg: 'rgba(185, 167, 255, 0.09)',
    border: 'rgba(185, 167, 255, 0.36)',
    tagText: '#CFC2FF',
  },
  {
    name: 'Mint',
    hex: '#75E0B3',
    softBg: 'rgba(117, 224, 179, 0.08)',
    border: 'rgba(117, 224, 179, 0.34)',
    tagText: '#9EEAD0',
  },
  {
    name: 'Rosewood',
    hex: '#E48AB4',
    softBg: 'rgba(228, 138, 180, 0.08)',
    border: 'rgba(228, 138, 180, 0.34)',
    tagText: '#F0B2CE',
  },
  {
    name: 'Gold Ochre',
    hex: '#E09F5A',
    softBg: 'rgba(224, 159, 90, 0.08)',
    border: 'rgba(224, 159, 90, 0.34)',
    tagText: '#EEBF8A',
  },
];

export function getDepartmentAccent(department: string, orderedDepartments: string[]): DepartmentAccent {
  const index = orderedDepartments.indexOf(department);
  if (index >= 0) {
    return DEPARTMENT_ACCENTS[index % DEPARTMENT_ACCENTS.length];
  }
  let hash = 0;
  for (let i = 0; i < department.length; i++) {
    hash = (hash * 31 + department.charCodeAt(i)) >>> 0;
  }
  return DEPARTMENT_ACCENTS[hash % DEPARTMENT_ACCENTS.length];
}

export const VALID_DEMO_TASKS: TaskNode[] = [
  { id: 'P', department: 'PREPARATION' },
  { id: 'S1', department: 'SOUND' },
  { id: 'S2', department: 'SOUND' },
  { id: 'L1', department: 'LIGHTING' },
  { id: 'L2', department: 'LIGHTING' },
];

export const VALID_DEMO_DEPENDENCIES: DependencyEdge[] = [
  { from: 'P', to: 'S1' },
  { from: 'S1', to: 'S2' },
  { from: 'S2', to: 'L1' },
  { from: 'L1', to: 'L2' },
];

export const IMPOSSIBLE_DEMO_TASKS: TaskNode[] = [
  { id: 'A1', department: 'DEPARTMENT A' },
  { id: 'A2', department: 'DEPARTMENT A' },
  { id: 'B1', department: 'DEPARTMENT B' },
];

export const IMPOSSIBLE_DEMO_DEPENDENCIES: DependencyEdge[] = [
  { from: 'A1', to: 'B1' },
  { from: 'B1', to: 'A2' },
];
