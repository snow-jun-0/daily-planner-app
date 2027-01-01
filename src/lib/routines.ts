import type { Routine } from './routine-layout';
import { getItem, setItem } from './storage';

const KEY = 'routines';

export async function loadRoutines(): Promise<Routine[]> {
  return (await getItem<Routine[]>(KEY)) ?? [];
}

export async function saveRoutines(list: Routine[]): Promise<void> {
  await setItem(KEY, list);
}

export function routineId(): string {
  return `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}
