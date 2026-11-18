---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.0.0"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.0.0]

### Added

- One Task Plugin channel serves Volcengine Ark text (OpenAI chat completions, OpenAI Responses and Claude Messages, streaming included), OpenAI embeddings on Ark's multimodal embedding model, Seedream images (OpenAI images and Ark's image endpoint) and Seedance video (OpenAI videos and Ark's task endpoints) with an Ark API key.
- A Base URL with a path is used as the API prefix of every text endpoint, without falling back to the default paths; images and video use the default Ark paths at the Base URL host.
- Fetch models lists the text and embedding models Ark returns for the key, plus the plugin's image and video models on the default address.
- Seedream images are billed per delivered image at the 2.61-megapixel tier, input images and layer decomposition; Seedance video by Ark billing tokens per resolution and reference-video input, reserved at submission and settled on Ark's usage. README gives ready-to-paste expressions at Ark list prices.
- Works behind another New API gateway through a type-60 New API channel with this plugin as upstream task plugin.
