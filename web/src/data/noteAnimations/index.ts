import type { NoteAnimSpec } from '../../lib/teaching/noteAnimTypes';
import { arrayNoteAnimations } from './arrayTraces.ts';
import { linkedListNoteAnimations } from './linkedList.ts';
import { stackNoteAnimations } from './stack.ts';
import { treeNoteAnimations } from './trees.ts';

/**
 * Step-by-step interactive animation specs for `<ProblemBrief>` entries in Learn pattern notes
 * that do not yet have a published problem page in `problems.ts`.
 * Keyed by the `<ProblemBrief id="...">` label (e.g. `"LC 104"`).
 */
export const noteAnimationById: Record<string, NoteAnimSpec> = {
  ...treeNoteAnimations,
  ...stackNoteAnimations,
  ...linkedListNoteAnimations,
  ...arrayNoteAnimations,
};

export function getNoteAnimation(id: string | undefined): NoteAnimSpec | undefined {
  if (!id) return undefined;
  return noteAnimationById[id];
}
