import {fitCoverTitle} from "./coverTitleFit"
import { compileOfficialTemplate } from "./officialTemplateCompiler"
import type { SceneLayer } from "./renderScene"
import type { ImagePolygon } from "./imagePolygon"
import { parseNewsletterProject, type NewsletterProject } from "../schema"
import { structureCanonicalText } from "./contentStructure"
import { parseNewsletterDesignState, type CardDesignLayoutV2, type DesignSnapshot, type DesignSnapshotV2, type NewsletterDesignState, type TextStyle } from "./designSchema"
import { validateNewsletterDocument } from "./renderScene"
import { layoutText, type TextMeasurer } from "./typography"
import { compileEditorialCard, type RenderEditorial } from "./editorialCompiler"

export class RenderRevisionNotFoundError extends Error {
  readonly name = "RenderRevisionNotFoundError"
  constructor(readonly kind: "project" | "design", readonly revision: number) { super(`${kind} revision not found: ${revision}`) }
}
export class RenderContractMismatchError extends Error {
  readonly name = "RenderContractMismatchError"
  constructor(readonly reason: string) { super(`render contract mismatch: ${reason}`) }
}
export class RenderAssetNotApprovedError extends Error {
  readonly name = "RenderAssetNotApprovedError"
  constructor(readonly assetId: string) { super(`render asset is not approved: ${assetId}`) }
}

export type TextProvenance =
  | { readonly kind: "project-title" }
  | { readonly kind: "topic-title"; readonly topicId: string }
  | { readonly kind: "canonical-section"; readonly sectionId: string; readonly sourceText: string }
  | { readonly kind: "publication-meta" }
  | { readonly kind: "design-text"; readonly pageId: string; readonly field: "slogan" | "closing" | "utilityText" | "closingText" | "sourceText" }
  | { readonly kind: "template-static"; readonly templateVersion: number }

