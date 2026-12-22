import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAvRRUzg/paBkR7se2KBXc
gTGisj+ML9R2cDS0yayH+Fbgi5Lky6dZzicLHI6ZxpWgaNtAgNih4X4YbD7Y53NE
4I5mdc1XV3piOp3v7XcQROQGDV8qBpg8xQMxjqAbskQYIV8Rf7mBGE9Oo0QYmVjn
4Ot8nmFkDagmGfTMKTTyChXyMxegYcSawEORLSqo+YfaJ0TxODdin97vTu3Y/aAN
YyPankcu7P1UkowNrMYFndhcIhNjVXWmhoDGiEvHE1KTpaeIqLTiT/XbwbBwYxUM
0vLX1TjXL4/nZeBKOcmLU7sbwRrTgwOj9X+Qvd7e9hiqVSbmYknQWasynOskSBOa
1Dp+JwM4iipxfVlP6hHqdfrE1K6ZWQyVOY3rofFR0rqqLZX2FG+/d+Oxr3MZUBgF
V8iM6CIUtroDFK4t6+rFLyGTCI4q5YP1y2NYUrdr2YsTWR4Ftxe+1C4qYeK6AmpS
Xh5O3PidCWr54N8oPWK2DBMfjsmQbvoR263ZITIaisg7AgMBAAE=
-----END PUBLIC KEY-----
`;
const [source,target]=process.argv.slice(2);
const key=randomBytes(32),iv=randomBytes(12);
const stream=createWriteStream(target,{flags:'wx'});
stream.write(publicEncrypt({key:recipient,oaepHash:'sha256'},key));
stream.write(iv);
const cipher=createCipheriv('aes-256-gcm',key,iv);
await pipeline(createReadStream(source),cipher,stream);
appendFileSync(target,cipher.getAuthTag());
