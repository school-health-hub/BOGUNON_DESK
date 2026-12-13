import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {limits,scan} from './engine.mjs'
import {select} from './registry.mjs'

const {O_RDONLY,O_NOFOLLOW,O_DIRECTORY,O_NONBLOCK,O_WRONLY,O_CREAT,O_EXCL}=fs.constants
const requireTrue = condition=>{if(!condition) throw Error('denied')}
function segments(p,absolute=false){
  requireTrue(typeof p==='string' && p.length<=512 && path.isAbsolute(p)===absolute)
  const parts=(absolute?p.slice(1):p).split('/')
  requireTrue(parts.length<=24 && parts.every(x=>/^[\p{L}\p{N}_-][\p{L}\p{N}_.-]*$/u.test(x)))
  return parts
}

// Hold the parent descriptor until the child has been opened. Never follow a
// caller-supplied symlink. /proc/self/fd is the kernel descriptor namespace.
function open(parts,flags,base='/'){
  let parent=base, fd
  try {
    for(const [i,part] of parts.entries()){
      const mode=i===parts.length-1?flags:O_DIRECTORY|O_RDONLY
      const next=fs.openSync(path.join(parent,part),mode|O_NOFOLLOW|O_NONBLOCK,0o600)
      if(fd!==undefined) fs.closeSync(fd)
      fd=next
      parent='/proc/self/fd/'+fd
    }
    return fd
  } catch {
    if(fd!==undefined) fs.closeSync(fd)
    throw Error('denied')
  }
}
function read(root,p){
  const parts=segments(p)
  requireTrue(/\.(?:[cm]?[jt]sx?|html|txt|json|rules|sql)$/i.test(p))
  const fd=open(parts,O_RDONLY,root)
  try {
    const st=fs.fstatSync(fd,{bigint:true})
    requireTrue(st.isFile()&&st.nlink===1n&&st.size<=BigInt(limits.bytes))
    const bytes=Buffer.alloc(Number(st.size))
    requireTrue(fs.readSync(fd,bytes)===bytes.length)
    const end=fs.fstatSync(fd,{bigint:true})
    requireTrue(st.ctimeNs===end.ctimeNs && st.size===end.size)
    return new TextDecoder('utf8',{fatal:true}).decode(bytes)
  } finally { fs.closeSync(fd) }
}

export function run({root,output,files,product,tech,features,approvedReads}){
  requireTrue(process.platform==='linux' && O_NOFOLLOW && O_DIRECTORY)
  select({product,tech,features,approvedReads})
  const dirs=segments(root,true), out=segments(output,true)
  requireTrue(!['proc','dev','sys'].includes(dirs[0]) && !['proc','dev','sys'].includes(out[0]))
  requireTrue(output!==root && !output.startsWith(root+'/') && !root.startsWith(output+'/'))
  requireTrue(Array.isArray(files)&&files.length>0&&files.length<=limits.files&&new Set(files).size===files.length)
  const fd=open(dirs,O_DIRECTORY|O_RDONLY)
  let result
  try {
    const inputs=files.map(file=>read('/proc/self/fd/'+fd,file))
    result=scan({product,tech,features,approvedReads},inputs)
  } finally {fs.closeSync(fd)}
  const report=open([...out,'guardian.json'],O_WRONLY|O_CREAT|O_EXCL)
  try {fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n')}
  finally {fs.closeSync(report)}
  return result.files.every(f=>f.status==='PASS')?0:2
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  try {
    const [product,root,output,options,...files]=process.argv.slice(2)
    requireTrue(options.length<=2048)
    const {tech,features,approvedReads}=JSON.parse(options)
    process.exitCode=run({product,root,output,tech,features,approvedReads,files})
  } catch {
    process.stderr.write('Guardian: input or output rejected. No valid result.\n')
    process.exitCode=2
  }
}
