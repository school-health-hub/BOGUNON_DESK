import ts from 'typescript';
import {readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
export function specializeStore(code,name='module.js'){
 const file=ts.createSourceFile(name,code,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);
 const truth=node=>ts.isIdentifier(node)&&node.text==='STORE_BUILD'?true:ts.isPrefixUnaryExpression(node)&&node.operator===ts.SyntaxKind.ExclamationToken&&ts.isIdentifier(node.operand)&&node.operand.text==='STORE_BUILD'?false:undefined;
 const result=ts.transform(file,[context=>{const visit=node=>{
   if(ts.isConditionalExpression(node)){const value=truth(node.condition);if(value!==undefined)return ts.visitNode(value?node.whenTrue:node.whenFalse,visit);}
   if(ts.isIfStatement(node)){const value=truth(node.expression);if(value!==undefined)return ts.visitNode(value?node.thenStatement:node.elseStatement??ts.factory.createEmptyStatement(),visit);}
   return ts.visitEachChild(node,visit,context);
 };return root=>ts.visitNode(root,visit);}]);
 try{return ts.createPrinter().printFile(result.transformed[0]);}finally{result.dispose();}
}
export async function specializeStoreOutput(root){
 for(const relative of ['main/main.mjs','preload/preload.cjs']){
   const path=join(root,relative),code=await readFile(path,'utf8');
   await writeFile(path,(relative.endsWith('.cjs')?'const __BOGUNON_STORE__=true;\n':'')+specializeStore(code,relative));
 }
 await writeFile(join(root,'distribution.js'),"export const STORE_BUILD=true;\nexport const distributionProfileName=base=>base+'-STORE';\nexport const storeUpdateMessage='Microsoft Store에서 앱을 업데이트합니다.';\nexport function assertDistributionAction(action){if(action==='finance'||action.startsWith('p2:finance:')||action.startsWith('p0:update:')&&action!=='p0:update:status')throw Error('Store channel action denied');}\n");
 // Remove emitted Finance code only in the new Store build output, never user data/source.
 for(const name of await readdir(join(root,'main')))if(/^finance-/.test(name))await rm(join(root,'main',name));
 await rm(join(root,'finance-protocol.js'),{force:true});
 await writeFile(join(root,'update-config.json'),'{"enabled":false,"channel":"store"}');
 await writeFile(join(root,'distribution.json'),'{"channel":"store","finance":false,"updates":"microsoft-store","profileSuffix":"-STORE","automaticMigration":false}');
}
