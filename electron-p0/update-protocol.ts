export type UpdateState = Readonly<{
  phase:'unavailable'|'idle'|'checking'|'current'|'available'|'downloading'|'ready'|'installing'|'failed';
  currentVersion:string;
  confirmationId?:string;
  outcome?:UpdateOutcome;
  nextVersion?:string;
  notes?:string;
  progress?:number;
  receivedBytes?:number;
  totalBytes?:number;
  bytesPerSecond?:number;
  installSupported?:boolean;
  message?:string;
}>;

export type UpdateOutcome = 'completed'|'recovery'|'uncertain';

export type SudariUpdateStatus = Readonly<{
  state: UpdateState;
  outcome?: UpdateOutcome;
  presentation: number;
  suppressed: boolean;
}>;
