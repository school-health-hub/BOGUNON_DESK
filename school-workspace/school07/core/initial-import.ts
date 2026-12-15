export const importFields={name:'물품명',category:'카테고리',specification:'규격',unit:'단위',quantity:'현재 보유 수량',minimum_quantity:'최소 보유 수량',location:'보관 위치',expiry_date:'유효기간',note:'비고'} as const;
export type ImportField=keyof typeof importFields;
export type ImportMapping=Partial<Record<ImportField,number>>;
export interface InitialStockRow{name:string;category:string;specification:string;unit:string;quantity:number;minimum_quantity:number;location:string;expiry_date:string|null;note:string}
const aliases:Record<ImportField,string[]>={name:['물품명','품명','품목명','약품명','의약품명','name'],category:['카테고리','분류','종류','category'],specification:['규격','specification'],unit:['단위','unit'],quantity:['현재보유수량','현재수량','현재재고','재고','수량','quantity'],minimum_quantity:['최소보유수량','최소수량','최소재고','minimumquantity'],location:['보관위치','보관장소','위치','location'],expiry_date:['유효기간','유통기한','사용기한','만료일','expirydate'],note:['비고','메모','note']};
const normalize=(s:string)=>s.toLowerCase().replace(/[\s_·]/g,'');
export function recognizeColumns(headers:string[]):ImportMapping{const m:ImportMapping={};for(const f of Object.keys(importFields) as ImportField[]){const matches=headers.map((h,i)=>aliases[f].includes(normalize(h))?i:-1).filter(i=>i>=0);if(matches.length===1)m[f]=matches[0];}return m;}
export function previewStock(rows:string[][],mapping:ImportMapping,existing:{item_name:string;specification:string;unit:string}[]=[]){
 const seen=new Set<string>(),masters=new Map<string,string>();return rows.filter(r=>r.some(c=>c.trim())).map((r,index)=>{
 const get=(f:ImportField)=>mapping[f]===undefined?'':String(r[mapping[f]!]??'').trim();const errors:string[]=[];
 const number=(f:ImportField,optional=false)=>{const raw=get(f);const n=Number(raw.replace(/,/g,''));if(!raw&&!optional||!Number.isFinite(n)||n<0||n>1e9||Math.abs(n*1000-Math.round(n*1000))>1e-5)errors.push(`${importFields[f]} 오류`);return n;};
 const row:InitialStockRow={name:get('name'),category:get('category'),specification:get('specification'),unit:get('unit')||'개',quantity:number('quantity'),minimum_quantity:number('minimum_quantity',true),location:get('location'),expiry_date:get('expiry_date')||null,note:get('note')};
 for(const [f,max] of Object.entries({name:80,category:40,specification:100,unit:12,location:60,note:80})){const v=String(row[f as keyof InitialStockRow]??'');if(v.length>max||f==='name'&&!v)errors.push(`${importFields[f as ImportField]} 오류`);}
 if(row.expiry_date&&(!/^\d{4}-\d{2}-\d{2}$/.test(row.expiry_date)||!Number.isFinite(Date.parse(row.expiry_date))||new Date(row.expiry_date).toISOString().slice(0,10)!==row.expiry_date))errors.push('유효기간은 YYYY-MM-DD로 입력');
 const master=JSON.stringify([row.name,row.specification,row.unit]),metadata=JSON.stringify([row.category,row.minimum_quantity,row.location]);if(masters.has(master)&&masters.get(master)!==metadata)errors.push('같은 품목의 분류·최소 수량·보관 위치가 다름');masters.set(master,metadata);
 const key=JSON.stringify([row.name,row.specification,row.unit,row.expiry_date]);if(seen.has(key))errors.push('파일 내 동일 품목·유효기간 중복');seen.add(key);
 if(existing.some(i=>i.item_name===row.name&&i.specification===row.specification&&i.unit===row.unit))errors.push('기존 재고와 동일 품목 — 덮어쓰기하지 않음');
 return {line:index+2,row,errors};
 });
}
