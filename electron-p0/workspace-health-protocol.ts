import{z}from'zod';
const id=z.uuid(),text=z.string().trim().min(1).max(120),date=z.iso.date();
export const kind=z.enum(['medicine','aed','event']);
const base=z.object({school:id}),write=base.extend({request:id});
export const healthInputs={status:base.strict(),read:base.extend({kind:z.enum(['aed','event'])}).strict(),
 save_device:write.extend({id:id.nullable(),version:z.number().int().nonnegative(),name:text,location:z.string().trim().min(1).max(200),battery:date.nullable(),pads:date.nullable(),next:date.nullable()}).strict(),
 check_device:write.extend({device:id,version:z.number().int().positive(),on:date,status:z.enum(['ready','attention']),note:z.string().trim().max(300)}).strict(),
 save_event:write.extend({id:id.nullable(),version:z.number().int().nonnegative(),title:text,eventType:z.enum(['sports_day','school_camp','field_trip','school_trip','other']),date,location:z.string().trim().max(200),status:z.enum(['planned','in_progress','completed'])}).strict(),
 add_prep:write.extend({event:id,version:z.number().int().positive(),name:z.string().trim().min(1).max(200),required:z.number().int().min(0).max(1000000),prepared:z.number().int().min(0).max(1000000)}).strict(),
 set_prepared:write.extend({event:id,id,version:z.number().int().positive(),prepared:z.number().int().min(0).max(1000000)}).strict(),
 delegate_use:write.extend({member:id,version:z.number().int().positive(),allow:z.boolean(),consent:z.literal(true)}).strict(),
 preview_import:base.extend({kind,ids:z.array(id).min(1).max(100)}).strict(),
 commit_import:write.extend({kind,ids:z.array(id).min(1).max(100),fingerprint:z.string().regex(/^[a-f0-9]{64}$/),consent:z.literal(true)}).strict()};
export const healthStatus=z.object({available:z.boolean(),role:z.string(),canManage:z.boolean(),canImport:z.boolean(),canDelegate:z.boolean(),sources:z.array(z.object({kind,id,name:z.string()})),assistants:z.array(z.object({id,code:z.string(),version:z.number(),use:z.boolean()}))});
export const healthBoard=z.object({kind:z.enum(['aed','event']),canManage:z.boolean(),devices:z.array(z.object({id,name:z.string(),location:z.string(),battery_expiry_date:date.nullable(),pad_expiry_date:date.nullable(),next_inspection_date:date.nullable(),last_inspection_date:date.nullable(),version:z.number()})).default([]),checks:z.array(z.object({id,device_id:id,checked_on:date,status:z.string(),note:z.string()})).default([]),events:z.array(z.object({id,title:z.string(),event_type:z.string(),event_date:date,location:z.string(),status:z.string(),version:z.number()})).default([]),prep:z.array(z.object({id,event_id:id,name:z.string(),required_quantity:z.number(),prepared_quantity:z.number()})).default([])});
export type HealthKind=z.infer<typeof kind>;
export const importPreview=z.object({fingerprint:z.string(),kind,roots:z.array(z.object({id,name:z.string()})),records:z.number(),quantity:z.number(),conflicts:z.array(z.string()),excluded:z.array(z.string())});
export function activePersonalRows<T>(rows:T[]):T[]{return rows.filter(row=>!(row&&typeof row==='object'&&'school_archived'in row&&row.school_archived===true));}

export const HEALTH_METHODS=['status','read','save_device','check_device','save_event','add_prep','set_prepared','delegate_use','preview_import','commit_import'] as const;
export type HealthMethod=typeof HEALTH_METHODS[number];
export const HEALTH_READ=new Set<HealthMethod>(['status','read','preview_import']);
export type HealthRequest=(method:HealthMethod,input:Record<string,unknown>)=>Promise<unknown>;

/** Main-only consumers use the bundled form; Renderer builds reuse these same source schemas. */
export function parseHealthResult(method:HealthMethod,value:unknown,expectedKind?:unknown):unknown{
 if(method==='status')return healthStatus.parse(value);
 if(method==='read'){const result=healthBoard.parse(value);if(result.kind!==expectedKind)throw Error('health_kind_mismatch');return result;}
 if(method==='preview_import'){const result=importPreview.parse(value);if(result.kind!==expectedKind)throw Error('health_kind_mismatch');return result;}
 if(method==='delegate_use')return z.object({ok:z.literal(true)}).parse(value);
 if(method==='commit_import')return z.object({imported:z.number().int().nonnegative(),quantity:z.number()}).parse(value);
 return z.object({id:z.uuid()}).parse(value);
}
