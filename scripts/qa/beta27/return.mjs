import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAvQqbm5cbpFvc2IMPztbK
9omFeF+7I0pvz6wjEUoEi04BGU8QMKCV1CX55QlR+S7cK/24y29fzQRphWnc9nkO
ODSlL/RjipjybVmxQ5R2ypRib0Iwoyp0Vv3z5R9YUITPCsI8szoi7mghjD01SW8i
d53qabluLSJX4D6SySXqUO7M2azDJIoGDPRBCXXuELyLJBIduKc8uS2WDGVdb5cq
KT34J2XgQ8mdG/YinPLf9bSTYaRHYx1epl2Q1791uUFpmt2cPMH9f8IBmuUfbZQd
FMLL/ZxitjYb0s2czsyAj7l0WQREQ4F19KW98W7bAx/dK4SOYRjnZT97kgbwVOLO
Teh9s4tG1Ab49lf6lp+yEAjgabU6xO9ctQ/cSL+jgehRGJ//jVUMJJJX2vB+oNaD
YNVqYKc8sxKg3kbo6rG4EzEXelMUE8Gn+LyspwL/h67d++kRJh2tgwmGTc0ta0iY
8VqVrlJBQRUZtJwYgj1LCHqT+RQM1OQPpfk6lnsCdmR3AgMBAAE=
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
