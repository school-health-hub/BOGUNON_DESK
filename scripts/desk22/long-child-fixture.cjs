const {spawn}=require('node:child_process');
const {writeFileSync}=require('node:fs');
const [pidFile,durationText='10000']=process.argv.slice(2),duration=Number(durationText);
if(!pidFile||!Number.isFinite(duration))throw Error('fixture arguments required');
const descendant=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{env:process.env,stdio:'ignore',windowsHide:true});
writeFileSync(pidFile,JSON.stringify({parent:process.pid,descendant:descendant.pid}));
const finish=()=>{try{descendant.kill('SIGKILL');}catch{}process.exit(0);};
setTimeout(finish,duration).unref();
setInterval(()=>{},1000);
