/**
 * Canvas 渲染工具：把设计坐标（中心为原点、y 轴向上、1280x720）映射到屏幕，
 * 自动做等比缩放 + 黑边（相当于 Cocos 的 SHOW_ALL 策略）。
 */
const C = require('./config');

const FONT_FAMILY = '"PingFang SC", "Microsoft YaHei", sans-serif';

function Renderer(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.dpr = 0;
    this.cssW = 0;
    this.cssH = 0;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.bgImage = null;
    this.bgReady = false;
    this.sprites = {};
    this.initDecor();
    this.loadBackground();
    this.loadSprites();
    this.resize();
}

/** 加载森林背景图（加载完成前用纯色兜底） */
Renderer.prototype.loadBackground = function () {
    try {
        if (typeof wx === 'undefined' || !wx.createImage) return;
        const image = wx.createImage();
        image.onload = () => { this.bgReady = true; };
        image.src = 'images/bg-forest.jpeg';
        this.bgImage = image;
    } catch (err) {
        // 图片加载失败时退回纯色背景
    }
};

/** 预生成星空、萤火虫、草丛等装饰（用固定种子，保证每帧位置稳定不闪） */
Renderer.prototype.initDecor = function () {
    let seed = 20261208;
    const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };

    this.stars = [];
    for (let i = 0; i < 46; i += 1) {
        this.stars.push({
            x: -640 + random() * 1280,
            y: -20 + random() * 380,
            r: 0.6 + random() * 1.4,
            phase: random() * Math.PI * 2,
            twinkle: 0.8 + random() * 1.8
        });
    }

    this.fireflies = [];
    for (let i = 0; i < 10; i += 1) {
        this.fireflies.push({
            x: -600 + random() * 1200,
            y: -240 + random() * 520,
            phase: random() * Math.PI * 2,
            speed: 0.4 + random() * 0.7,
            radius: 1.6 + random() * 1.4
        });
    }

    this.clouds = [];
    for (let i = 0; i < 4; i += 1) {
        this.clouds.push({
            x: -700 + random() * 1400,
            y: 130 + random() * 190,
            w: 150 + random() * 220,
            h: 26 + random() * 26,
            speed: 4 + random() * 9,
            alpha: 0.04 + random() * 0.05
        });
    }

    this.grass = [];
    for (let i = 0; i < 34; i += 1) {
        this.grass.push({
            x: -630 + random() * 1260,
            h: 8 + random() * 18,
            lean: -3 + random() * 6
        });
    }

    this.pebbles = [];
    for (let i = 0; i < 16; i += 1) {
        this.pebbles.push({
            x: -630 + random() * 1260,
            y: C.GROUND_Y - 10 - random() * 60,
            r: 2 + random() * 4
        });
    }
};

/** 加载鸟 / 猪的透明贴图 */
Renderer.prototype.loadSprites = function () {
    if (typeof wx === 'undefined' || !wx.createImage) return;
    const files = {
        'bird-normal': 'images/bird-normal.png',
        'bird-split': 'images/bird-split.png',
        'bird-bomb': 'images/bird-bomb.png',
        'pig-normal': 'images/pig-normal.png',
        'pig-helmet': 'images/pig-helmet.png',
        'pig-helmet-broken': 'images/pig-helmet-broken.png',
        'pig-king': 'images/pig-king.png',
        'pig-king-hurt': 'images/pig-king-hurt.png',
        'pig-king-last': 'images/pig-king-last.png'
    };
    Object.keys(files).forEach((key) => {
        try {
            const image = wx.createImage();
            const sprite = { image, ready: false };
            image.onload = () => { sprite.ready = true; };
            image.src = files[key];
            this.sprites[key] = sprite;
        } catch (err) {
            // 单张贴图失败不影响游戏
        }
    });
};

/** 画一张居中的精灵图（返回 false 表示图还没加载好） */
Renderer.prototype.sprite = function (key, x, y, size, angle) {
    const sprite = this.sprites ? this.sprites[key] : null;
    if (!sprite || !sprite.ready) return false;
    const ctx = this.ctx;
    const side = size * this.scale;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(y));
    if (angle) ctx.rotate(angle);
    ctx.drawImage(sprite.image, -side / 2, -side / 2, side, side);
    ctx.restore();
    return true;
};

