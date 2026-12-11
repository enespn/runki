import { ingestFixes } from '../logic/ingestFixes';
import type { FixSource, GpsFix, RunSession } from '../logic/types';
import { runSessionStore } from '../state/runSessionStore';

let simulating = false;

/** Dev-only: while on, only `sim` fixes reach the session. */
export function setSimulationActive(value: boolean): void {
  simulating = value;
}

export function isSimulationActive(): boolean {
  return simulating;
}

export function feedFixes(fixes: readonly GpsFix[], source: FixSource): Promise<RunSession | null> {
  return ingestFixes(runSessionStore, fixes, source, simulating);
}
