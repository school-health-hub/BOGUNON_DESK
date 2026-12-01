export type UpdateState = Readonly<{
  phase:'unavailable'|'idle'|'checking'|'current'|'available'|'downloading'|'ready'|'installing'|'failed';
  currentVersion:string;
  confirmationId?:string;
  nextVersion?:string;
  notes?:string;
  progress?:number;
  receivedBytes?:number;
  totalBytes?:number;
  bytesPerSecond?:number;
  installSupported?:boolean;
  message?:string;
}>;
