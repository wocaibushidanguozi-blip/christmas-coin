# Christmas Coin 圣诞硬币

[English](README.md) | **中文**

抛一枚硬币。**抛到圣诞树，下雪；抛到铃铛，唱歌。**

![Christmas Coin](docs/preview.gif)

**[打开就能玩](https://wocaibushidanguozi-blip.github.io/christmas-coin/)**，手机电脑都行。也可以下载 [`index.html`](index.html)，在电脑上双击打开。只有这一个文件，断网也能玩。

## 怎么玩

- **点一下**硬币，抛出去。**往上甩**，自己控制力度和方向。
- **圣诞树**：有五种雪，每次换一种。
- **铃铛**：一道火花绕着光往上爬，挂满彩灯，再放一首圣诞歌。一共五首，其中一首是稀有款。
- 硬币会越堆越多，点 **Start over** 全部飞回光里。

用键盘的话：`空格` 抛硬币，`1`–`5` 点歌，`S` 开始和结束录音。

## 做一枚自己的硬币

```bash
cd src
npm install
bash build.sh        # 生成 ../index.html
```

- **硬币的两面**：浮雕由 `src/bake.py` 画出来，在里面改文字和图案，再运行一次（需要 Python，以及 numpy、scipy、opencv、cairocffi、fonttools）。
- **每一面触发什么**：`src/main.js` 里的 `result()`。
- **歌**：旋律在 `src/songs.js`，编曲在 `src/tracks.js`。

做好了欢迎开个 issue 给我看。

## 许可

- **代码**：[MIT](LICENSE)，随便用，商用也可以。
- **这枚硬币的图案和署名**：[CC BY-NC 4.0](LICENSE-ART.md)，注明作者就可以分享，但不能拿去卖。

用 three.js、Rapier 和 Cinzel 字体做成，[详细说明](THIRD-PARTY.md)。三角形的光参考了 Anthony McCall 的《Line Describing a Cone》，浮雕参考了 Augustus Saint-Gaudens 设计的金币。

KAKU, hoppy-happy, 2026
