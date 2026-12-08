/**
 * 原生微信小游戏入口：不依赖 Cocos Creator，直接运行纯 JS + Canvas 版本。
 * 在微信开发者工具里选择「小游戏」导入本目录即可预览。
 */
const App = require('./js/app');

const canvas = wx.createCanvas();
const app = new App(canvas);

const raf = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (cb) => setTimeout(() => cb(Date.now()), 16);

app.start(raf);

// 方便开发者工具控制台里调试
module.exports = app;