/** 测量文字宽度（用于对话气泡自适应） */
Renderer.prototype.measureText = function (text, size, bold) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    const width = ctx.measureText(text).width;
    ctx.restore();
    return width;
};

Renderer.prototype.resize = function () {
    let info = null;
    try {
        info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    } catch (err) {
        info = null;
    }
    const cssW = (info && info.windowWidth) || this.canvas.width || C.DESIGN_WIDTH;
    const cssH = (info && info.windowHeight) || this.canvas.height || C.DESIGN_HEIGHT;
    const dpr = (info && info.pixelRatio) || 1;

    if (cssW !== this.cssW || cssH !== this.cssH || dpr !== this.dpr) {
        this.cssW = cssW;
        this.cssH = cssH;
        this.dpr = dpr;
        this.canvas.width = Math.round(cssW * dpr);
        this.canvas.height = Math.round(cssH * dpr);
        this.scale = Math.min(cssW / C.DESIGN_WIDTH, cssH / C.DESIGN_HEIGHT);
        this.offsetX = (cssW - C.DESIGN_WIDTH * this.scale) / 2;
        this.offsetY = (cssH - C.DESIGN_HEIGHT * this.scale) / 2;
    }
};

/** 屏幕坐标 -> 设计坐标 */
Renderer.prototype.toDesign = function (clientX, clientY) {
    return {
        x: (clientX - this.offsetX) / this.scale - C.DESIGN_WIDTH / 2,
        y: C.DESIGN_HEIGHT / 2 - (clientY - this.offsetY) / this.scale
    };
};

Renderer.prototype.sx = function (x) {
    return this.offsetX + (x + C.DESIGN_WIDTH / 2) * this.scale + this.shakeX;
};

Renderer.prototype.sy = function (y) {
    return this.offsetY + (C.DESIGN_HEIGHT / 2 - y) * this.scale + this.shakeY;
};

Renderer.prototype.begin = function () {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#0a1018';
    ctx.fillRect(0, 0, this.cssW, this.cssH);
};

/** 以左下角为基准填充矩形（设计坐标） */
Renderer.prototype.rect = function (x, y, w, h, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.fillRect(this.sx(x), this.sy(y + h), w * this.scale, h * this.scale);
};

Renderer.prototype.roundRect = function (x, y, w, h, radius, fill, stroke, lineWidth) {
    const ctx = this.ctx;
    const left = this.sx(x - w / 2);
    const top = this.sy(y + h / 2);
    const width = w * this.scale;
    const height = h * this.scale;
    const r = Math.max(0, Math.min(radius * this.scale, width / 2, height / 2));

    ctx.beginPath();
    if (r <= 0.5) {
        ctx.rect(left, top, width, height);
    } else {
        ctx.moveTo(left + r, top);
        ctx.lineTo(left + width - r, top);
        ctx.arcTo(left + width, top, left + width, top + r, r);
        ctx.lineTo(left + width, top + height - r);
        ctx.arcTo(left + width, top + height, left + width - r, top + height, r);
        ctx.lineTo(left + r, top + height);
        ctx.arcTo(left, top + height, left, top + height - r, r);
        ctx.lineTo(left, top + r);
        ctx.arcTo(left, top, left + r, top, r);
        ctx.closePath();
    }

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = (lineWidth || 2) * this.scale;
        ctx.stroke();
    }
};

Renderer.prototype.circle = function (x, y, radius, fill) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(this.sx(x), this.sy(y), radius * this.scale, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
};

