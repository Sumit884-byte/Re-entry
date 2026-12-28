// The budget covers review only. Completed practice still counts toward this session.
export function fitReview(lessons, ids, budget) {
  const minutes = new Map(lessons.map(l => [l.id, l.minutes]));
  let total = 0;
  const fits = [], extra = [];
  for (const id of ids) {
    total += minutes.get(id);
    (total <= budget ? fits : extra).push(id);
  }
  return { total, fits, extra };
}
