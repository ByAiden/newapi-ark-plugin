---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.0.0"
locale: "zh-CN"
---

# Changelog

## [1.0.0]

### Added

- 一个任务插件渠道用方舟 API Key 接入火山方舟文本（OpenAI Chat Completions、OpenAI Responses 与 Claude Messages，支持流式）、基于方舟多模态向量模型的 OpenAI Embeddings、Seedream 图片（OpenAI 图片接口与方舟图片接口）和 Seedance 视频（OpenAI 视频接口与方舟任务接口）。
- 带路径的 Base URL 作为所有文本接口的 API 前缀，不会回落到默认路径；图片和视频使用 Base URL 主机上的方舟默认路径。
- 获取模型列表时列出方舟为该 Key 返回的文本与向量模型，默认地址下再加上本插件的图片和视频模型。
- Seedream 图片按交付图片的 2.61M 像素档位、输入图片与图层拆分计费；Seedance 视频按分辨率与是否含参考视频的方舟计费 token 计费，提交时预扣、按方舟用量结算。README 提供按方舟刊例价可直接粘贴的表达式。
- 可通过类型 60 的 New API 渠道（上游任务插件选择本插件）部署在另一个 New API 网关之后。
