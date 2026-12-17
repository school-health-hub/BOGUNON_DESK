# Microsoft 기술 문의 초안 — 미발송

**Subject** Supported observation of Job commit and rollback with JOB_OBJECT_LIMIT_JOB_MEMORY

In a synthetic Windows Server 2025 x64 probe (build 26100), a Job memory limit of 100,663,296 bytes denied additional commits with Win32 error 1455. Each sampled child PrivateUsage was stable before and after its rejected allocation. The sum of two simultaneously held child PrivateUsage samples was 94,818,304 bytes. Extended limit information reported PeakJobMemoryUsed of 105,607,168 bytes, and job active-process count reached zero at teardown.

Can a rejected commit request update PeakJobMemoryUsed before rollback on this build? Which supported API or ETW provider/event can distinguish successful Job commit charge from a rejected request lifetime and rollback, and can those observations be correlated to a particular Job and allocation operation? Are there documented accounting categories that explain the difference from summed process PrivateUsage?

We can provide a minimal synthetic trace after approval. We will not submit engine binaries, user documents, credentials, or private logs. External contact and paid support require separate authorization.