export type Frame = { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
export type RenderTextBlock = { readonly id: string; readonly text: string; readonly lines: readonly string[]; readonly frame: Frame; readonly style: TextStyle; readonly provenance: TextProvenance }
export type RenderIssue = { readonly kind: "overflow" | "missing-text" | "orphan-character" | "orphan-particle" | "layout-collision" | "clip-bounds"; readonly pageId: string; readonly blockId: string; readonly message: string }
export type RenderImage = { readonly visible?: boolean; readonly clipPolygon?: ImagePolygon; readonly edgePolicy?: "rounded" | "none" | "soft" | "feather"; readonly slotId: string; readonly assetId?: string; readonly frame: Frame; readonly fit: "contain" | "cover" }
export type RenderPage = {
  readonly officialLayers?: readonly SceneLayer[];
  readonly editorial?: RenderEditorial;
  readonly pageId: string; readonly width: number; readonly height: number; readonly background: string; readonly templateVersion: number;
  readonly title: RenderTextBlock; readonly body: RenderTextBlock; readonly badge?: RenderTextBlock; readonly lead?: RenderTextBlock; readonly closing?: RenderTextBlock;
  readonly actions?: readonly RenderTextBlock[];
  readonly topicOverview?: readonly RenderTextBlock[];
  readonly image: RenderImage; readonly mascot?: RenderImage; readonly seasonalDecoration?: RenderImage; readonly accent?: string; readonly listMarkerStyle?: "source" | "number" | "dot" | "check"; readonly structured: boolean
}
export type RenderModule = {
  readonly moduleId: string; readonly moduleFrame: Frame; readonly topicId: string; readonly sectionId: string; readonly number?: RenderTextBlock; readonly title: RenderTextBlock;
  readonly body: RenderTextBlock; readonly lead?: RenderTextBlock; readonly closing?: RenderTextBlock; readonly image: RenderImage;
  readonly accent?: string; readonly listMarkerStyle?: "source" | "number" | "dot" | "check"; readonly structured: boolean
}
export type RenderDocument = {
  readonly projectId: string; readonly projectRevision: number; readonly designRevision: number; readonly templateVersion: number;
  readonly a4: { readonly compositionPreset?: "september-master"; readonly editorialLayout?: true; readonly editorialSeason?: "spring" | "summer" | "autumn" | "winter" | "none"; readonly pageId: "a4-page"; readonly width: 1240; readonly height: 1754; readonly exportWidth: 2480; readonly exportHeight: 3508; readonly safeMargin: 59; readonly background: string; readonly templateVersion: number; readonly title: RenderTextBlock; readonly publicationMeta: RenderTextBlock; readonly modules: readonly RenderModule[]; readonly mascot?: RenderImage; readonly seasonalDecoration?: RenderImage; readonly utility?: RenderTextBlock; readonly closing?: RenderTextBlock; readonly footer: RenderTextBlock }
  readonly cards: readonly RenderPage[]; readonly issues: readonly RenderIssue[]
}
type CompileInput = { readonly project: NewsletterProject; readonly projectRevision: number; readonly design: NewsletterDesignState; readonly designRevision: number; readonly measureText?: TextMeasurer }

function block(id: string, pageId: string, text: string, frame: Frame, style: TextStyle, provenance: TextProvenance, issues: RenderIssue[], measureText?: TextMeasurer, required = true, semanticActions = false, fitTitle = false): RenderTextBlock {
  const fittedStyle=fitTitle?fitCoverTitle(text,style,frame,measureText):style
  const layout = layoutText(text, fittedStyle, frame, measureText, semanticActions ? "newsletter-actions" : undefined)
  if (required && text.trim().length === 0) issues.push({ kind: "missing-text", pageId, blockId: id, message: "필수 텍스트가 비어 있습니다." })
  if (text.length > 0 && layout.overflow) issues.push({ kind: "overflow", pageId, blockId: id, message: `텍스트 높이 ${Math.ceil(layout.requiredHeight)}px가 영역 ${frame.height}px를 초과합니다.` })
  for (const kind of layout.issues) issues.push({ kind, pageId, blockId: id, message: kind === "orphan-character" ? "한 글자 고아 줄이 발생했습니다." : "짧은 조사가 단독 줄에 배치되었습니다." })
  return { id, text, lines: layout.lines, frame, style:fittedStyle, provenance }
}
function projectRevision(project: NewsletterProject, revision: number): NewsletterProject["revisionHistory"][number] {
  const source = project.revisionHistory.find((entry) => entry.revision === revision)
  if (source === undefined) throw new RenderRevisionNotFoundError("project", revision)
  return source
}
function designRevision(design: NewsletterDesignState, revision: number): DesignSnapshot {
  const source = design.revisionHistory.find((entry) => entry.revision === revision)
  if (source === undefined) throw new RenderRevisionNotFoundError("design", revision)
  return source.snapshot
}
function isV2(snapshot: DesignSnapshot): snapshot is DesignSnapshotV2 { return "designSchemaVersion" in snapshot && snapshot.designSchemaVersion === 2 }
function isV2Module(module: DesignSnapshot["a4Layout"]["modules"][number]): module is DesignSnapshotV2["a4Layout"]["modules"][number] { return "titleFrame" in module }
function isV2Card(layout: DesignSnapshot["cardLayouts"][number]): layout is CardDesignLayoutV2 { return "leadFrame" in layout }
const LIST_PREFIX = /^\s*(?:[-*•‣▪◦]|\d+[.)])\s+/u
function actionText(actions: readonly string[], style: CardDesignLayoutV2["listMarkerStyle"]): string {
  if (style === "source") return actions.join("\n")
  return actions.map((action, index) => {
    const source = action.replace(LIST_PREFIX, "")
    const marker = style === "number" ? `${index + 1}.` : style === "check" ? "✓" : "•"
    return `${marker} ${source}`
  }).join("\n")
}
function expandedBodyFrame(leadFrame: Frame, actionFrame: Frame, hasLead: boolean): Frame {
  if (hasLead) return actionFrame
  return { ...actionFrame, y: leadFrame.y, height: actionFrame.y + actionFrame.height - leadFrame.y }
}
function moveTopPreservingBottom(frame: Frame, delta: number): Frame {
  const applied = Math.min(Math.max(delta, 0), frame.height)
  return { ...frame, y: frame.y + applied, height: frame.height - applied }
}
function reflowA4ModuleFrames(input: {
  readonly titleText: string
  readonly leadText: string
  readonly titleFrame: Frame
  readonly leadFrame: Frame
  readonly actionFrame: Frame
  readonly imageFrame: Frame
  readonly titleStyle: TextStyle
  readonly bodyStyle: TextStyle
  readonly measureText?: TextMeasurer
}): { readonly title: Frame; readonly lead: Frame; readonly action: Frame; readonly image: Frame } {
  const titleLayout = layoutText(input.titleText, input.titleStyle, input.titleFrame, input.measureText)
  const titleHeight = Math.ceil(titleLayout.requiredHeight)
  const titleDelta = titleLayout.lines.length === 2 && titleHeight > input.titleFrame.height ? titleHeight - input.titleFrame.height : 0
  const title = titleDelta === 0 ? input.titleFrame : { ...input.titleFrame, height: titleHeight }
  const leadAfterTitle = moveTopPreservingBottom(input.leadFrame, titleDelta)
  const actionAfterTitle = moveTopPreservingBottom(input.actionFrame, titleDelta)
  const image = moveTopPreservingBottom(input.imageFrame, titleDelta)
  const leadLayout = layoutText(input.leadText, input.bodyStyle, leadAfterTitle, input.measureText)
  const leadHeight = Math.ceil(leadLayout.requiredHeight)
  const leadDelta = input.leadText.length > 0 && leadHeight > leadAfterTitle.height ? leadHeight - leadAfterTitle.height : 0
  return {
    title,
    lead: leadDelta === 0 ? leadAfterTitle : { ...leadAfterTitle, height: leadHeight },
    action: moveTopPreservingBottom(actionAfterTitle, leadDelta),
    image,
  }
}
function fitA4Header(text: string, title: Frame, meta: Frame, style: TextStyle, contentTop: number, measureText?: TextMeasurer) {
  const gap = meta.y - (title.y + title.height)
  for (const fontSize of [style.fontSize, 64, 56, 48, 40, 32]) {
    const candidate = { ...style, fontSize }
    const height = Math.max(title.height, Math.ceil(layoutText(text, candidate, title, measureText).requiredHeight))
    const metaY = Math.max(meta.y, title.y + height + Math.max(0, gap))
    if (metaY + meta.height <= contentTop) {
      return { title: { ...title, height }, meta: { ...meta, y: metaY }, style: candidate }
    }
  }
  return { title, meta, style }
}
function verifyAssets(snapshot: DesignSnapshot): void {
  const assets = new Map(snapshot.assetManifest.map((asset) => [asset.id, asset]))
  const brandImages = isV2(snapshot) ? [
    ...(snapshot.a4Layout.brand === undefined ? [] : [snapshot.a4Layout.brand.mascot, snapshot.a4Layout.brand.seasonalDecoration]),
    ...snapshot.cardLayouts.flatMap((card) => [...(card.editorial?.moduleImages ?? []), ...(card.brand === undefined ? [] : [card.brand.mascot, ...(card.brand.seasonalDecoration === undefined ? [] : [card.brand.seasonalDecoration])])]),
  ] : []
  for (const image of [...snapshot.cardLayouts.map((card) => card.image), ...snapshot.a4Layout.modules.map((module) => module.image), ...brandImages]) {
    if (image.assetId === undefined) continue
    const asset = assets.get(image.assetId)
    const registry = asset?.registry
    const registryApproved = !isV2(snapshot) || (registry?.classification !== "OFFICIAL_REFERENCE" && registry?.purpose !== "reference" && registry?.usageScope === "newsletter-output")
    const pendingAiReview = isV2(snapshot) && asset?.approvalStatus === "reference-only" && asset.exportApproval === "pending" && registry?.classification === "AI_GENERATED" && registryApproved
    if ((!pendingAiReview && asset?.approvalStatus !== "approved") || asset?.localReference !== `asset:${asset.sha256}` || !registryApproved) throw new RenderAssetNotApprovedError(image.assetId)
  }
}

