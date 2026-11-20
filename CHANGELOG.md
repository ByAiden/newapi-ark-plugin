---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.1.0"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.1.0]

### Added

- An Upstream type channel setting: `Volcengine Ark` (default, unchanged) or `OpenAI-compatible relay`. On a relay, text (chat completions, Responses, Claude Messages), embeddings and images go to the relay's OpenAI paths with the model name unchanged, Fetch models returns the relay's list, text and embeddings are billed from the relay's usage and images by the same task facts; Seedance video is refused with an error.

### Changed

- The README price expression for `doubao-seedream-5-0-pro-260628` now shows as a price table on the model marketplace. It charges every reference image, so a request with reference images costs CNY 0.02 more than Ark's list price.
