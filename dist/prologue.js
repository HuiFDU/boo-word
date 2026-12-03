// 开头动画：像素风格，全部用代码在 256×144 的小画布上画，再放大显示。
// 不用视频、不用外部图片。故事和游戏里的地图文字一致：
// 平安夜三盏灯 -> 寒风吹灭 -> 公主被困星塔 -> 圣诞老人接小王子 -> 一起出发
(() => {
  "use strict";
  const W = 256, H = 144;

  // 调色板：每个字母对应一种颜色，"." 表示透明
  const PAL = {
    k: "#1a1426", w: "#f4f1ff", g: "#fff1c8", y: "#ffd45a", o: "#ff9b3d", d: "#c4621f",
    r: "#d8384a", R: "#ff4b4b", b: "#3a5bd0", B: "#23306e", s: "#ffd2b0", h: "#6b3b22",
    H: "#ffe08a", p: "#ff9fc0", c: "#ff8fa0", n: "#9a5a32", N: "#5c3420", G: "#3f8a4a",
    f: "#fff3a0", x: "#2a2238"
  };

  // ---- 像素小人 ----
  const PRINCE = [
    "...y.y.y..",
    "...yyyyy..",
    "..hhhhhhh.",
    "..hsssssh.",
    "..skssksh.",
    "..ssccss..",
    "...ssss...",
    "..rrrrrr..",
    ".bbbrrbbb.",
    "sbbbybbbbs",
    ".bbbybbbb.",
    ".bbbybbbb.",
    ".bbbbbbbb.",
    "..bb..bb..",
    "..BB..BB..",
    "..kk..kk.."
  ];
  const PRINCESS = [
    "...y.y.y..",
    "...yyyyy..",
    "..HHHHHHH.",
    ".HHsssssHH",
    ".HHkssksHH",
    ".HHscsscHH",
    ".HHHssssHH",
    "..ppwwpp..",
    ".pppppppp.",
    "spppppppp.",
    "pppppppppp",
    "pppppppppp"
  ];
  const BOO = [
    "...kkkkkk...",
    "..kwwwwwwk..",
    ".kwwwwwwwwk.",
    ".kwkkwwkkwk.",
    ".kwkkwwkkwk.",
    "kwwwwwwwwwwk",
    "kwcwwkkwwcwk",
    "kwwwwwwwwwwk",
    "kwwwwwwwwwwk",
    "kwwwwwwwwwwk",
    "kwwkwwwkwwwk",
    ".kk.kkk.kkk."
  ];
  const LUMI = [
    "gg.HHH.gg",
    "gggHHHggg",
    ".gHsssH..",
    "..skssk..",
    "..scssc..",
    "...ooo..k",
    "..ooooo.y",
    "..ooooo.f",
    "...s.s..."
  ];
  const SANTA = [
    "....ww....",
    "...rrrw...",
    "..rrrrrr..",
    "..wwwwww..",
    "..skssks..",
    "..wwsswwss",
    ".wwwwwwww.",
    "rrwwwwwwrr",
    "rrrrkyrrrr"
  ];
  const SLEIGH = [
    "rr................",
    "rrr...............",
    "rrrrrrrrrrrrrrrr..",
    "ryyyyyyyyyyyyyyr..",
    "rrrrrrrrrrrrrrrr..",
    ".rrrrrrrrrrrrrr...",
    "..y....y....y.....",
    "yyyyyyyyyyyyyyyyyy"
  ];
  const DEER_A = [
    "..N.N........",
    "...NN........",
    "..nnn........",
    ".knnn........",
    "Rnnnnnnnnnnn.",
    "...nnnnnnnnnn",
    "...nnnnnnnnn.",
    "...n.n...n.n.",
    "...N.N...N.N."
  ];
  const DEER_B = [
    "..N.N........",
    "...NN........",
    "..nnn........",
    ".knnn........",
    "Rnnnnnnnnnnn.",
    "...nnnnnnnnnn",
    "...nnnnnnnnn.",
    "..n...n.n...n",
    "..N...N.N...N"
  ];
  const PUMPKIN = [
    "...G...",
    ".ooooo.",
    "oyoooyo",
    "ooooooo",
    "ooyyyoo",
    ".ddddd."
  ];
  const BAT_A = ["k.....k", "kk.k.kk", ".kkkkk.", "..k.k.."];
  const BAT_B = ["...k...", ".kkkkk.", "kk.k.kk", "k.....k"];
  const lantern = lit => [".kkk.", "kyyyk", "y." + (lit ? "f" : "x") + ".y", "y." + (lit ? "o" : "x") + ".y", "kyyyk", ".kkk."];

  // ---- 画图小工具（坐标一律取整，保持像素感） ----
  function sprite(ctx, rows, x, y, scale = 1, flip = false) {
    x = Math.round(x); y = Math.round(y);
    const w = Math.max(...rows.map(r => r.length));
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const ch = rows[r][c];
        if (ch === "." || !PAL[ch]) continue;
        ctx.fillStyle = PAL[ch];
        ctx.fillRect(x + (flip ? w - 1 - c : c) * scale, y + r * scale, scale, scale);
      }
    }
  }
  function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function disc(ctx, color, cx, cy, r) {
    ctx.fillStyle = color;
    r = Math.max(1, Math.round(r));
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  }
  function glow(ctx, cx, cy, r, color, a) {
    if (a <= 0.01) return;
    ctx.save();
    for (const [k, m] of [[1, .22], [.66, .4], [.36, .7]]) {
      ctx.globalAlpha = a * m;
      disc(ctx, color, cx, cy, r * k);
    }
    ctx.restore();
  }
  function roof(ctx, color, cx, baseY, w, h) {
    ctx.fillStyle = color;
    for (let i = 0; i < h; i++) {
      const ww = Math.max(1, Math.round(w * (i + 1) / h));
      ctx.fillRect(Math.round(cx - ww / 2), Math.round(baseY - h + i), ww, 1);
    }
  }
  function starShape(ctx, x, y, color, big) {
    x = Math.round(x); y = Math.round(y);
    rect(ctx, color, x, y, 1, 1);
    if (!big) return;
    rect(ctx, color, x - 1, y, 3, 1);
    rect(ctx, color, x, y - 1, 1, 3);
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- 固定的星星和雪花 ----
  const rand = rng(20261031);
  const stars = Array.from({ length: 70 }, () => ({
    x: rand() * W, y: rand() * 84, ph: rand() * 6.3, sp: 1 + rand() * 2.5, big: rand() > .88
  }));
  const flakes = Array.from({ length: 110 }, () => ({
    x: rand() * W, y: rand() * H, v: .6 + rand() * 1.2, ph: rand() * 6.3, near: rand() > .8
  }));
  const bats = [{ x: 30, y: 26, sp: 22, ph: 0 }, { x: 80, y: 18, sp: 17, ph: 1.7 }];

  function sky(ctx, t, dark = 0, moon = true) {
    const bands = ["#0a0924", "#100e30", "#17143d", "#1f1a4a", "#2a2157", "#352862"];
    const bh = Math.ceil(H / bands.length);
    bands.forEach((c, i) => rect(ctx, c, 0, i * bh, W, bh));
    for (const s of stars) {
      const tw = Math.sin(t * s.sp + s.ph);
      if (tw > -.3) starShape(ctx, s.x, s.y, tw > .7 ? "#fff6d0" : "#9c97d6", s.big && tw > .5);
    }
    if (!moon) return;
    disc(ctx, "#fff3c4", 214, 24, 11);
    rect(ctx, "#eedc9c", 209, 20, 3, 2);
    rect(ctx, "#eedc9c", 217, 27, 2, 2);
    rect(ctx, "#eedc9c", 214, 31, 2, 1);
    glow(ctx, 214, 24, 22, "#fff3c4", .12 * (1 - dark));
  }
  function hills(ctx, gy, top, body, amp, freq, phase) {
    for (let x = 0; x < W; x++) {
      const y = Math.round(gy + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase) * amp * .4);
      rect(ctx, top, x, y, 1, 2);
      rect(ctx, body, x, y + 2, 1, H - y);
    }
  }
  function pine(ctx, x, gy, h) {
    rect(ctx, "#3b2a24", x - 1, gy - 3, 2, 3);
    for (let i = 0; i < h; i++) {
      const w = Math.round(1 + i * .7);
      rect(ctx, "#1f4a3a", x - w, gy - 3 - h + i, w * 2, 1);
      if (i % 4 === 0) rect(ctx, "#dfe6ff", x - w, gy - 3 - h + i, w, 1);
    }
  }
  function snow(ctx, dt, t, wind, bigNear) {
    for (const f of flakes) {
      f.y += f.v * dt * (f.near ? 26 : 16);
      f.x += (wind * (f.near ? 70 : 45) + Math.sin(t * 1.3 + f.ph) * 6) * dt;
      if (f.y > H + 2) { f.y = -2; f.x = Math.random() * W; }
      if (f.x > W + 2) f.x -= W + 4;
      if (f.x < -2) f.x += W + 4;
      const size = f.near && bigNear ? 2 : 1;
      rect(ctx, f.near ? "#ffffff" : "#c8cdf0", f.x, f.y, size, size);
    }
  }

  // 城堡：返回三盏灯的位置（左塔、右塔、中间星塔）
  function castle(ctx, cx, gy, u, lit, t) {
    // 缩放后取整，保留正负号（左边的塔是负数偏移），大小至少 1 像素
    const K = v => (v < 0 ? -1 : 1) * Math.max(1, Math.round(Math.abs(v) * u));
    const dim = 1 - (lit[0] + lit[1] + lit[2]) / 3;
    const stone = dim > .6 ? "#41446f" : "#575b92";
    const shade = dim > .6 ? "#30325a" : "#43477a";
    const roofC = "#4a2f7a";
    rect(ctx, stone, cx - K(46), gy - K(26), K(92), K(26));
    for (let x = cx - K(46); x < cx + K(46); x += K(6)) rect(ctx, stone, x, gy - K(29), K(3), K(3));
    disc(ctx, "#1d1733", cx, gy - K(14), K(6));
    rect(ctx, "#1d1733", cx - K(6), gy - K(14), K(12), K(14));
    const towers = [[-46, 14, 48, 16], [46, 14, 48, 16], [-24, 11, 38, 12], [24, 11, 38, 12], [0, 18, 80, 24]];
    for (const [dx, w, h, rh] of towers) {
      const x = cx + K(dx) - K(w) / 2;
      rect(ctx, stone, x, gy - K(h), K(w), K(h));
      rect(ctx, shade, x + K(w) - K(3), gy - K(h), K(3), K(h));
      roof(ctx, roofC, cx + K(dx), gy - K(h), K(w + 4), K(rh));
      rect(ctx, "#ff6f7f", cx + K(dx), gy - K(h) - K(rh) - K(4), 1, K(4));
    }
    // 星塔顶上的星星：灯灭后只剩微光
    const topY = gy - K(80) - K(24) - K(6);
    starShape(ctx, cx, topY, lit[2] > .5 ? "#ffd45a" : "#8a7fb8", true);
    // 小窗户
    const small = dim > .6 ? "#241d3c" : "#ffcf6a";
    for (const dx of [-24, 24]) rect(ctx, small, cx + K(dx) - K(1), gy - K(30), K(3), K(4));
    for (const dx of [-36, -14, 14, 36]) rect(ctx, small, cx + K(dx) - K(1), gy - K(18), K(2), K(4));
    // 三盏灯
    const spots = [[cx - K(46), gy - K(38)], [cx + K(46), gy - K(38)], [cx, gy - K(66)]];
    spots.forEach(([x, y], i) => {
      rect(ctx, lit[i] > .5 ? "#ffe9a0" : "#1b1530", x - K(3), y - K(3), K(6), K(7));
      glow(ctx, x, y, K(18), "#ffcf6a", .55 * lit[i]);
    });
    return spots;
  }

  // ---- 时间线（秒） ----
  const OUT = [5.6, 6.6, 7.6];
  function lanternLit(i, t) {
    const o = OUT[i];
    if (t < o - .8) return 1;
    if (t >= o) return 0;
    return (Math.floor(t * 15 + i * 5) % 3 === 0) ? .25 : 1;
  }
  const SCENES = [
    { end: 4.6, text: "On Christmas Eve, three lanterns glow over Star Tower Castle." },
    { end: 9.2, text: "Whoosh! The winter wind blows all three lanterns out." },
    { end: 13.6, text: "In the dark, the little princess is trapped in the Star Tower." },
    { end: 18.8, text: "You are the little prince. Santa’s sleigh lands just for you!" },
    { end: 23.4, text: "Boo and Lumi come too. Let’s bring back the three lost lights!" }
  ];
  const TOTAL = SCENES[SCENES.length - 1].end;

  function sceneAt(t) {
    let start = 0;
    for (let i = 0; i < SCENES.length; i++) {
      if (t < SCENES[i].end) return { i, start, local: t - start, dur: SCENES[i].end - start };
      start = SCENES[i].end;
    }
    return { i: SCENES.length - 1, start, local: t - start, dur: 0 };
  }

  // ---- 像素溶解过渡（4×4 抖动） ----
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const patterns = [];
  function dither(ctx, amount) {
    const level = Math.round(clamp01(amount) * 16);
    if (level <= 0) return;
    if (level >= 16) { rect(ctx, "#08070e", 0, 0, W, H); return; }
    if (!patterns[level]) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 4;
      const tc = tile.getContext("2d");
      tc.fillStyle = "#08070e";
      BAYER.forEach((v, n) => { if (v < level) tc.fillRect(n % 4, Math.floor(n / 4), 1, 1); });
      patterns[level] = ctx.createPattern(tile, "repeat");
    }
    ctx.fillStyle = patterns[level];
    ctx.fillRect(0, 0, W, H);
  }

  // ---- 各个镜头 ----
  function wideCastle(ctx, t, dt, local, windy) {
    const lit = [0, 1, 2].map(i => lanternLit(i, t));
    const dark = 1 - (lit[0] + lit[1] + lit[2]) / 3;
    ctx.save();
    const jolt = OUT.some(o => t >= o && t < o + .18);
    if (jolt && !reduced()) ctx.translate(Math.sin(t * 90) > 0 ? 1 : -1, 0);
    sky(ctx, t, dark);
    for (const b of bats) {
      const bx = (b.x + t * b.sp) % (W + 20) - 10;
      sprite(ctx, Math.floor(t * 6 + b.ph) % 2 ? BAT_A : BAT_B, bx, b.y + Math.sin(t * 2 + b.ph) * 3);
    }
    hills(ctx, 100, "#3a4a86", "#2a356a", 4, .035, 1);
    const spots = castle(ctx, 128, 108, .86, lit, t);
    hills(ctx, 112, "#ffffff", "#c9d2f5", 2, .05, 0);
    [14, 30, 226, 244].forEach((x, n) => pine(ctx, x, 116 + (n % 2) * 3, 16 + (n % 2) * 6));
    sprite(ctx, PUMPKIN, 62, 112);
    sprite(ctx, PUMPKIN, 186, 113);
    glow(ctx, 65, 115, 6, "#ff9b3d", .35);
    glow(ctx, 189, 116, 6, "#ff9b3d", .35);
    // 灯灭后冒一缕烟
    OUT.forEach((o, i) => {
      const k = t - o;
      if (k < 0 || k > 1.5) return;
      ctx.save();
      ctx.globalAlpha = 1 - k / 1.5;
      for (let j = 0; j < 3; j++) {
        rect(ctx, "#a7a3c4", spots[i][0] + Math.sin(k * 6 + j) * 2, spots[i][1] - 6 - k * 14 - j * 3, 1, 1);
      }
      ctx.restore();
    });
    // 风
    if (windy) {
      const strength = ease(local / .8);
      ctx.save();
      ctx.globalAlpha = .55 * strength;
      for (let n = 0; n < 16; n++) {
        const len = 10 + (n * 7) % 18;
        const x = ((n * 53 + t * 190) % (W + 60)) - 30;
        const y = 12 + (n * 37) % 100 + Math.sin(t * 3 + n) * 2;
        rect(ctx, "#d7defc", x, y, len, 1);
        rect(ctx, "#d7defc", x + len, y - 1, 3, 1);
      }
      ctx.restore();
    }
    snow(ctx, dt, t, windy ? 1.6 : .15, false);
    ctx.save();
    ctx.globalAlpha = .35 * dark;
    rect(ctx, "#05040d", 0, 0, W, H);
    ctx.restore();
    ctx.restore();
  }

  function towerWindow(ctx, t, dt, local) {
    rect(ctx, "#45477a", 0, 0, W, H);
    for (let row = 0, y = 0; y < H; row++, y += 6) {
      rect(ctx, "#35375f", 0, y, W, 1);
      for (let x = -(row % 2) * 7; x < W; x += 14) {
        rect(ctx, "#35375f", x, y, 1, 6);
        if ((row * 3 + x) % 5 === 0) rect(ctx, "#52558a", x + 2, y + 2, 4, 1);
      }
    }
    const cx = 128;
    disc(ctx, "#8f92c8", cx, 58, 36);
    rect(ctx, "#8f92c8", cx - 36, 58, 72, 56);
    disc(ctx, "#140f2a", cx, 58, 31);
    rect(ctx, "#140f2a", cx - 31, 58, 62, 52);
    // 窗里的月光
    ctx.save();
    ctx.globalAlpha = .18;
    for (let i = 0; i < 20; i++) rect(ctx, "#bfc6ff", cx + 6 + i, 40 + i * 3, 10, 3);
    ctx.restore();
    // 公主：轻轻挥手
    const bob = Math.round(Math.sin(local * 2.2));
    sprite(ctx, PRINCESS, cx - 15, 74 + bob, 3);
    const wave = Math.floor(local * 3) % 2;
    rect(ctx, PAL.s, cx + 15, 74 + 24 + bob - wave * 6, 3, 3);
    rect(ctx, PAL.p, cx + 12, 74 + 27 + bob - wave * 3, 3, 3);
    rect(ctx, "#b1b4e6", cx - 42, 110, 84, 5);
    rect(ctx, "#6f72a6", cx - 42, 115, 84, 2);
    // 窗边灭掉的灯，还在冒烟
    rect(ctx, "#2b2340", cx + 49, 30, 1, 10);
    sprite(ctx, lantern(false), cx + 45, 40, 2);
    ctx.save();
    for (let j = 0; j < 4; j++) {
      const k = (local * .7 + j * .25) % 1;
      ctx.globalAlpha = .7 * (1 - k);
      rect(ctx, "#a7a3c4", cx + 50 + Math.sin(k * 7 + j) * 2, 38 - k * 20, 1, 1);
    }
    ctx.restore();
    snow(ctx, dt, t, .3, true);
  }

  function meetSanta(ctx, t, dt, local) {
    sky(ctx, t, .8);
    hills(ctx, 96, "#334178", "#26305f", 3, .04, 2);
    castle(ctx, 212, 98, .32, [0, 0, 0], t);
    hills(ctx, 108, "#ffffff", "#c9d2f5", 2, .045, 3);
    [8, 240].forEach(x => pine(ctx, x, 120, 20));
    sprite(ctx, PUMPKIN, 120, 110, 2);
    glow(ctx, 127, 116, 10, "#ff9b3d", .35);
    // 小王子
    sprite(ctx, PRINCE, 42, 108 - 32 + Math.round(Math.sin(local * 4) * .6), 2);
    // Boo 在身边飘
    sprite(ctx, BOO, 14, 66 + Math.round(Math.sin(local * 2.4) * 3), 2);
    // Lumi 提灯绕着飞，是画面里唯一亮着的灯
    const lx = 74 + Math.cos(local * 1.8) * 12;
    const ly = 56 + Math.sin(local * 3.1) * 5;
    glow(ctx, lx + 16, ly + 14, 20, "#ffcf6a", .5);
    sprite(ctx, LUMI, lx, ly, 2);
    // 雪橇从右上方飞来降落
    const p = ease((local - .3) / 2.6);
    const sx = 270 - (270 - 168) * p;
    const lift = (1 - p) * 64 + Math.sin(local * 6) * (1 - p) * 2;
    const leg = Math.floor(local * 8) % 2 ? DEER_A : DEER_B;
    const deerY = 108 - 18 - lift;
    sprite(ctx, p < 1 ? leg : DEER_A, sx - 64, deerY, 2);
    sprite(ctx, p < 1 ? (leg === DEER_A ? DEER_B : DEER_A) : DEER_A, sx - 34, deerY, 2);
    rect(ctx, PAL.y, sx - 40, deerY + 10, 6, 1);
    rect(ctx, PAL.y, sx - 10, deerY + 10, 12, 1);
    sprite(ctx, SANTA, sx + 8, 108 - 16 - 14 - lift, 2);
    sprite(ctx, SLEIGH, sx, 108 - 16 - lift, 2);
    if (p < 1) {
      for (let j = 0; j < 8; j++) {
        const k = (local * 2 + j / 8) % 1;
        const tw = (j + Math.floor(local * 10)) % 2 ? "#fff6d0" : "#ffd45a";
        starShape(ctx, sx + 36 + k * 40, 108 - lift - 4 + Math.sin(j) * 4 - k * 6, tw, j % 3 === 0);
      }
    }
    // 落地时扬起一点雪
    if (p > .95 && local < 4) {
      const k = clamp01((local - 2.6) / 1);
      ctx.save();
      ctx.globalAlpha = 1 - k;
      for (let j = 0; j < 8; j++) rect(ctx, "#ffffff", sx + j * 5 - 4, 106 - k * (4 + j % 3 * 3), 2, 1);
      ctx.restore();
    }
    snow(ctx, dt, t, .2, false);
  }

  function flyAway(ctx, t, dt, local, dur) {
    // 最后一幕不画月亮，给标题留出天空
    sky(ctx, t, .8, false);
    hills(ctx, 98, "#334178", "#26305f", 4, .03, 4);
    const lit = [0, 0, 0];
    castle(ctx, 196, 106, .6, lit, t);
    hills(ctx, 114, "#ffffff", "#c9d2f5", 2, .05, 5);
    [20, 40, 70].forEach((x, n) => pine(ctx, x, 120, 14 + n * 4));
    // 雪橇向右朝城堡飞去
    const p = ease(local / (dur - .6));
    const sx = -50 + p * 190;
    const sy = 100 - Math.sin(p * Math.PI * .85) * 52 - p * 8;
    for (let j = 0; j < 14; j++) {
      const k = j / 14;
      const tx = sx - k * 46;
      const ty = sy + 6 + k * 18 * (1 - p * .4) + Math.sin(local * 8 + j) * 1.5;
      if (tx > -2) starShape(ctx, tx, ty, j % 2 ? "#ffd45a" : "#fff6d0", j % 4 === 0);
    }
    const leg = Math.floor(local * 8) % 2 ? DEER_A : DEER_B;
    sprite(ctx, SLEIGH, sx, sy, 1, true);
    sprite(ctx, SANTA, sx + 4, sy - 7, 1, true);
    rect(ctx, PAL.y, sx + 18, sy + 4, 4, 1);
    sprite(ctx, leg, sx + 21, sy - 1, 1, true);
    sprite(ctx, leg === DEER_A ? DEER_B : DEER_A, sx + 35, sy - 1, 1, true);
    glow(ctx, sx + 2, sy - 4, 9, "#ffcf6a", .5);
    rect(ctx, PAL.y, sx + 1, sy - 4, 2, 2);
    // 星塔顶上的星星越来越亮：有希望了
    const hope = ease((local - 2) / 2);
    const tip = 106 - Math.round(80 * .6) - Math.round(24 * .6) - Math.round(6 * .6);
    glow(ctx, 196, tip, 10, "#ffd45a", .55 * hope);
    if (hope > .5) starShape(ctx, 196, tip, "#ffd45a", true);
    snow(ctx, dt, t, .4, false);
  }

  let reducedQuery = null;
  function reduced() {
    reducedQuery = reducedQuery || window.matchMedia?.("(prefers-reduced-motion: reduce)");
    return Boolean(reducedQuery?.matches);
  }

  // ---- 对外接口 ----
  function play({ canvas, caption, title, onDone }) {
    const ctx = canvas.getContext("2d");
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    let t = 0;
    let last = null;
    let frame = 0;
    let stopped = false;
    let shownScene = -1;
    if (title) title.hidden = true;

    function draw(now) {
      if (stopped) return;
      const dt = last === null ? 0 : Math.min(.1, (now - last) / 1000);
      last = now;
      t += dt;
      if (t >= TOTAL) {
        dither(ctx, 1);
        stopped = true;
        onDone?.();
        return;
      }
      const s = sceneAt(t);
      if (s.i === 0 || s.i === 1) wideCastle(ctx, t, dt, s.local, s.i === 1);
      else if (s.i === 2) towerWindow(ctx, t, dt, s.local);
      else if (s.i === 3) meetSanta(ctx, t, dt, s.local);
      else flyAway(ctx, t, dt, s.local, s.dur);

      // 第一和第二镜头是连着的，中间不做溶解
      const fadeIn = s.i === 1 ? 1 : clamp01(s.local / .4);
      const fadeOut = s.i === 0 ? 1 : clamp01((s.dur - s.local) / .4);
      dither(ctx, 1 - Math.min(fadeIn, fadeOut));

      if (caption) {
        if (s.i !== shownScene) {
          shownScene = s.i;
          caption.setAttribute("aria-label", SCENES[s.i].text);
        }
        const text = SCENES[s.i].text;
        const n = reduced() ? text.length : Math.min(text.length, Math.floor(s.local * 42));
        if (caption.textContent !== text.slice(0, n)) caption.textContent = text.slice(0, n);
      }
      if (title) title.hidden = !(s.i === 4 && s.local > 1.2);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return function stop() {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }

  window.BOO_PROLOGUE = { play, duration: TOTAL };
})();
