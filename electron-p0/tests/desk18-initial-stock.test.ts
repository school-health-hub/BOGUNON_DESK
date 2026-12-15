import {describe,it,expect} from 'vitest';
import * as X from 'xlsx';
import {recognizeColumns,previewStock} from '../../school-workspace/school07/core/initial-import';
import {readStockWorkbook} from '../../school-workspace/school07/core/stock-workbook';
const headers=['불필요한 열','품명','현재 재고','유효기간','단위','최소 수량'];
describe('existing SheetJS initial stock files',()=>{
 it.each(['xlsx','xls','csv'] as const)('reads real %s bytes and excludes unmapped columns',async format=>{const b=X.utils.book_new();X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([headers,['전송 제외','합성 거즈',5,'2027-02-01','개',2]]),'합성');const bytes=X.write(b,{type:'array',bookType:format==='xls'?'biff8':format});const [table]=await readStockWorkbook(bytes);const preview=previewStock(table.rows.slice(1),recognizeColumns(table.rows[0]));expect(preview[0].errors).toEqual([]);expect(preview[0].row.name).toBe('합성 거즈');expect(JSON.stringify(preview)).not.toContain('전송 제외');});
 it('requires stock, permits zero and rejects ambiguous or malformed rows',()=>{const m=recognizeColumns(headers);expect(previewStock([['','합성','','','','']],m)[0].errors).toContain('현재 보유 수량 오류');expect(previewStock([['','합성','0','','','']],m)[0].errors).toEqual([]);for(const date of ['2027-99-01','2027-02-30','01/02/2027'])expect(previewStock([['','합성','2',date]],m)[0].errors.length).toBeGreaterThan(0);});
 it('blocks existing stock and exact duplicate lots but permits another expiry lot',()=>{const m=recognizeColumns(headers),a=['','합성','1','2027-01-01','개','0'];expect(previewStock([a,a],m)[1].errors).toContain('파일 내 동일 품목·유효기간 중복');expect(previewStock([a,['','합성','2','2027-02-01','개','0']],m).every(r=>!r.errors.length)).toBe(true);expect(previewStock([a],m,[{item_name:'합성',specification:'',unit:'개'}])[0].errors.length).toBeGreaterThan(0);});
});
