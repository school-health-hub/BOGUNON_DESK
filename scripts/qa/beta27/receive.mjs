import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAovdTl1oOiL1lYi1cK/WO
U27UnmUixWyr+Q7NYEm5mTVTLubsSNt5c/10sl9Qbm9TB+TNUt4X7LQLHhyuVXpu
OWOEIpylyt+r6R08HhTXAOHB60YsGyqiWnrDD2guzwCwlwVt7gLvaKaxVWTXWSYJ
sOhXUT4uZN8sqLpwvmyXzZBwvRm3xvNi7RjXKMS35X9OXksjPYnNMRhd2vJ6FGvW
ZN5uG+WtvZ3VTiMJOGjlNlnOAqbYyY/6Lekf0IHXjCEcRF0n8vDpuz0lYNJzxrOZ
scCP81tlfJr1uhuaWBezvCU8TV6tScJNzq5hFvNmGxQwCGaqSitdNdplW2E92htG
JIuOvTaFvI+enxl13pKHSxUEAVnNT1EqCOv5y/OL9y3ByqYg8DDQUPspycwVmj0p
6drF9cRK7HET4O4kT84k74ym3aJ00gxEl1Qk0RYdVIy8RhurAFqtfzPcUaEC5JT4
0/TskREYP0gs283sOuw+6oZNMzfFYwjgUz6CcICbGCfDAgMBAAE=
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
