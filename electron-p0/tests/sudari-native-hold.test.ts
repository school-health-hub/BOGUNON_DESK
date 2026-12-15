import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect,it,vi} from 'vitest';
import {ChatGptProcess} from '../main/chatgpt-process';
import {ChatGptService} from '../main/chatgpt-service';

const helper=process.env.SUDARI_NATIVE_HELPER;

it.skipIf(!helper)('real Main and compiled CLI reject generation before touching storage',async()=>{
  const root=await mkdtemp(join(tmpdir(),'sudari-native-hold-'));
  const file=join(root,'chatgpt-auth.bin');
  const sentinel='synthetic invalid protected storage';
  await writeFile(file,sentinel);
  const browser=vi.fn(async()=>{throw Error('Unexpected browser launch');});
  const runner=new ChatGptProcess(helper!,root,browser,'win32',5000);
  const service=new ChatGptService(runner,vi.fn());
  const request={model:'fixture',prompt:'합성 문장',accountId:'a'.repeat(64)};
  try{
    await expect(service.generate({tool:'finder',prompt:request.prompt})).rejects.toMatchObject({reason:'LEGACY_BLOCKED'});
    for(const input of [
      {action:'generate',...request},
      {action:'generateImages',...request,images:[]},
      {action:'generate',...request},
    ]){
      await expect(runner.run(input,new AbortController().signal)).rejects.toMatchObject({code:'legacyBlocked'});
    }
    await expect(runner.run({action:'generate',...request,approval:'untrusted'},new AbortController().signal)).rejects.toMatchObject({code:'input'});
    expect(await readdir(root)).toEqual(['chatgpt-auth.bin']);
    expect(await readFile(file,'utf8')).toBe(sentinel);
    expect(browser).not.toHaveBeenCalled();
  }finally{
    runner.dispose();
    await runner.flush();
    await rm(root,{recursive:true,force:true});
  }
});