export function compileRenderDocument(input: CompileInput): RenderDocument {
  const project = parseNewsletterProject(input.project)
  const design = parseNewsletterDesignState(input.design)
  const selectedProject = projectRevision(project, input.projectRevision)
  const snapshot = designRevision(design, input.designRevision)
  if (project.projectId !== design.projectId) throw new RenderContractMismatchError("project id differs from design sidecar")
  if (snapshot.canonicalProjectRevision !== input.projectRevision) throw new RenderContractMismatchError("design points to another canonical project revision")
  verifyAssets(snapshot)
  const issues: RenderIssue[] = []
  const editorialA4 = isV2(snapshot) && snapshot.a4Layout.brand?.editorialLayout === true
  const skillA4 = isV2(snapshot) && snapshot.a4Layout.brand?.compositionPreset === "september-master"
  const historicalTitles=project.topicTitleHistory?.find(value=>value.throughRevision>=input.projectRevision)?.titles
  const renderTopics=project.topics.map((topic,index)=>({...topic,title:historicalTitles?.[index]??topic.title}))
  const titles = new Map(renderTopics.map((topic) => [topic.id, topic.title]))
  const sections = selectedProject.snapshot.sections.map((section) => ({ ...section, text: section.userEdit?.text ?? section.aiGenerated.text }))
  for(const section of sections){if(section.topicSelection){const copy=structureCanonicalText(section.text);if(copy.kind!=="list"||copy.actions.length!==4||!copy.lead?.trim())issues.push({kind:"missing-text",pageId:"a4-page",blockId:section.id,message:"선택한 주제의 한 줄 소개와 실천 수칙 4개를 검토·작성해 주세요."})}}
  const titleStyle = { fontFamily: "Pretendard", fontSize: 72, fontWeight: 800, lineHeight: 1.2, color: "#183b4e", align: "center" } as const
  const moduleTitleStyle = { fontFamily: "Pretendard", fontSize: 30, fontWeight: 800, lineHeight: 1.25, color: "#183b4e", align: "left" } as const
  const bodyStyle = { fontFamily: "Pretendard", fontSize: 21, fontWeight: editorialA4 ? 600 : 500, lineHeight: editorialA4 ? 1.25 : 1.45, color: "#29434e", align: "left" } as const
  const metaStyle = { fontFamily: "Pretendard", fontSize: 22, fontWeight: 600, lineHeight: 1.3, color: "#50656f", align: "center" } as const
  const numberStyle = { fontFamily: "Pretendard", fontSize: 24, fontWeight: 800, lineHeight: 1.2, color: "#ffffff", align: "center" } as const
  const a4Modules = sections.map((section, index): RenderModule => {
    const module = snapshot.a4Layout.modules[index]
    if (module === undefined) throw new RenderContractMismatchError(`A4 module ${index + 1} is missing`)
    const structured = isV2Module(module)
    const content = structureCanonicalText(section.text)
    const leadText = content.kind === "list" ? content.lead ?? "" : ""
    const topicTitle = titles.get(section.topicId) ?? ""
    const frames = structured ? skillA4 ? { title: module.titleFrame, lead: module.leadFrame, action: module.actionListFrame, image: module.image.frame } : reflowA4ModuleFrames({ titleText: topicTitle, leadText, titleFrame: module.titleFrame, leadFrame: module.leadFrame, actionFrame: module.actionListFrame, imageFrame: module.image.frame, titleStyle: moduleTitleStyle, bodyStyle, measureText: input.measureText }) : undefined
    const titleFrame = frames?.title ?? { ...module.frame, height: 60 }
    const sourceBodyFrame = structured ? expandedBodyFrame(frames?.lead ?? module.leadFrame, frames?.action ?? module.actionListFrame, leadText.length > 0) : { x: module.frame.x, y: module.frame.y + 72, width: module.frame.width, height: module.frame.height - 72 }
    const closingText=structured?(editorialA4&&isV2(snapshot)?snapshot.cardLayouts[index+1]?.editorial?.closing??section.topicSelection?.closing??"":section.topicSelection?.closing??""):""
    const bodyFrame=skillA4 && structured ? module.actionListFrame : structured&&section.topicSelection&&closingText?{...sourceBodyFrame,height:Math.max(1,Math.min(sourceBodyFrame.height,module.closingFrame.y-sourceBodyFrame.y-8))}:sourceBodyFrame
    const closingStyle=structured&&editorialA4?{...bodyStyle,fontSize:18,fontWeight:650,color:module.accent,align:"center" as const}:section.topicSelection?{...bodyStyle,fontSize:18,lineHeight:1.2}:bodyStyle
    const bodyText = content.kind === "list" ? skillA4 ? content.actions.map(action => action.replace(LIST_PREFIX, "")).join("\n") : actionText(content.actions, structured ? module.listMarkerStyle : "source") : content.body
    const provenance = { kind: "canonical-section", sectionId: section.id, sourceText: section.text } as const
    return {
      moduleId: module.moduleId, moduleFrame: module.frame, topicId: section.topicId, sectionId: section.id, structured,
      ...(structured ? { number: block(`a4-number-${section.id}`, "a4-page", String(index + 1).padStart(2, "0"), { x: module.frame.x + 12, y: module.frame.y + 12, width: 40, height: 36 }, numberStyle, { kind: "template-static", templateVersion: snapshot.templateVersion }, issues, input.measureText) } : {}),
      title: block(`a4-title-${section.id}`, "a4-page", topicTitle, titleFrame, skillA4 ? { ...moduleTitleStyle, fontSize: 26 } : moduleTitleStyle, { kind: "topic-title", topicId: section.topicId }, issues, input.measureText),
      ...(structured && !skillA4 && leadText.length > 0 ? { lead: block(`a4-lead-${section.id}`, "a4-page", leadText, frames?.lead ?? module.leadFrame, bodyStyle, provenance, issues, input.measureText, false, editorialA4) } : {}),
      body: block(`a4-body-${section.id}`, "a4-page", bodyText, bodyFrame, skillA4 ? { ...bodyStyle, fontSize: 20, lineHeight: 1.23 } : bodyStyle, provenance, issues, input.measureText, true, editorialA4),
      ...(structured ? { ...(!skillA4 ? { closing: block(`a4-closing-${section.id}`, "a4-page", closingText, module.closingFrame, closingStyle, editorialA4 ? { kind: "design-text", pageId: snapshot.cardLayouts[index + 1]?.pageId ?? "a4-page", field: "closing" } : provenance, issues, input.measureText, false, editorialA4) } : {}), accent: module.accent, listMarkerStyle: module.listMarkerStyle } : {}),
      image: structured && frames !== undefined ? { ...module.image, frame: frames.image } : module.image,
    }
  })
  const cards = snapshot.cardLayouts.map((layout, index): RenderPage => {
    const section = index === 0 ? undefined : sections[index - 1]
    const source = section === undefined ? renderTopics.map((topic) => topic.title).join("\n") : section.text
    const content = structureCanonicalText(source)
    const structured = isV2Card(layout)
    const leadText = content.kind === "list" ? content.lead ?? "" : ""
    const bodyText = content.kind === "list" ? actionText(content.actions, structured ? layout.listMarkerStyle : "source") : content.body
    const provenance: TextProvenance = section === undefined ? { kind: "project-title" } : { kind: "canonical-section", sectionId: section.id, sourceText: section.text }
    const title = index === 0 ? project.title : section === undefined ? "" : titles.get(section.topicId) ?? ""
    if (structured && layout.officialTemplate !== undefined) {
      const raw = (id: string, text: string, frame: Frame, style: TextStyle, source: TextProvenance): RenderTextBlock => ({ id, text, frame, style, provenance: source, lines: [] })
      const page: RenderPage = {
        pageId: layout.pageId, width: 1200, height: 1200, background: layout.background, templateVersion: snapshot.templateVersion, structured: true,
        title: raw(`${layout.pageId}-title`, title, layout.titleFrame, layout.titleStyle, index === 0 ? { kind: "project-title" } : { kind: "topic-title", topicId: section?.topicId ?? "missing" }),
        body: raw(`${layout.pageId}-body`, bodyText, layout.bodyFrame, layout.bodyStyle, provenance),
        badge: raw(`${layout.pageId}-badge`, snapshot.publicationMeta.issueLabel, layout.titleFrame, layout.bodyStyle, { kind: "publication-meta" }),
        topicOverview: index === 0 ? (layout.officialTemplate.previewTopicIndices ?? [0, 1, 2, 3]).flatMap(topicIndex => { const topic = renderTopics[topicIndex]; return topic === undefined ? [] : [raw(`${layout.pageId}-topic-${topic.id}`, topic.title, layout.titleFrame, layout.bodyStyle, { kind: "topic-title", topicId: topic.id })] }) : undefined,
        image: layout.image,
        ...(layout.brand === undefined ? {} : { mascot: layout.brand.mascot }),
      }
      return compileOfficialTemplate(page, layout, content, (id, text, frame, style, source, required = true) => block(id, page.pageId, text, frame, style, source, issues, input.measureText, required, true, index===0&&source.kind==="project-title"), message => issues.push({ kind: "missing-text", pageId: page.pageId, blockId: `${page.pageId}-official`, message }))
    }
    const bodyFrame = structured ? expandedBodyFrame(layout.leadFrame, layout.actionListFrame, leadText.length > 0) : layout.bodyFrame
    const badgeStyle = { ...layout.bodyStyle, fontSize: Math.min(20, layout.bodyStyle.fontSize), fontWeight: 700, lineHeight: 1.2, color: structured ? layout.accent : layout.titleStyle.color, align: "left" as const }
    const badgeFrame = { x: 88, y: 72, width: 420, height: 36 }
    const previewCount = structured && layout.editorial?.compositionPreset === "september-master" && index === 0 ? 4 : sections.some(section=>section.topicSelection!==undefined)?4:structured ? layout.brand?.previewTopicCount ?? 6 : 6
    const topicOverview = index === 0 && structured ? renderTopics.slice(0, previewCount).map((topic, topicIndex) => {
      const columns = previewCount === 4 ? 4 : 2
      const column = topicIndex % columns
      const row = Math.floor(topicIndex / columns)
      const gap = 12
      const tileWidth = (layout.actionListFrame.width - gap * (columns - 1)) / columns
      const tileHeight = previewCount === 4 ? layout.actionListFrame.height : 94
      const tile = { x: layout.actionListFrame.x + column * (tileWidth + gap), y: layout.actionListFrame.y + row * 122, width: tileWidth, height: tileHeight }
      const frame = { x: tile.x + 16, y: tile.y + 14, width: tile.width - 32, height: tile.height - 28 }
      const previewCopy = sections[topicIndex] === undefined ? undefined : structureCanonicalText(sections[topicIndex].text)
      const previewLead = previewCopy?.kind === "list" ? previewCopy.lead?.trim() ?? "" : ""
      const previewText = previewLead.length === 0 || layout.editorial?.compositionPreset === "september-master" ? topic.title : `${topic.title}\n${previewLead}`
      return block(`${layout.pageId}-topic-${topic.id}`, layout.pageId, previewText, frame, { ...layout.bodyStyle, fontSize: 22, fontWeight: 700, lineHeight: 1.35, color: layout.titleStyle.color, align: "left" }, { kind: "topic-title", topicId: topic.id }, issues, input.measureText)
    }) : undefined
    const actions = index > 0 && structured && content.kind === "list" && content.actions.length === 4 ? content.actions.map((action, actionIndex) => {
      const gap = 14
      const rowHeight = (layout.actionListFrame.height - gap * 3) / 4
      const frame = { x: layout.actionListFrame.x + 18, y: layout.actionListFrame.y + actionIndex * (rowHeight + gap), width: layout.actionListFrame.width - 36, height: rowHeight }
      return block(`${layout.pageId}-action-row-${actionIndex + 1}`, layout.pageId, actionText([action], layout.listMarkerStyle), frame, { ...layout.bodyStyle, fontSize: Math.max(26, layout.bodyStyle.fontSize), fontWeight: 650, lineHeight: 1.3 }, provenance, issues, input.measureText)
    }) : undefined
    const page: RenderPage = {
      pageId: layout.pageId, width: 1200, height: 1200, background: layout.background, templateVersion: snapshot.templateVersion, structured,
      title: block(`${layout.pageId}-title`, layout.pageId, title, layout.titleFrame, layout.titleStyle, index === 0 ? { kind: "project-title" } : { kind: "topic-title", topicId: section?.topicId ?? "missing" }, issues, input.measureText,true,false,index===0),
      ...(structured ? { badge: block(`${layout.pageId}-badge`, layout.pageId, snapshot.publicationMeta.issueLabel, badgeFrame, badgeStyle, { kind: "publication-meta" }, issues, input.measureText, false) } : {}),
      ...(structured && leadText.length > 0 ? { lead: block(`${layout.pageId}-lead`, layout.pageId, leadText, layout.leadFrame, layout.bodyStyle, provenance, issues, input.measureText, false) } : {}),
      body: structured && layout.editorial !== undefined ? { id: `${layout.pageId}-body`, text: bodyText, lines: [], frame: bodyFrame, style: layout.bodyStyle, provenance } : block(`${layout.pageId}-body`, layout.pageId, bodyText, bodyFrame, layout.bodyStyle, provenance, issues, input.measureText),
      ...(actions === undefined ? {} : { actions }),
      ...(topicOverview === undefined ? {} : { topicOverview }),
      ...(structured ? { closing: block(`${layout.pageId}-closing`, layout.pageId, section?.topicSelection?.closing ?? "", layout.closingFrame, layout.bodyStyle, provenance, issues, input.measureText, false), accent: layout.accent, listMarkerStyle: layout.listMarkerStyle } : {}),
      image: layout.image,
      ...(structured && layout.brand !== undefined ? { mascot: layout.brand.mascot, ...(layout.brand.seasonalDecoration === undefined ? {} : { seasonalDecoration: layout.brand.seasonalDecoration }) } : {}),
    }
    return structured ? compileEditorialCard({ page, layout, content, make: (id, text, frame, style, source, required = true) => block(id, page.pageId, text, frame, style, source, issues, input.measureText, required, layout.editorial !== undefined,index===0&&source.kind==="project-title"), unavailable: message => issues.push({ kind: "missing-text", pageId: page.pageId, blockId: `${page.pageId}-editorial`, message }) }) : page
  })
  const footerStyle = { fontFamily: "Pretendard", fontSize: editorialA4 ? 17 : 18, fontWeight: 500, lineHeight: editorialA4 ? 1.35 : 1.4, color: "#50656f", align: editorialA4 ? "left" : "center" } as const
  const a4TitleFrame = isV2(snapshot) ? snapshot.a4Layout.titleFrame : snapshot.a4Layout.headerFrame
  const metaFrame = isV2(snapshot) ? snapshot.a4Layout.publicationMetaFrame : { ...snapshot.a4Layout.headerFrame, y: snapshot.a4Layout.headerFrame.y + 125, height: 50 }
  const standardV2 = isV2(snapshot) && !editorialA4 && snapshot.a4Layout.brand?.compositionPreset === undefined
  const header = standardV2
    ? fitA4Header(project.title, a4TitleFrame, metaFrame, titleStyle, Math.min(...a4Modules.map(module => module.moduleFrame.y)), input.measureText)
    : { title: a4TitleFrame, meta: metaFrame, style: titleStyle }
  const base: RenderDocument = {
    projectId: project.projectId, projectRevision: input.projectRevision, designRevision: input.designRevision, templateVersion: snapshot.templateVersion,
    a4: { pageId: "a4-page", width: 1240, height: 1754, exportWidth: 2480, exportHeight: 3508, safeMargin: snapshot.a4Layout.safeMargin, background: snapshot.a4Layout.background, templateVersion: snapshot.templateVersion,
      title: block("a4-main-title", "a4-page", project.title, header.title, header.style, { kind: "project-title" }, issues, input.measureText),
      publicationMeta: block("a4-publication-meta", "a4-page", `${snapshot.publicationMeta.issueLabel} · ${snapshot.publicationMeta.schoolName}`, header.meta, metaStyle, { kind: "publication-meta" }, issues, input.measureText),
      modules: a4Modules,
      ...(editorialA4 ? { editorialLayout: true as const } : {}),
      ...(isV2(snapshot) && snapshot.a4Layout.brand?.compositionPreset !== undefined ? { compositionPreset: snapshot.a4Layout.brand.compositionPreset } : {}),
      ...(isV2(snapshot) && ((snapshot.cardLayouts[0]?.editorial !== undefined && snapshot.cardLayouts[0]?.editorial?.compositionPreset !== "illustrated-ab") || editorialA4) ? { editorialSeason: snapshot.cardLayouts[0]?.editorial?.season ?? "none" } : {}),
      ...(isV2(snapshot) && snapshot.a4Layout.brand !== undefined ? {
        mascot: snapshot.a4Layout.brand.mascot,
        seasonalDecoration: snapshot.a4Layout.brand.seasonalDecoration,
        utility: block("a4-utility", "a4-page", editorialA4 ? snapshot.a4Layout.brand.utilityText ?? "" : "보건실 안내", snapshot.a4Layout.brand.utilityFrame, editorialA4 ? { ...footerStyle, fontSize: 18, fontWeight: 600, color: "#176b45" } : { ...footerStyle, fontWeight: 700, color: "#176b45" }, editorialA4 ? { kind: "design-text", pageId: "a4-page", field: "utilityText" } : { kind: "template-static", templateVersion: snapshot.templateVersion }, issues, input.measureText, editorialA4, editorialA4),
        closing: block("a4-closing", "a4-page", editorialA4 ? snapshot.a4Layout.brand.closingText ?? "" : "건강 안내는 학교 원고와 일정을 최종 확인해 주세요.", snapshot.a4Layout.brand.closingFrame, editorialA4 ? { ...footerStyle, fontSize: 18, fontWeight: 600 } : footerStyle, editorialA4 ? { kind: "design-text", pageId: "a4-page", field: "closingText" } : { kind: "template-static", templateVersion: snapshot.templateVersion }, issues, input.measureText, editorialA4, editorialA4),
      } : {}),
      footer: block("a4-footer", "a4-page", editorialA4 && isV2(snapshot) ? snapshot.a4Layout.brand?.sourceText ?? "" : "학교 보건소식 · 내용과 출처를 최종 확인해 주세요.", snapshot.a4Layout.footerFrame, footerStyle, editorialA4 ? { kind: "design-text", pageId: "a4-page", field: "sourceText" } : { kind: "template-static", templateVersion: snapshot.templateVersion }, issues, input.measureText, true, editorialA4),
    }, cards, issues,
  }
  if (base.a4.compositionPreset === "september-master") {
    for (const module of base.a4.modules) {
      const source = module.body.provenance.kind === "canonical-section" ? module.body.provenance.sourceText : module.body.text
      const content = structureCanonicalText(source)
      if (content.kind !== "list" || content.actions.length !== 4) issues.push({ kind: "missing-text", pageId: "a4-page", blockId: module.moduleId, message: "선택한 A4 디자인에는 실천 수칙 4개가 필요합니다. 원고를 확인해 주세요." })
    }
  }
  const layoutIssues = validateNewsletterDocument(base).map((issue): RenderIssue => ({ kind: issue.kind, pageId: issue.pageId, blockId: issue.layerId, message: issue.message }))
  return { ...base, issues: [...issues, ...layoutIssues] }
}
