import {readFile} from 'node:fs/promises';
import {extractFile} from '@electron/asar';
const path=process.argv[2];if(!path)throw Error('Configuration target required');
try{
 const content=path.endsWith('.asar')?extractFile(path,'account-config.json').toString():await readFile(path,'utf8');
 const value=JSON.parse(content);
 if(value.origin!=='https://xxownwxxajzrviuvvfiu.supabase.co'||typeof value.publishableKey!=='string'||!value.publishableKey)throw Error();
 const key=value.publishableKey;
 if(key.startsWith('sb_secret_'))throw Error();
 if(!key.startsWith('sb_publishable_')){
 const payload=JSON.parse(Buffer.from(key.split('.')[1]??'','base64url').toString());
 if(payload.role!=='anon')throw Error();
 }
 console.log('PASS public BOGUNON config present, approved fixed origin, no server-role key; values withheld');
}catch{console.error('BOGUNON_PUBLIC_CONFIG_INVALID');process.exitCode=1;}
