import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export type SudariArtwork={uiFont?:string;character?:string;wordmark?:string;};
const asset=async(root:string,file:string)=>readFile(join(root,file)).then(buffer=>buffer.toString('base64')).catch(()=>undefined);

export async function readSudariArtwork(root:string):Promise<SudariArtwork>{
  const [uiFont,character,wordmark]=await Promise.all([
    asset(root,'PretendardVariable.woff2'),asset(root,'greeting.png'),asset(root,'pacifico-Pacifico-Regular.ttf'),
  ]);
  return {uiFont,character,wordmark};
}


export function sudariArtworkCss(artwork:SudariArtwork):string{
  return [
    artwork.uiFont?`@font-face{font-family:Pretendard;src:url(data:font/woff2;base64,${artwork.uiFont});font-weight:100 900;font-display:swap}`:'',
    artwork.wordmark?`@font-face{font-family:SudariWordmark;src:url(data:font/ttf;base64,${artwork.wordmark});font-display:swap}`:'',
    artwork.character?`header .identity .sudari-avatar{background-image:url(data:image/png;base64,${artwork.character})}`:'',
  ].join('\n');
}
