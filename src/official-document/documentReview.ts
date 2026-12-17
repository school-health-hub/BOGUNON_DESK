export type ExtractedTable=Readonly<{
 index:number;
 headers:readonly (string|null)[];
 rows:readonly (readonly (string|null)[])[];
 totalRows:number;
 totalColumns:number;
 truncated:boolean;
}>;

export type OfficialDocumentReview=Readonly<{
 body:string;
 tables:readonly ExtractedTable[];
 limitations:readonly string[];
}>;

const MAX_REVIEW_ROWS=200,MAX_REVIEW_COLUMNS=30;
const separator=(cells:readonly string[])=>cells.length>0&&cells.every(cell=>/^:?-{3,}:?$/.test(cell.trim()));

export function splitMarkdownTableRow(line:string):readonly string[]{
 const cells:string[]=[];let cell='',escaped=false;
 for(const character of line.trim()){
  if(escaped){cell+=character;escaped=false;continue;}
  if(character==='\\'){escaped=true;continue;}
  if(character==='|'){cells.push(cell.trim());cell='';continue;}
  cell+=character;
 }
 if(escaped)cell+='\\';cells.push(cell.trim());
 if(line.trim().startsWith('|')&&cells[0]==='')cells.shift();
 if(line.trim().endsWith('|')&&cells.at(-1)==='')cells.pop();
 return cells.map(value=>value.replace(/<br\s*\/?>/gi,'\n'));
}

export function reviewOfficialDocumentText(text:string):OfficialDocumentReview{
 const lines=text.replace(/\r\n?/g,'\n').split('\n'),body:string[]=[],tables:ExtractedTable[]=[];
 for(let index=0;index<lines.length;){
  const headers=splitMarkdownTableRow(lines[index]??''),rule=splitMarkdownTableRow(lines[index+1]??'');
  const markdown=(lines[index]?.includes('|')??false)&&headers.length===rule.length&&separator(rule),plain=(lines[index]?.includes('|')??false)&&(lines[index+1]?.includes('|')??false);
  if(markdown||plain){
   const allRows:string[][]=[];let cursor=index+(markdown?2:1),totalColumns=headers.length;
   while(cursor<lines.length&&lines[cursor]!.includes('|')){const row=[...splitMarkdownTableRow(lines[cursor]!)];totalColumns=Math.max(totalColumns,row.length);allRows.push(row);cursor++;}
   const visibleColumns=Math.min(totalColumns,MAX_REVIEW_COLUMNS),normalize=(row:readonly string[])=>Array.from({length:visibleColumns},(_,cell)=>cell<row.length?row[cell]!:null);
   tables.push({index:tables.length+1,headers:normalize(headers),rows:allRows.slice(0,MAX_REVIEW_ROWS).map(normalize),totalRows:allRows.length,totalColumns,truncated:allRows.length>MAX_REVIEW_ROWS||totalColumns>MAX_REVIEW_COLUMNS});
   body.push(`[표 ${tables.length}: ${allRows.length}행 × ${totalColumns}열 — 아래 표 검토 영역에서 확인]`);index=cursor;continue;
  }
  body.push(lines[index]!);index++;
 }
 const limitations=tables.length?[
  '표는 엔진이 반환한 Markdown 또는 pipe 구분 행·열만 표시합니다.',
  '병합 셀, 너비, 테두리, 글꼴과 원본 배치는 엔진 결과에 없어 복원하거나 추정하지 않습니다.',
  '엔진 출력에서 누락된 셀은 빈 셀로 추정하지 않고 “엔진 미제공”으로 표시합니다. 셀 내부 줄바꿈도 엔진이 제거하면 복원할 수 없습니다.',
  ...(tables.some(table=>table.truncated)?[`큰 표는 검토 성능을 위해 표마다 최대 ${MAX_REVIEW_ROWS}행·${MAX_REVIEW_COLUMNS}열만 화면에 표시합니다. 적용할 원문에는 추출 텍스트 전체가 유지됩니다.`]:[]),
 ]:['엔진 결과에서 확인 가능한 Markdown 표가 없습니다. 표가 없었다는 의미는 아닙니다.'];
 return {body:body.join('\n').trim(),tables,limitations};
}
