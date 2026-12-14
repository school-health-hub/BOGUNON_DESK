# Build Storage Guardian

Apply the task-specific available RAM thresholds and F: storage isolation in [scripts/BUILD-STORAGE.md](scripts/BUILD-STORAGE.md). Hold only workloads that fail their thresholds. Continue source edits, static review and Git work when the system remains responsive.

Guardian V3 applies RAM minimums to new workloads. An already-running app can be used for manual QA, API reads and authorized writes while the system remains responsive. Stop the affected task on sustained RAM below 0.5 GiB, commit exhaustion, sustained disk saturation with poor response, allocation failures or instability.

## Integration and release QA

Follow docs/qa/AUTO-QA-01.md for impact-based automated verification, synthetic data, frozen installer evidence and human release acceptance.
