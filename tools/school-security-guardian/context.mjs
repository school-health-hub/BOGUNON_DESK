// Bounded lexical view. Keep code and literals aligned, never evaluate either.
export function* statements(text) {
  let code='', raw='', depth=0, line=1, start=1, inactive=0
  function take() {
    const item={code,raw,line:start}
    code=raw=''
    start=line
    return item
  }
  for(let i=0;i<text.length;){
    const c=text[i], pair=text.slice(i,i+2)
    if(pair==='//' && text[i-1]!==':'){
      const end=text.indexOf('\n',i+2)
      i=end<0?text.length:end
      continue
    }
    if(pair==='/*'||text.startsWith('<!--',i)){
      const close=pair==='/*'?'*/':'-->'
      const end=text.indexOf(close,i+2)
      if(end<0) break
      line+=text.slice(i,end).split('\n').length-1
      i=end+close.length
      code+=' ';raw+=' '
      continue
    }
    if(/['"\x60]/.test(c)){
      const from=i++
      while(i<text.length){
        if(text[i]==='\n') line++
        if(text[i]==='\\'){i+=2;continue}
        if(text[i++]===c) break
      }
      if(!inactive){
        const token=text.slice(from,i)
        raw+=token
        code+='@'.padEnd(token.length)
      }
      continue
    }
    i++
    if(c==='\n') line++
    if(inactive){
      if(c==='{') inactive++
      if(c==='}') { inactive--; if(!inactive) start=line }
      continue
    }
    if(c==='{' && /^\s*if\s*\(\s*false\s*\)\s*$/.test(code)){
      take()
      inactive=1
      continue
    }
    if(c==='(') depth++
    if(c===')'&&depth) depth--
    if((c===';'||c==='\n')&&!depth){
      const item=take()
      if(item.code.trim()&&!/^\s*if\s*\(\s*false\s*\)/.test(item.code)) yield item
      continue
    }
    if(!code.length) start=line
    raw+=c
    code+=c
  }
  if(code.trim()&&!/^\s*if\s*\(\s*false\s*\)/.test(code)) yield take()
}

// Each call gets its own argument window. Ignore punctuation inside literals.
export function* calls({code,raw,line}) {
  const sites=/\b(console\.\w+|logger\.\w+|localStorage\.setItem|sessionStorage\.setItem|writeFile(?:Sync)?|fetch|sendBeacon|axios(?:\.post)?|postMessage|sendToAi|invokeAi|generateText|generateImage|callProvider)\s*\(/gi
  for(const match of code.matchAll(sites)){
    const from=match.index+match[0].length
    let to=from, depth=1
    for(;to<code.length;to++){
      if(code[to]==='(') depth++
      if(code[to]===')'&&!--depth) break
    }
    yield {name:match[1],args:raw.slice(from,to),shape:code.slice(from,to),
      before:code.slice(0,match.index),line:line+raw.slice(0,match.index).split('\n').length-1}
  }
}
