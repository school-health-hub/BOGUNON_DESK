export type StoreBackupModule=Readonly<{id:string;label:string;bytes:number}>;
export type BackupResult<T>=Readonly<{ok:true;data:T}>|Readonly<{ok:false;message:string}>;
export type BackupPreview=Readonly<{token:string;createdAt:string;modules:readonly StoreBackupModule[]}>;
export type StoreBackupBridge=Readonly<{
 status():Promise<BackupResult<{message:string}>>;
 exportBackup(input:{password:string}):Promise<BackupResult<{modules:number}>>;
 prepare(input:{password:string}):Promise<BackupResult<BackupPreview>>;
 restore(input:{token:string;moduleId:string}):Promise<BackupResult<{restarting:true}>>;
 cancel():Promise<BackupResult<null>>;
}>;
