const EOCD=0x06054b50,CENTRAL=0x02014b50;
const MAX_ENTRIES=10_000,MAX_EXPANDED_BYTES=100*1024*1024,MAX_RATIO=200;

/** Rejects malformed, encrypted, ZIP64 and expansion-heavy HWPX containers before the engine sees them. */
export function verifySafeHwpxArchive(bytes:Buffer):void{
 const start=Math.max(0,bytes.length-65_557);let eocd=-1;
 for(let index=bytes.length-22;index>=start;index--)if(bytes.readUInt32LE(index)===EOCD){eocd=index;break;}
 if(eocd<0||eocd+22>bytes.length)throw Error('CORRUPT_DOCUMENT');
 const entries=bytes.readUInt16LE(eocd+10),centralBytes=bytes.readUInt32LE(eocd+12),centralOffset=bytes.readUInt32LE(eocd+16);
 if(entries===0||entries===0xffff||centralBytes===0xffffffff||centralOffset===0xffffffff||entries>MAX_ENTRIES||centralOffset+centralBytes>eocd)throw Error('CORRUPT_DOCUMENT');
 let cursor=centralOffset,expanded=0,compressed=0;
 for(let index=0;index<entries;index++){
  if(cursor+46>bytes.length||bytes.readUInt32LE(cursor)!==CENTRAL)throw Error('CORRUPT_DOCUMENT');
  const flags=bytes.readUInt16LE(cursor+8),packed=bytes.readUInt32LE(cursor+20),unpacked=bytes.readUInt32LE(cursor+24),name=bytes.readUInt16LE(cursor+28),extra=bytes.readUInt16LE(cursor+30),comment=bytes.readUInt16LE(cursor+32);
  if(flags&1||packed===0xffffffff||unpacked===0xffffffff)throw Error('CORRUPT_DOCUMENT');
  expanded+=unpacked;compressed+=packed;if(expanded>MAX_EXPANDED_BYTES||(packed===0&&unpacked>0))throw Error('RESOURCE_LIMIT');cursor+=46+name+extra+comment;
 }
 if(cursor!==centralOffset+centralBytes||compressed>0&&expanded/compressed>MAX_RATIO)throw Error('RESOURCE_LIMIT');
}
