import {createHash} from 'node:crypto';
import {lstat,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {FINISHED_PAGES} from '../finished-newsletter-protocol.js';
import {archiveBrief} from '../newsletter-archive.js';

export async function loadNewsletterBundle(root:string){
 const raw=await readFile(join(root,'SHA256_MANIFEST.json'));
 if(createHash('sha256').update(raw).digest('hex')!=='61cef3444161bbe87e885fff0900e13de3051fda9d7bba8f34d9888fe9cd92d0')throw Error('Skill 출처 불일치');
 const manifest=JSON.parse(raw.toString()) as {files:{path:string;sha256:string}[]};
 const files=[];
 const source=join(root,'monthly-school-health-newsletter');
 for(const path of ['SKILL.md',...['style-guide','output-templates','source-library','design-contract','bogunon-desk-contract'].map(n=>'references/'+n+'.md'),'assets/a4-style-master.png','assets/style-cover.jpg','assets/style-inner.jpg']){
  const bytes=await readFile(join(source,path));
  if(createHash('sha256').update(bytes).digest('hex')!==manifest.files.find(f=>f.path===path)?.sha256)throw Error('Skill 원본 불일치');
  files.push({path,bytes});
 }
 return files;
}

const derivedFiles:Record<string,string>={
  "SKILL.md": "3197f7648c0c6fd03a380a80e347ab7cdc36e840cd7761a0e96487de70914f3b",
  "references/A4-PRODUCTION.md": "3b788da57dfcdda8ec6e3fc5d659d60e5ca6d06d96744260d3b8ce539d9c1775",
  "references/CARDNEWS-PRODUCTION.md": "e17337af54f4a4c8cb0fc58508e947450639c191dd9dcfa75fb47f50325824e7",
  "references/CHARACTER-RULES.md": "7a6587ea808101bdee9428a7cae23f680922732de0284f5e2671032c5fa0dd62",
  "references/CONTENT-RULES.md": "8c50ec247c8cfd31ff252603550df5f9ecc2c648b7e396ebf0ae1da33b8ec3e1",
  "references/DESIGN-MASTER-RULES.md": "c98f0fb3ddc5b1e3bacb9528e0240ee6fd8cbf5d88c7d153fc8fbf090d2025e8",
  "references/IMAGE-PROMPT-TEMPLATE.md": "71ad8ff41844ed91ca481c98d244320e19345e570e19f4eae4fd59e0295d99dc",
  "references/QUALITY-CHECKLIST.md": "21d6f7fdb90afcea633be8c23e3c795b1fb980a425430505182f0cc47714df43",
  "assets/otter-teacher.jpg": "b4da2f55c497995b2638deaa3dcecd8bb87eda329e5f4a86b635101e8b25a303"
};
export async function loadIssueGuide(root:string){
 const files=[];
 for(const [path,digest] of Object.entries(derivedFiles)){
  const bytes=await readFile(join(root,'desk-finished-issue',path));
  if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('상세 제작 자료가 변경되었습니다.');
  files.push({path,bytes});
 }
 return files;
}

export async function prepareProduction(root:string, jobs:string, month:string){
 await mkdir(jobs,{recursive:true});
 const folder=await mkdtemp(join(jobs,month+'-'));
 const instructions=[month+' 보건소식지를 제작하세요. '+archiveBrief(Number(month.slice(-2))),
  '추가 과금·크레딧 충전 없이 사용 가능한 공식 이미지 도구만 사용하세요. 확인이 안 되면 중단하세요.',
  '아래 원문과 참조 자료에 따라 세 마스터를 열어 확인하고 각 요청에 해당 마스터를 첨부하세요. 한글 제목과 본문까지 완성한 PNG를 output에 각각 저장하세요.',
  ...FINISHED_PAGES.map(page=>page+'.png ← assets/'+(page==='a4'?'a4-style-master.png':page==='cover'?'style-cover.jpg':'style-inner.jpg'))];
 for(const {path,bytes} of await loadNewsletterBundle(root)){
  await mkdir(dirname(join(folder,path)),{recursive:true});
  await writeFile(join(folder,path),bytes);
  if(path.endsWith('.md'))instructions.push(bytes.toString());
 }
 await mkdir(join(folder,'output'));
 await writeFile(join(folder,'REQUEST.md'),instructions.join('\n\n'));
 return folder;
}

export async function collectProduction(folder:string){
 const output=join(folder,'output');
 if(!(await lstat(output)).isDirectory())throw Error('결과 폴더 오류');
 const paths=[];
 let total=0;
 for(const page of FINISHED_PAGES){
  const path=join(output,page+'.png');
  const info=await lstat(path).catch((e:NodeJS.ErrnoException)=>{if(e.code!=='ENOENT')throw e;return null;});
  if(!info||!info.size)return null;
  total+=info.size;
  if(!info.isFile()||info.size>12*1024*1024||total>32*1024*1024)throw Error('PNG 크기 오류');
  paths.push({page,path,size:info.size});
 }
 const files=[];
 for(const {page,path,size} of paths){
  const bytes=await readFile(path);
  if(bytes.length!==size||bytes.toString('ascii',bytes.length-8,bytes.length-4)!=='IEND')return null;
  files.push({page,bytesBase64:bytes.toString('base64')});
 }
 return files;
}
