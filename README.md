# ねこ瓶ベンチ

3D cat-pouring benchmark (three.js rendering + a fish-swim simulation in a Web Worker; pour rate adapts to keep 20 FPS). Cats leave the 猫出し (pourer) above the water, fall through the air, splash in, then keep swimming. Explanation page: https://nikkukyuu-code.github.io/nekobin-bench/ — Play: https://nikkukyuu-code.github.io/nekobin-bench/game/

- Quality tiers (低/中/高/最高 = low/medium/high/ultra) are chosen automatically from measured GPU/frame-time headroom (`game/js/quality.js`); `?q=0..3` forces one for testing. Procedural textures only, no external assets.
- `game/` playable build, `server/` ranking Worker + D1 schema/triggers, `version.json` for auto-update.
