# Christmas Coin

Toss it. **Tree: it snows. Bell: it sings.**

![Christmas Coin](docs/preview.gif)

**[Play in the browser](https://wocaibushidanguozi-blip.github.io/christmas-coin/)**, on a phone or a computer. Or download [`index.html`](index.html) and open it: one file, works offline.

## How to play

- **Tap** the coin to toss it. **Flick up** to set the strength and direction yourself.
- **Tree**: five kinds of snow, a new one each time.
- **Bell**: a spark climbs the light, hangs it with bulbs, and one of five carols plays. One of them is rare.
- Coins pile up. **Start over** sends them back into the light.

On a keyboard: `Space` tosses, `1`–`5` play a carol, `S` starts and stops a sound recording.

## Make your own coin

```bash
cd src
npm install
bash build.sh        # writes ../index.html
```

- **The two faces**: `src/bake.py` draws the relief. Change the words or the picture there and run it (Python with numpy, scipy, opencv, cairocffi, fonttools).
- **What each side does**: `result()` in `src/main.js`.
- **The songs**: `src/songs.js` has the melodies, `src/tracks.js` the arrangements.

Made one? Open an issue and show it.

## Licence

- **Code**: [MIT](LICENSE). Use it for anything, commercial work included.
- **This coin's artwork and signature**: [CC BY-NC 4.0](LICENSE-ART.md). Share it with credit, but don't sell it.

Built with three.js, Rapier and Cinzel: [details](THIRD-PARTY.md). The triangle of light looks to Anthony McCall's *Line Describing a Cone*, and the relief to Augustus Saint-Gaudens' gold coins.

---

## 中文

抛一枚圣诞硬币。**抛到圣诞树，下雪；抛到铃铛，唱歌。**

**[打开就能玩](https://wocaibushidanguozi-blip.github.io/christmas-coin/)**，手机电脑都行。也可以下载 [`index.html`](index.html)，双击打开，断网也能玩。

- **点一下**抛出去，**往上甩**自己控制力度和方向。
- 雪有五种，歌有五首，其中一首是稀有款。
- 硬币会越堆越多，点 **Start over** 全部飞回光里。

**想做自己的硬币**：图案和文字在 `src/bake.py`，歌在 `src/tracks.js`，改完在 `src` 里运行 `bash build.sh`。做好了欢迎开个 issue 给我看。

**许可**：代码是 MIT，随便用，商用也行。这枚硬币的图案和署名是 CC BY-NC 4.0，可以注明作者后分享，但不能拿去卖。

KAKU, hoppy-happy, 2026
