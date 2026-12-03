import type {BogunonRow} from '../../bogunon-calendar-protocol.js';
import {shiftDate} from '../google-calendar/read-model.js';
export type BogunonDisplayEvent=Readonly<{source:'BOGUNON';accountId:string;calendarId:'bogunon';eventId:string;title:string;description?:string;location?:string;color?:string;timeZone:string;
 timing:Readonly<{allDay:true;start:string;endExclusive:string}>|Readonly<{allDay:false;start:string;endExclusive:string}>;row:BogunonRow;endUnspecified:boolean}>;
export function projectBogunon(row:BogunonRow):BogunonDisplayEvent{
 const start=row.start_date+'T'+row.start_time+'+09:00';
 // An unspecified end time uses the inclusive stored end date only as a display boundary.
 // It is labelled unspecified and is never written back as an invented event time.
 const unspecifiedEnd=row.is_all_day?'':shiftDate(row.end_date,1)+'T00:00:00+09:00';
 const timing=row.is_all_day?{allDay:true as const,start:row.start_date,endExclusive:shiftDate(row.end_date,1)}:
  {allDay:false as const,start,endExclusive:row.end_time?row.end_date+'T'+row.end_time+'+09:00':unspecifiedEnd};
 return {source:'BOGUNON',accountId:row.user_id,calendarId:'bogunon',eventId:row.id,title:row.title,description:row.description??row.memo??'',location:row.location??'',color:'#9c7891',timeZone:'Asia/Seoul',timing,row,endUnspecified:!row.is_all_day&&row.end_time===null};
}
