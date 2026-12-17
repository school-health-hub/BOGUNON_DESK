export async function readStockWorkbook(bytes:ArrayBuffer){
 if(bytes.byteLength>10*1024*1024)throw Error('10MB 이하의 파일을 선택해 주세요.');
 const X=await import('xlsx');const book=X.read(bytes,{type:'array',cellDates:true,dateNF:'yyyy-mm-dd'});
 const all=book.SheetNames.map(name=>({name,rows:X.utils.sheet_to_json<string[]>(book.Sheets[name],{header:1,raw:false,dateNF:'yyyy-mm-dd',defval:''}).map(r=>r.map(c=>String(c??'')))}));
 if(!all.length||all.some(s=>s.rows.length>201||s.rows.some(r=>r.length>100)))throw Error('한 시트에 최대 200개 물품과 100개 열을 가져올 수 있습니다.');
 return all;
}
