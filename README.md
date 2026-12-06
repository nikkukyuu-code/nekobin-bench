# ねこ瓶ベンチ

3D cat-pouring benchmark (three.js rendering + a fish-swim simulation in a Web Worker; max pour rate about 300 cats/s on PC (one every ~3 ms) and about 75 cats/s on mobile (one every ~13 ms); pour rate adapts to keep 20 FPS. PC and mobile rankings are separate boards. Water column is twice as deep as before (H 10.4). Poured cats stay visible for the whole run (no live-cap recycling)). Cats leave the 猫出し (pourer) above the water, fall through the air, splash in, then keep swimming. Explanation page: https://nikkukyuu-code.github.io/nekobin-bench/ — Play: https://nikkukyuu-code.github.io/nekobin-bench/game/

Ranking registration is accepted only when a PC plays **PC版** or a phone/tablet plays **モバイル版**. You can still play the other combination and keep a local best, but that run is not submitted to the online board. ランキングに登録できるのは、パソコンでPC版・スマホ（またはタブレット）でモバイル版を遊んだときだけです。違う組み合わせでも遊べますが、オンラインランキングには登録されません。


- Quality tiers (低/中/高/最高 = low/medium/high/ultra) are chosen automatically from measured GPU/frame-time headroom (`game/js/quality.js`); `?q=0..3` forces one for testing. Procedural textures only, no external assets.
- `game/` playable build, `server/` ranking Worker + D1 schema/triggers, `version.json` for auto-update.
