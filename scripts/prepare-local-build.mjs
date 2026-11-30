import { prepareBuild } from './build-environment.mjs';

const env = { ...process.env };
const task = process.argv.slice(2).find(option => option.startsWith('--task='));
if (process.argv.includes('--heavy')) env.BOGUNON_GUARDIAN_TASK = 'package';
else if (task) env.BOGUNON_GUARDIAN_TASK = task.slice('--task='.length);
const { layout } = prepareBuild(process.cwd(), env);
console.log(JSON.stringify(layout));