Renderer.prototype.circleAlpha = function (x, y, radius, color, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.beginPath();
    ctx.arc(this.sx(x), this.sy(y), Math.max(0.5, radius * this.scale), 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
};

Renderer.prototype.ring = function (x, y, radius, color, lineWidth, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : Math.max(0, Math.min(1, alpha));
    ctx.beginPath();
    ctx.arc(this.sx(x), this.sy(y), Math.max(1, radius * this.scale), 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = (lineWidth || 2) * this.scale;
    ctx.stroke();
    ctx.restore();
};

Renderer.prototype.ellipse = function (x, y, rx, ry, fill) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(this.sx(x), this.sy(y), rx * this.scale, ry * this.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
};

Renderer.prototype.line = function (x1, y1, x2, y2, color, lineWidth) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(this.sx(x1), this.sy(y1));
    ctx.lineTo(this.sx(x2), this.sy(y2));
    ctx.strokeStyle = color;
    ctx.lineWidth = (lineWidth || 2) * this.scale;
    ctx.lineCap = 'round';
    ctx.stroke();
};

Renderer.prototype.text = function (str, x, y, size, color, align, weight) {
    const ctx = this.ctx;
    ctx.font = (weight ? weight + ' ' : '') + Math.round(size * this.scale) + 'px ' + FONT_FAMILY;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, this.sx(x), this.sy(y));
};

/** 背景：森林画卷 + 缓慢平移 + 飘云 + 飞鸟 + 花粉光点 */
Renderer.prototype.background = function (time, themeName) {
    const ctx = this.ctx;
    const theme = C.THEMES[themeName] || C.THEMES.night;
    const t = time || 0;

    if (this.bgReady && this.bgImage) {
        const image = this.bgImage;
        const ratio = image.width / image.height || 1.667;
        const groundRatio = 0.78; // 图中草地与泥土的分界线
        let drawH = 840;
        if (drawH * ratio < C.DESIGN_WIDTH) drawH = C.DESIGN_WIDTH / ratio;
        const drawW = drawH * ratio;
        // 设计坐标以屏幕中心为原点，图片水平居中
        const x = -drawW / 2 + Math.sin(t * 0.1) * 8;
        const y = C.GROUND_Y - (1 - groundRatio) * drawH + Math.sin(t * 0.13) * 4;
        ctx.drawImage(image, this.sx(x), this.sy(y + drawH),
            drawW * this.scale, drawH * this.scale);
    } else {
        // 图片未就绪时的兜底天空
        const top = this.sy(C.DESIGN_HEIGHT / 2);
        const gradient = ctx.createLinearGradient(0, top, 0, this.sy(-C.DESIGN_HEIGHT / 2));
        gradient.addColorStop(0, theme.top);
        gradient.addColorStop(1, theme.bottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(this.sx(-C.DESIGN_WIDTH / 2), top,
            C.DESIGN_WIDTH * this.scale, C.DESIGN_HEIGHT * this.scale);
    }

    // 飘动的白云
    for (let i = 0; i < this.clouds.length; i += 1) {
        const cloud = this.clouds[i];
        const span = 1800;
        const x = ((cloud.x + t * cloud.speed + 900) % span + span) % span - 900;
        this.ellipse(x, cloud.y, cloud.w / 2, cloud.h / 2,
            'rgba(255,255,255,' + cloud.alpha * 2 + ')');
        this.ellipse(x - cloud.w * 0.22, cloud.y + cloud.h * 0.28,
            cloud.w * 0.3, cloud.h * 0.42, 'rgba(255,255,255,' + cloud.alpha * 1.6 + ')');
    }

    // 远处飞鸟
    for (let i = 0; i < 3; i += 1) {
        const bx = ((t * 22 + i * 520 + 260) % 1700) - 850;
        const by = 250 - i * 30 + Math.sin(t * 1.5 + i) * 6;
        const flap = Math.sin(t * 8 + i * 2) * 4;
        const birdColor = 'rgba(40,60,70,0.55)';
        this.line(bx - 10, by + flap, bx, by + 4, birdColor, 2);
        this.line(bx, by + 4, bx + 10, by + flap, birdColor, 2);
    }

    // 空气中漂浮的花粉光点
    for (let i = 0; i < this.fireflies.length; i += 1) {
        const fly = this.fireflies[i];
        const x = fly.x + Math.sin(t * fly.speed + fly.phase) * 34;
        const y = fly.y + Math.cos(t * fly.speed * 0.8 + fly.phase) * 20;
        const glow = 0.22 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2 + fly.phase));
        this.circleAlpha(x, y, 6, 'rgba(255,248,200,0.4)', glow);
        this.circleAlpha(x, y, fly.radius, '#fffbe0', glow + 0.2);
    }
};

module.exports = Renderer;
