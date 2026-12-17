import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAx88SwVnzxEtPBhVkbd7L
xuQRiijPJNpkD3Q/ijHFCqPjyNOcnOx/eq0H+KQYTPeBeQ0Pv4dYmWpadrMSyDHh
RobABjNx3aaRJsOz3U4VJrYaL3p9L1W/bTjNZlQ/rePkBbkIIenzCocplnp7kYqJ
gRbvPqWn95lxGD37sWBjQc5VqfCY3ZOBVhKZscfiotarW8tr++DO2UkuvU3svQXB
o+OXJG/734moRASfqEk73FWDKEqacnFEH3+qVnxxqDOYDXKSEQAK9SopM3k/5rP/
yh9oEM7zurfTl0r2fY/m+WQOoWACifIHluRwYiDRh1++6XETm8pPwTLhqr57+RDP
1fBnO0+e+TiN/0lowXbvgaQurpGDwyjQSCtXX80FjRmkbDf19OQ+yDBDHMvoHWyd
TnnNmRzk9ECerYJnWnsD8SCaCYMpeXzmr3KzhhGu8E0A9V90gTQJH3crFmnj1LU7
XJw8BeTtGAOCs1XJoOkzJM232mRKv0/qW8imNe3Jm8kDAgMBAAE=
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
