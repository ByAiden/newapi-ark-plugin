---
changelogVersion: 1
plugin: "byaiden_ark"
version: "1.1.0"
locale: "zh-CN"
---

# Changelog

## [1.1.0]

### Added

- 新增渠道设置“上游类型”：`火山方舟`（默认，行为不变）或 `OpenAI 兼容中转`。对接中转时，文本（Chat Completions、Responses、Claude Messages）、向量和图片发往中转的 OpenAI 路径，模型名不改写；获取模型列表返回中转的列表；文本和向量按中转返回的 usage 计费，图片沿用同样的任务计费字段；Seedance 视频直接报错。

### Changed

- README 中 `doubao-seedream-5-0-pro-260628` 的价格表达式改为可在模型广场显示为价格表的写法。它对每张参考图计费，带参考图的请求比方舟刊例价多 0.02 元。
