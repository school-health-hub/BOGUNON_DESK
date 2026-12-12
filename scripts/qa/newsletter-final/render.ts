import {createNewsletterProject} from '../../../src/newsletter/project'
import {createNewsletterDesignState,parseNewsletterDesignStateV2} from '../../../src/newsletter/rendering/designSchema'
import {upgradeNewsletterDesignStateV2} from '../../../src/newsletter/rendering/designState'
import {applySkillMasterPreset} from '../../../src/newsletter/rendering/skillMasterPreset'
import {applySeptemberA4Preset} from '../../../src/newsletter/rendering/skillMasterA4'
import {attachApprovedMascot} from '../../../src/newsletter/rendering/bundledMascot'
import {applyStudentArt} from '../../../src/newsletter/rendering/studentArt'
import {compileRenderDocument} from '../../../src/newsletter/rendering/renderDocument'
import {buildNewsletterScene} from '../../../src/newsletter/rendering/renderScene'
import {generateNewsletterOutputs} from '../../../src/newsletter/output/outputEngine'
import {BrowserSvgRasterizer} from '../../../src/newsletter/output/browserRasterizer'
import {PdfLibImageComposer} from '../../../src/newsletter/output/pdfComposer'
const titles=['손 위생과 기침 예절','추워지는 날씨, 안전한 학교생활','올바른 약 복용','건강한 음료 선택','담배 권유 거절하기','핫팩 안전하게 사용하기']
const actions=[['비누로 손 씻기','기침할 때 입 가리기','사용한 휴지 버리기','불편하면 선생님께 알리기'],['날씨에 맞게 옷 입기','복도에서 천천히 걷기','미끄러운 바닥 살피기','위험한 곳 선생님께 알리기'],['약 복용 방법 확인하기','정해진 시간 지키기','다른 사람 약 먹지 않기','불편하면 보건실 방문하기'],['목마르면 물 마시기','카페인 표시 확인하기','단 음료 줄이기','잠들기 전 카페인 피하기'],['담배 권유 거절하기','금연 구역 지키기','친구의 선택 존중하기','도움이 필요하면 상담하기'],['핫팩 사용법 확인하기','맨살에 오래 대지 않기','잠들기 전 핫팩 떼기','피부가 불편하면 알리기']]
function encode(bytes:Uint8Array){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s)}
async function run(month:number,malformed=false,sceneOnly=false){
 const now=`2026-${month}-16T04:00:00.000Z`
 const project=await createNewsletterProject({projectId:`synthetic-${month}-${malformed?'prose':'rules'}`,title:`${month}월 보건소식지`,now,topics:titles.map((title,i)=>({id:`t${i}`,title,text:malformed&&i===0?'건강한 학교생활을 함께 실천합니다.':`건강한 생활을 함께 실천해요.\n${actions[i].map((s,j)=>`${j+1}. ${s}`).join('\n')}`}))})
 let design=upgradeNewsletterDesignStateV2(createNewsletterDesignState({projectId:project.projectId,canonicalProjectRevision:1,schoolName:'합성고등학교',issueLabel:`2026년 ${month}월`,now}),now)
 for(let i=1;i<=6;i++)design=applySkillMasterPreset(design,{cardIndex:i,now})
 design=attachApprovedMascot(design,now)
 const ids=['01-winter-gut','02-cold-commute','03-antibiotics','04-caffeine','05-tobacco-refusal','06-hotpack']
 design=applyStudentArt(design,{kind:'card',index:0},'restore-cover-hero',now)
 for(let i=0;i<6;i++)design=applyStudentArt(design,{kind:'card',index:i+1},ids[i],now)
 design=applySeptemberA4Preset(design,now)
 const a4Layout={...design.a4Layout,brand:{...design.a4Layout.brand!,utilityText:'보건실 이용 전 선생님께 알려 주세요.',closingText:'건강한 생활 습관을 함께 실천해요.',sourceText:'합성 QA 원고 · 실제 배포 자료 아님'}}
 const cardLayouts=design.cardLayouts.map(c=>({...c,editorial:c.editorial?{...c.editorial,season:month===12?'winter' as const:'autumn' as const}:undefined}))
 const snapshot={designSchemaVersion:2 as const,canonicalProjectRevision:design.canonicalProjectRevision,templateId:design.templateId,templateVersion:design.templateVersion,publicationMeta:design.publicationMeta,assetManifest:design.assetManifest,a4Layout,cardLayouts}
 design=parseNewsletterDesignStateV2({...design,...snapshot,revisionHistory:design.revisionHistory.map(e=>e.revision===design.designRevision?{...e,snapshot}:e)})
 const doc=compileRenderDocument({project,projectRevision:1,design,designRevision:design.designRevision})
 const scene=buildNewsletterScene(doc)
 if(sceneOnly)return {scene,issues:doc.issues}
 let publicationError='';try{await generateNewsletterOutputs({project,projectRevision:1,design,designRevision:design.designRevision,createdAt:now,rasterizer:new BrowserSvgRasterizer(),pdfComposer:new PdfLibImageComposer()})}catch(e){publicationError=String(e)}
 const result={issues:doc.issues,scene,design,project,publicationError}
 try{const bundle=await generateNewsletterOutputs({purpose:'qa',project,projectRevision:1,design,designRevision:design.designRevision,createdAt:now,rasterizer:new BrowserSvgRasterizer(),pdfComposer:new PdfLibImageComposer()});return {...result,manifest:bundle.manifest,outputs:[bundle.a4Png,...bundle.cardPngs,bundle.a4Pdf,bundle.cardsPdf].map(({bytes,...a})=>({...a,base64:encode(bytes)}))}}
 catch(e){return {...result,error:String(e)}}
}
Object.assign(window,{runNewsletterQa:run})

