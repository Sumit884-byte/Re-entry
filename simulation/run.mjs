// Node 22.18+ • Run from the repository root with node simulation/run.mjs
import {rows} from './results.mjs';

console.log('| Strategy | Mean estimated minutes | Required lessons included | Complete plans when needed |');
console.log('| --- | ---: | ---: | ---: |');
for (const row of rows) console.log('| ' + row.join(' | ') + ' |');
