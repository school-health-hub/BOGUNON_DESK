import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAsVIFAnZduP+aZdOin9IY
4NtkUEGO7he2tlhihRG83qNBY4sF0tksVG8vSAkglEXyDmTqXECTWEk7y0qissSd
NS3+dzAuEEHeUHRXAyRluKNODkEF44wrLxqQTcoZhVWVpQrn02ku0se8eaqreesQ
ctsiipa/0TK9jncBwNU6UExiLqpgP3vhZa81rzZS+lAU6ky73WLpy9DNIxMe5BJh
h0hG3wmaIqXFI0kM37+eLpevzHZ9XA/eCGn84TX0WbAqubs6EXTLBM1cPZzrCTDY
Zk5ue8eNOrEobh5uW+MWfgxw7dmdcWJTOD64h5MaMvdWiABHFOtoJstLSMfOtoqi
kpTnnFwmQRxe+jLdUHWDSo5dpHv/n/KEbBLIDGa6wGMiXpI6YDcVEuK8ktssjcsR
Pg/dDIrFpZTiFX35tNxjCpMaPW22U6u/CluvjDMhZDUUsjHcLasFOY8qSlC9GTeS
T3P6mn9NxB29U1oh7FRx+uwn6Y2FfgAodO27tD7Xd1yVAgMBAAE=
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
