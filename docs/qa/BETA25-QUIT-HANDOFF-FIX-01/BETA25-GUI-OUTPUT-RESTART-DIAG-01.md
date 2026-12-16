# BETA25-GUI-OUTPUT-RESTART-DIAG-01

제품: `d231581a0072cc047e156544912ccbca40f967e2`. **제품 추가 수정 0건**. 출력 자체의 기존 PASS는 재사용했다.

## 저장·종료·재실행

기존 Source의 격리 저장 파일 재열기→편집기 이탈→도구 인계 해제→native close 요청→Playwright close→exit0→동일 프로필 재열기는 통과했다. 수정 후보의 최신 결과는 TRACK-B-DIAGNOSTICS.json과 원본 gui.json 참조. 원래 export까지 결합된 timeout의 정지 지점은 당시 trace가 없으므로 **UNRESOLVED**다. 현재 제한 재현이 통과해도 P1과 동일 원인, flaky, QA-only, 해결 완료로 단정하지 않는다. timeout을 늘려 통과시키지 않았다. 단계별 UTC marker는 보존했다. pre-close trace 생성은 확인했으나 ZIP 원본은 로그 한도를 초과하여 회수하지 못했다.

## Lifecycle

최신 native 반복 종료 진단: **PASS**. 초기 경고는 closed/will-navigate/render-process-gone/will-quit에 다수 subsystem이 bootstrap에서 등록한 사실과 구분했다. 처음 두 시도는 Page 종료 뒤 다음 modal 발견에서 실패했다. independent read-only 검토는 Page closed, promise decision, native closed의 서로 다른 경계를 지적했다. 최종 진단은 native ID·생성·load·closed·결정 시점과 동일 owner listener 수를 직접 관찰했다. 외부 제품 정책 우회나 listener 제한 상향·경고 숨김은 없다.

## Candidate-byte

실제 Main candidate store 정상 종료 제거: **PASS**. fixture 발견 실패 시 enclosing normal-quit PASS와 무관하게 NOT VERIFIED다. 실제 store의 합성 1byte entry를 사용하며, observer는 원래 dispose.apply(this,args)를 그대로 실행한다. 관찰 대상은 count와 aggregate bytes뿐이고 값·토큰·이미지를 출력하지 않는다. Map reference 제거는 보안 zeroization/GC/RSS 증명이 아니다.

기존 static test는 before-quit callback을 기대하나 제품은 will-quit을 등록한다. 이 기존 identity의 원본 실패는 보존하며 테스트·제품을 바꾸지 않았다. 정상 종료 runtime 결과와 별개로 계약 정렬 검토 대상이다.

상세 진단:

```json
{
  "product": "d231581a0072cc047e156544912ccbca40f967e2",
  "timeout": {
    "classification": "UNRESOLVED",
    "prior": "B25-GUI-OUTPUT-RESTART-002 - 240s test timeout +60s teardown after actual outputs/work JSON",
    "latestOriginal": "run1 original isolated saved-file -> editor leave -> handoff release -> native close -> Playwright close exit0 -> same-profile reopen PASS",
    "latestCandidate": {
      "name": "original-composite-restart-close-boundary",
      "status": "PASS",
      "detail": {
        "settled": true,
        "error": null,
        "exitCode": 0,
        "signal": null,
        "scope": "Bounded diagnostic of the prior harness close API; not a forced product teardown"
      }
    },
    "limit": "The successful export pipeline was not regenerated; its original coupled state is not fully replayed. Do not claim historical timeout fixed, flaky, harness-only or same cause as P1.",
    "markers": "gui.json numbered markers with UTC timestamps, before/after each boundary; pre-close trace generation markers exist, but ZIPs exceeded the 14MB log-export limit and were not recovered; do not claim retained trace bytes"
  },
  "listeners": {
    "status": "PASS",
    "counts": [
      {
        "closed": 33,
        "willNavigate": 23,
        "renderGone": 24,
        "willQuit": 23
      },
      {
        "closed": 33,
        "willNavigate": 23,
        "renderGone": 24,
        "willQuit": 23
      },
      {
        "closed": 33,
        "willNavigate": 23,
        "renderGone": 24,
        "willQuit": 23
      },
      {
        "closed": 33,
        "willNavigate": 23,
        "renderGone": 24,
        "willQuit": 23
      },
      {
        "closed": 33,
        "willNavigate": 23,
        "renderGone": 24,
        "willQuit": 23
      }
    ],
    "nativeEvents": [
      {
        "event": "created",
        "id": 3,
        "time": 1797458942549
      },
      {
        "event": "loaded",
        "id": 3,
        "time": 1797458942632
      },
      {
        "event": "decision",
        "cycle": 0,
        "value": false,
        "time": 1797458942669
      },
      {
        "event": "closed",
        "id": 3,
        "time": 1797458942686
      },
      {
        "event": "created",
        "id": 4,
        "time": 1797458942798
      },
      {
        "event": "loaded",
        "id": 4,
        "time": 1797458942867
      },
      {
        "event": "decision",
        "cycle": 1,
        "value": false,
        "time": 1797458942914
      },
      {
        "event": "closed",
        "id": 4,
        "time": 1797458942929
      },
      {
        "event": "created",
        "id": 5,
        "time": 1797458943042
      },
      {
        "event": "loaded",
        "id": 5,
        "time": 1797458943108
      },
      {
        "event": "decision",
        "cycle": 2,
        "value": false,
        "time": 1797458943160
      },
      {
        "event": "closed",
        "id": 5,
        "time": 1797458943176
      },
      {
        "event": "created",
        "id": 6,
        "time": 1797458943287
      },
      {
        "event": "loaded",
        "id": 6,
        "time": 1797458943356
      },
      {
        "event": "decision",
        "cycle": 3,
        "value": false,
        "time": 1797458943403
      },
      {
        "event": "closed",
        "id": 6,
        "time": 1797458943420
      }
    ],
    "error": null,
    "firstAttempts": [
      "run1 sampled33,33,34; later Page discovery timed out",
      "run2 waited Page close, sampled33,34; Page discovery timed out"
    ],
    "limit": "Default listener warning threshold unchanged. Raw initial main stderr contains warnings before observer installation; counts are compared within instrumented session only. Page close and decision settlement are not promoted to native closed.",
    "productChange": false
  },
  "candidateDisposal": {
    "status": "PASS",
    "fixture": {
      "status": "PASS",
      "actualStore": true,
      "entries": 1,
      "bytes": 1,
      "syntheticOnly": true
    },
    "calls": [
      {
        "before": 1,
        "bytes": 1,
        "after": 0,
        "events": [
          "before-quit"
        ]
      },
      {
        "before": 0,
        "bytes": 0,
        "after": 0,
        "events": [
          "before-quit",
          "will-quit"
        ]
      }
    ],
    "limit": "Only Main-owned store reference removal/count is tested with a QA-injected synthetic byte; no secure zeroization, absence of other references, immediate GC or RSS claim. Inspector retains store object for observation.",
    "staticIdentity": "electron-p0/tests/newsletter-ai-preload.test.ts :: registers every named channel in Main and disposes candidate bytes with the window",
    "staticMismatch": "Test callbacks expects before-quit; actual product hooks closed/will-navigate/render-process-gone/will-quit. Existing common failure is retained; no test/Track B product edit."
  },
  "actualAiCalls": 0,
  "additionalProductChanges": 0
}
```
