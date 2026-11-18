---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.0.1"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.0.1]

### Fixed

- A Seedance request with an input video and no duration now sends duration -1 instead of 5, so Ark no longer rejects it when it treats the task as a video edit.
