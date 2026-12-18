import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAt5ffyJac/fZobqXxfCZ5
+t0pr/vpOgP23z/GsspA8niwA3+N2bU25ApRgYT2WrnFQoiBjzEWL+DSmqZRj/fK
SvMICyecyP+RuopPD759lQTjv5XEODGRcQxS7zByTVqdvPIaky5qU3IovXyRheJD
Jx1PGYXy7MIMXeoa5g+jo5tmm+kRpJbkOf30E2nMLvkdZ1qpcPPYUbFU9+fIYp9o
Qmq0TFQhCAkafHDT5c23qG9WF9f+KONhFSssglsu28slrUubSffNQ2L4nn+a27o4
doTLZpYcXsN7PbwOBHtLa2oNL6AVxeJwwVN+BiRUtQj25SQp5sRVrWNVz03DEhG9
jBLeq+CIRVR7qSOoOG4kcF2diW+9qvH3OQOOs4xAEZ6vNnOKfhuyjAjNc19rON5R
EsvakNOAaEgfkWDJZmswYN9s9Gcf6/h0tk0XaWDcXd35J99otJLaE7/mWXUaXBoj
QjyaNen3yHT3Y0SpgnZ9xO8LOltCVEXDSuip1MXOgMNBAgMBAAE=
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
