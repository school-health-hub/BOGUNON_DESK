import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAyq1C0MIl9tq9vLr31kVG
VqAMnup8nXyuIkKbpFxrusWupm3hfvja0ReyErruWpWRQlH8052ypUQhlSw3sHSl
A+qQTumTpQN90UFp6OB8czboqr1KC/98SyP5zt5eHWPmAi2577tGUR8MipX4Uaoe
DjoGjmcJBPcnDee37ubG5jdQ5OcNpRjUo6CWktC8e5WEkpdekzIeMWhGajaPxoxC
BQaQQA5s78YlOjXmu5ajQdDeQJmZoBIcxD6AqfV/DnNVsbSegdOY2j9nV6l3BIFl
4u+moK0IaYMPfm9alKt8t3CtrPoTZt6tpcTZRljHiNKk90+euSJzA1AssthP3JyQ
ka4e/EZ2Xxsb3umeUMTX5eZhbLDWeEfT5/DuGakR4ocPw1uJEpKKhhahk795gNyp
gxnXHj5tyo/t1vS0XEq5t/7RqpPMYgEgbYehXsHYoQwJW4vSUzHehrWreUF8eDzm
6q2WV3GIBYwgZu3CNGK9yhhiJpYGUr47A2YcgTfw44aVAgMBAAE=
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
