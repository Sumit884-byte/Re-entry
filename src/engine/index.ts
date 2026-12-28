// Accept the team's Unit as-is. No dependency on the UI or a specific subject.
export type LessonMap = { lessons: { id: number; needs: number[] }[] };
export type Student = { name: string; missed: number[]; known: number[] };
export type Path = {
  tonight: number[];
  skipped: number[];
  canWait: { id: number; neededBy: number | null }[];
};

// Array order is teaching order. IDs are identifiers, not positions.
function prepare(unit: LessonMap, missed: number[], tomorrow: number) {
  const byId = new Map<number, LessonMap["lessons"][number]>();
  const absent = new Set(missed);
  let reached = false;
  for (const lesson of unit.lessons) {
    const { id, needs } = lesson;
    if (!Number.isSafeInteger(id) || byId.has(id)) throw Error("Invalid or duplicate lesson " + id);
    if (needs.some(n => !byId.has(n))) throw Error("Missing or out-of-order prerequisite for " + id);
    byId.set(id, lesson);
    if (id === tomorrow) reached = true;
    if (reached && absent.has(id)) throw Error("Only earlier lessons can be missed");
  }
  if (!reached || missed.some(id => !byId.has(id))) throw Error("Unknown lesson");
  return { byId, absent };
}

export function tracePath(unit: LessonMap, missed: number[], known: number[], tomorrow: number): Path {
  const { byId, absent } = prepare(unit, missed, tomorrow);
  const passed = new Set(known);
  if (known.some(id => !byId.has(id))) throw Error("Unknown known lesson");

  // Traverse through attended lessons too. A pass cuts just that branch:
  // a shared prerequisite can still be needed via another branch.
  function prerequisites(useChecks: boolean) {
    const seen = new Set<number>();
    function visit(id: number) {
      if (seen.has(id) || (useChecks && passed.has(id))) return;
      seen.add(id);
      byId.get(id)!.needs.forEach(visit);
    }
    byId.get(tomorrow)!.needs.forEach(visit);
    return seen;
  }
  const required = prerequisites(false);
  const outstanding = prerequisites(true);
  const path: Path = { tonight: [], skipped: [], canWait: [] };
  const future = unit.lessons.slice(unit.lessons.findIndex(l => l.id === tomorrow) + 1);
  for (const { id } of unit.lessons) {
    if (!absent.has(id)) continue;
    if (outstanding.has(id)) path.tonight.push(id);
    else if (required.has(id) || passed.has(id)) path.skipped.push(id);
    else {
      // Find the first future consumer, even through another deferred lesson.
      const dependents = new Set([id]);
      for (const lesson of unit.lessons) {
        if (lesson.needs.some(n => dependents.has(n))) dependents.add(lesson.id);
      }
      const neededBy = future.find(l => dependents.has(l.id))?.id ?? null;
      path.canWait.push({ id, neededBy });
    }
  }
  return path;
}

export function nextCheck(unit: LessonMap, missed: number[], results: Record<number, boolean>, tomorrow: number) {
  const known = missed.filter(id => results[id] === true);
  const { tonight } = tracePath(unit, missed, known, tomorrow);
  // Check downstream skills first. A failed check stays in the study plan.
  return tonight.reverse().find(id => results[id] === undefined) ?? null;
}

export function bestWarmup(unit: LessonMap, students: Student[], tomorrow: number) {
  const groups = new Map<number, string[]>();
  for (const { name, missed, known } of students) {
    for (const id of tracePath(unit, missed, known, tomorrow).tonight) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(name);
    }
  }
  // Break ties in teaching order, regardless of roster order.
  let best: { lessonId: number; helps: string[] } | null = null;
  for (const { id } of unit.lessons) {
    const helps = groups.get(id);
    if (helps && helps.length > (best?.helps.length ?? 0)) best = { lessonId: id, helps };
  }
  return best;
}
