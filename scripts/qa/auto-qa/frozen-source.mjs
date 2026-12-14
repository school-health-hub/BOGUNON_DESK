import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const refs={
  'integration/beta19':'ffbe1addd2c64b4c5d580d03404727e88602a415',
  'release/beta19-rc01':'fa48787c59628cdc9383c8002dbe614e435b3523',
  'qa/beta19-rc02':'8a1d8bb79284c20c062c38675acca9e11b7f9171'
};
const remote=new Map(git('ls-remote','--heads','origin',...Object.keys(refs)).split('\n').map(line=>{
 const [sha,ref]=line.split(/\s+/);return [ref.replace('refs/heads/',''),sha];
}));
for(const [ref,sha] of Object.entries(refs))assert.equal(remote.get(ref),sha,ref);
const base=refs['qa/beta19-rc02'];
git('merge-base','--is-ancestor',base,'HEAD');
const files=git('diff','--name-only',base,'HEAD','--').split('\n').filter(Boolean);
const allowed=/^(AGENTS\.md$|\.github\/workflows\/(?:beta19-rc02|auto-qa-focused)\.yml$|scripts\/qa\/|docs\/qa\/|electron-p0\/tests\/)/;
assert.deepEqual(files.filter(path=>!allowed.test(path)),[],'Frozen product drift');
console.log(JSON.stringify({status:'PASS',qaHead:git('rev-parse','HEAD'),base,remote:Object.fromEntries(remote),files},null,2));
