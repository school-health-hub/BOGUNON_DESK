import {publicEncrypt,randomBytes,createCipheriv} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {appendFileSync} from 'node:fs';
const recipient=`
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAzn1Uv7hhyXUjUDJug5vZ
PkjrcJmK5lovXIx2+5zwGKp3LXD/8OTenleuLyVh/LRXaaMtFIjth4loCKBSPasy
2GGWHklxuKJgAYyYdT0yCcETVlLnq/hh2+VIyeOw8VZdkW1ciuAytUDQuaG5KiqK
2eNq9+Qa+JpbKey1ZaXtRq/S0LUbyI+jpMx64EY/l8AnFPKsRcFZmFjWW3HfjegW
1I16hX7mc7iG4PR5KdWpgftXCo0OiLoAHzG7Q8yl/6GM+TCeHoLiaR9K40F2G98K
52bfuh5PkXcQRD3nWwbKi3RLsFf50FiV63MH6dQMUksnYPnYy5/GNigfHGKT78R8
ZekU9je1UfZwBF9gAIRbpezjJYnmZT4qlAtN4cqSbUg/KD7SOCEGGp8Z2eAxT3dy
7GVOaGhWL8ggx6vkuJkPgDLVCFKpITTvXgaX5WqNo6V/9PLI6ES3GeEBmoD9Da0k
ZC7UergWYXyAuqfUGMupqG/s4LJf585uMZ6sQo4SQ3AnAgMBAAE=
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
