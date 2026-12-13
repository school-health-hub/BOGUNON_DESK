# 02B pre-implementation checkpoint

Approved Base 99ed065f0c10de6381968906ed9be42034d18681. Single worktree /workspace/worktrees/common-ai-safety-integration, branch feature/common-ai-safety-integration. Original B checkout retained.

Reuse B pure protocol/privacy/parser/response and existing payload builder, not its authority. Reuse A abortable Rose. Implement one AiSafetyAuthority. No merge/cherry-pick.

Shared renderer holds original document plus generic generation rights. Until context migration is proven, deny shared free-prompt API/ChatGPT/newsletter/purchase image generation at Service entry points. Local editing/import/export and credential/model settings remain. Record-helper's structured existing separate approval remains outside applied operation. This restriction is authorized in 02B §9; report product impact and recovery policy. ChatGPT protected operation HOLD, no Rust helper execution.

Main snapshot is captured from prepare input, immutable within request, candidate derives in Main. Arbitrary prose cannot establish semantics safely; do not silently claim general document extraction PASS. Exact source lines and B grammar remain safe minimum.

## Implementation adjustments

- Existing Main tsconfig rootDir is electron-p0 and NodeNext; importing Renderer src/summaryExtractor directly fails TS6059/TS2835. Retain existing local extractor in its existing workflow. Main localCandidate validates a private cloned input snapshot, finite projection and exact retained source lines; it does not implement a second natural-language engine. General prose-to-safe projection remains HOLD when meaning/provenance cannot be verified. Input snapshot is renderer-supplied text copied in Main, not an independently authenticated filesystem original. This limitation affects source-provenance claims, not the bounded outbound data policy.
- No normalized CRLF/fullwidth punctuation expansion. Existing strict rejection remains.
- Use Main-only approval state rather than exposing B's token to Renderer. requestId lookup is gated by actual sender/mainFrame identity and URL; no approve(Boolean) API.
- Exact UTF-8 JSON body string is built once and handed unchanged to aiJson/fetch. All constants/prompt/context are in that string. Credential account generation is checked separately; secrets are not previewed.
- Shared free generation restrictions also cover Main Record generateRecord, because the same renderer can reach its separate structured bridge. Record import/local review remains; external AI generation HOLD pending context separation.
- ChatGPT Rust ApiRequest/PlanTransport inspected read-only. No helper modification or execution: protected operation is blocked in ChatGptService before runner entry. Final helper wire attestation NOT RUN/HOLD.
- Real 120-second native expiry exposed a reason-order race: tombstone must be written before AbortSignal dispatch. Corrected; failed run retained.
