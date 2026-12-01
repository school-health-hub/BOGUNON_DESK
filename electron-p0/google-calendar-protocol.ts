export type GoogleCalendarStatus = Readonly<{
  phase: 'unavailable' | 'disconnected' | 'connecting' | 'connected' | 'refreshing' |
    'reauth-required' | 'disconnecting' | 'error';
  email: string | null;
  reason: 'config' | 'storage' | 'cancelled' | 'denied' | 'timeout' | 'oauth' |
    'revocation' | 'removal' | 'expired' | 'revoked' | 'client-changed' | null;
}>;

export type GoogleCalendarBridge = Readonly<{
  [Method in 'status' | 'connect' | 'cancel' | 'disconnect' | 'reconnect' | 'switchAccount' |
    'refreshStatus']: () => Promise<GoogleCalendarStatus>;
}>;

export const googleCalendarMethods = ['status', 'connect', 'cancel', 'disconnect', 'reconnect',
  'switchAccount', 'refreshStatus'] as const satisfies readonly (keyof GoogleCalendarBridge)[];