// Preview evidence uses the same SVG serializer and browser rasterizer; it is
// explicitly separate from outputEngine's approval-gated publication path.
import {renderNewsletterSceneSvg} from '../../../src/newsletter/output/svgRenderer'
import {resolveDesignAssets} from '../../../src/newsletter/rendering/assetResolution'
Object.assign(window,{renderRecordedPreview:async(scene:Parameters<typeof renderNewsletterSceneSvg>[0],design:Parameters<typeof resolveDesignAssets>[0])=>{
 const assets=await resolveDesignAssets(design,design.designRevision)
 const rasterizer=new BrowserSvgRasterizer();await rasterizer.ensureFontReady()
 return encode(await rasterizer.rasterize({svg:renderNewsletterSceneSvg(scene,assets),width:2480,height:3508}))
}})
import {inspectUserImage,registerImportedChatGptImage,approveAndPlaceImportedImage} from '../../../src/newsletter/userImageImport'
import {serializeStudioDocument,parseStudioDocument,createStudioAssetResolver,addStudioAssetFiles} from '../../../src/newsletter/studioDocument'
Object.assign(window,{prepareImageRestoreQa:async()=>{
 const now='2026-12-16T04:00:00.000Z'
 const project=await createNewsletterProject({projectId:'synthetic-image-restore',title:'합성 이미지 복원 검증',now})
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#7dd3c5';ctx.fillRect(0,0,96,96)
 const blob=await new Promise<Blob>(resolve=>canvas.toBlob(b=>resolve(b!),'image/png'))
 const file=new File([blob],'synthetic-only.png',{type:'image/png'})
 const image=await inspectUserImage(file,async()=>({width:96,height:96}))
 let design=upgradeNewsletterDesignStateV2(createNewsletterDesignState({projectId:project.projectId,canonicalProjectRevision:1,now}),now)
 design=approveAndPlaceImportedImage(registerImportedChatGptImage(design,image,now),{assetId:image.assetId,topicIndex:0,now})
 return {json:serializeStudioDocument({project,design}),bytes:encode(image.bytes),reference:`asset:${image.sha256}`}
},checkImageRestoreQa:async(input:{json:string;bytes:string;reference:string})=>{
 const doc=parseStudioDocument(JSON.parse(input.json));let missing='',tampered=''
 try{await createStudioAssetResolver(doc.design,new Map()).resolve(input.reference)}catch(e){missing=String(e)}
 const bytes=Uint8Array.from(atob(input.bytes),s=>s.charCodeAt(0))
 const file={name:'synthetic-only.png',arrayBuffer:async()=>bytes.buffer}
 const connected=await addStudioAssetFiles(doc.design,new Map(),[file])
 const restored=await createStudioAssetResolver(doc.design,connected).resolve(input.reference)
 try{await addStudioAssetFiles(doc.design,new Map(),[{name:'wrong.png',arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer}])}catch(e){tampered=String(e)}
 return {missing,tampered,restored:encode(restored)===input.bytes,exportApproval:doc.design.assetManifest[0]?.exportApproval,jsonContainsImageBytes:input.json.includes(input.bytes)}
}})
