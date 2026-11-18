---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.0.1"
locale: "zh-CN"
---

# Changelog

## [1.0.1]

### Fixed

- Seedance 请求含输入视频且未指定时长时，改为发送 duration -1（原为 5），方舟把任务识别为视频编辑时不再报参数错误。
