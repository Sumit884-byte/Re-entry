// For lesson 9 only. Each row is ax + b = cx + d.
// Keep the explanation and the displayed equation tied to the same operation.
export const problems = [
  [-3, 7, 1, -5],
  [5, 2, 2, 20],
  [2, 5, 5, -7],
];
function expression(a, b) {
  const x = Math.abs(a) === 1 ? 'x' : Math.abs(a) + 'x';
  const term = (a < 0 ? '−' : '') + x;
  const number = String(b).replace('-', '−');
  if (!a) return number;
  if (!b) return term;
  if (a < 0 && b > 0) return b + ' − ' + x;
  return term + (b < 0 ? ' − ' : ' + ') + Math.abs(b);
}
export function equation([a, b, c, d]) {
  return expression(a, b) + ' = ' + expression(c, d);
}
export function sameSolution([a, b, c, d], [e, f, g, h]) {
  return a !== c && e !== g && (d - b) * (e - g) === (h - f) * (a - c);
}
export function moves([a, b, c, d]) {
  if (a && c) {
    return [
      { row: [0, b, c - a, d], work: operation(-a, 0) },
      {
        row: [0, b, c, d],
        work: 'Changing only the left side changes the solution. Apply the same operation on both sides.',
      },
      { row: [a - c, b, 0, d], work: operation(-c, 0) },
    ];
  }
  const k = a ? -b : -d;
  if (!k) return [];
  return [
    {
      row: [a, a ? 0 : b - k, c, c ? 0 : d - k],
      work: 'Check the signs. If you add to one side, add that same amount to the other side.',
    },
    { row: [a, b + k, c, d + k], work: operation(0, k) },
    {
      row: [a, a ? 0 : b, c, c ? 0 : d],
      work: 'One side stayed the same. Undo the constant on both sides to keep the balance.',
    },
  ];
}
function operation(x, n) {
  const term = expression(Math.abs(x), Math.abs(n));
  return x + n > 0 ? 'Add ' + term + ' to both sides.' : 'Subtract ' + term + ' from both sides.';
}
export function solution(row) {
  const [a, b, c, d] = row;
  return (d - b) / (a - c);
}
export function substitution(row, x) {
  const [a, b, c, d] = row;
  return [a * x + b, c * x + d];
}
export function evaluateLine(row, answer) {
  const raw = answer.trim().replace('−', '-');
  if ((raw.split('.')[1]?.length ?? 0) > 6)
    return { correct: false, feedback: 'Enter up to six decimal places.' };
  if (
    !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw) ||
    !Number.isFinite(Number(raw)) ||
    Math.abs(Number(raw)) > 1000000
  )
    return { correct: false, feedback: 'Enter a number for x. Leave out the x and the equals sign.' };
  const value = Number(raw);
  const [left, right] = substitution(row, value);
  return {
    correct: value === solution(row),
    feedback: `With x = ${value}, the left side is ${+left.toFixed(8)} and the right side is ${+right.toFixed(8)}.`,
  };
}
