import type {SkillManifest} from '../../skill-protocol.js';
export const SKILL_IDS=['sudari.today','sudari.task-draft','sudari.ieumoffice'] as const;
export const SKILL_REGISTRY:readonly SkillManifest[]=Object.freeze([
 Object.freeze({id:'sudari.today',version:'1.0.0',name:'오늘의 업무 조회',description:'기존 업무와 일정에서 오늘 수행·마감·긴급·기한 초과를 확인합니다.',icon:'list',type:'builtin',supported:true,aiRequired:false,externalToolRequired:false,permission:'workspace.read',confirmation:false,inputSchema:'empty-v1',outputSchema:'workspace-snapshot-v1',execution:'on-demand',cancellation:'discard-late-results'}),
 Object.freeze({id:'sudari.task-draft',version:'1.0.0',name:'업무 등록 도움',description:'검토할 제목과 날짜를 기존 할 일 추가 창으로 전달합니다. 저장은 직접 확인합니다.',icon:'plus',type:'builtin',supported:true,aiRequired:false,externalToolRequired:false,permission:'task-draft.open',confirmation:true,inputSchema:'task-draft-v1',outputSchema:'composer-handoff-v1',execution:'on-demand',cancellation:'discard-late-results'}),
 Object.freeze({id:'sudari.ieumoffice',version:'1.0.0',name:'이음오피스',description:'Windows 도구 검증 대기. 설치·다운로드·실행을 제공하지 않습니다.',icon:'file',type:'external',supported:false,aiRequired:false,externalToolRequired:true,permission:'none',confirmation:false,inputSchema:'empty-v1',outputSchema:'unavailable',execution:'on-demand',cancellation:'discard-late-results'})
] satisfies SkillManifest[]);
