import {useMemo} from 'react';
import {reviewOfficialDocumentText} from './documentReview';

const Cell=({value}:{readonly value:string|null})=><>{value===null?<span className="od-empty-cell">엔진 미제공</span>:value?<span className="od-review-cell-text">{value}</span>:<span className="od-empty-cell" aria-label="빈 셀">빈 셀</span>}</>;

export function OfficialDocumentReview({text}:{readonly text:string}){
 const review=useMemo(()=>reviewOfficialDocumentText(text),[text]);
 return <section className="od-structured-review" aria-labelledby="od-structured-review-title">
  <h2 id="od-structured-review-title">추출 구조 검토</h2>
  <p className="od-review-change">적용하면 현재 편집 원고를 이 추출 텍스트로 바꿉니다. 기존 저장 파일과 원본 문서는 변경하지 않습니다.</p>
  <section aria-labelledby="od-review-body-title"><h3 id="od-review-body-title">본문 영역</h3><pre className="od-review-body" tabIndex={0}>{review.body||'확인할 본문이 없습니다.'}</pre></section>
  <section aria-labelledby="od-review-tables-title"><h3 id="od-review-tables-title">표 영역 · {review.tables.length}개</h3>
   {review.tables.map(table=><div className="od-table-scroll" role="region" aria-label={`추출 표 ${table.index} · ${table.totalRows}행 ${table.totalColumns}열`} tabIndex={0} key={table.index}>
    <table><caption>추출 표 {table.index} · {table.totalRows}행 × {table.totalColumns}열{table.truncated?' · 일부만 화면 표시':''}</caption><thead><tr><th scope="col">행</th>{table.headers.map((header,column)=><th scope="col" key={column}><Cell value={header}/></th>)}</tr></thead>
     <tbody>{table.rows.map((row,rowIndex)=><tr key={rowIndex}><th scope="row">{rowIndex+1}행</th>{row.map((cell,column)=><td key={column}><Cell value={cell}/></td>)}</tr>)}</tbody>
    </table>
   </div>)}
   {!review.tables.length&&<p className="od-review-empty">확인 가능한 표가 없습니다.</p>}
  </section>
  <div className="od-structure-limit" aria-label="표 구조 보존 한계"><strong>구조 보존 한계</strong><ul>{review.limitations.map(item=><li key={item}>{item}</li>)}</ul></div>
 </section>;
}
