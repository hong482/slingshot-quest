/**
 * 游戏主体：场景切换（关卡选择 / 游戏 / 结算）、输入处理、渲染与存档。
 */
const C = require('./config');
const Rules = require('./rules');
const Physics = require('./physics');
const Renderer = require('./render');
const Levels = require('./levels');
const Storage = require('./storage');
const Sound = require('./audio');
const Taunts = require('./taunts');

const COLORS = C.COLORS;
const ANCHOR = C.SLING_ANCHOR;

function App(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(canvas, this.ctx);

    this.progress = Storage.load();
    this.sound = new Sound(this.progress.soundOn, this.progress.musicOn);
    this.sound.playBgm();
    this.levels = Levels;

    this.state = 'levels';
    this.world = null;
    this.result = null;
    this.resultMeta = null;

    this.buttons = [];
    this.touch = null;
    this.drag = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.shakeTime = 0;
    this.bubbles = [];
    this.selectedBird = 'normal';
    this.resultTaunt = '';
    this.levelPage = 0;

    this.events = {
        onTargetDown: (x, y, target) => {
            this.sound.play('hit', 0.6);
            this.shakeTime = 0.22;
            this.showTaunt('down', target);
        },
        onTargetHit: () => {
            this.sound.play('hit', 0.32);
        },
        onExplode: () => {
            this.sound.play('hit', 0.9);
            this.shakeTime = 0.3;
        },
        onShotEnd: (hit) => {
            if (!hit) this.showTaunt('miss', this.pickPig());
        },
        onFinish: (result) => {
            this.finishLevel(result);
        }
    };

    this.bindInput();
}

// ---------------------------------------------------------------- 主循环

App.prototype.start = function (raf) {
    const loop = (timestamp) => {
        const now = timestamp || 0;
        const dt = this.lastTime > 0 ? Math.min(0.05, (now - this.lastTime) / 1000) : 1 / 60;
        this.lastTime = now;
        this.update(dt);
        this.render();
        raf(loop);
    };
    raf(loop);
};

App.prototype.update = function (dt) {
    this.elapsed += dt;

    if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const power = (this.shakeTime / 0.22) * 6 * this.renderer.scale;
        this.renderer.shakeX = (Math.random() * 2 - 1) * power;
        this.renderer.shakeY = (Math.random() * 2 - 1) * power;
    } else {
        this.renderer.shakeX = 0;
        this.renderer.shakeY = 0;
    }

    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
        const bubble = this.bubbles[i];
        bubble.age += dt;
        if (bubble.target && bubble.target.alive) {
            bubble.x = bubble.target.x;
            bubble.y = bubble.target.y;
        }
        if (bubble.age >= bubble.life) this.bubbles.splice(i, 1);
    }

    if (this.state === 'playing' && this.world) {
        Physics.step(this.world, dt, this.events);
    }
};

// ---------------------------------------------------------------- 输入

App.prototype.bindInput = function () {
    if (typeof wx === 'undefined') return;

    wx.onTouchStart((event) => {
        const touch = event.touches && event.touches[0];
        if (touch) this.onTouchStart(this.renderer.toDesign(touch.clientX, touch.clientY));
    });
    wx.onTouchMove((event) => {
        const touch = event.touches && event.touches[0];
        if (touch) this.onTouchMove(this.renderer.toDesign(touch.clientX, touch.clientY));
    });
    wx.onTouchEnd((event) => {
        const touch = (event.changedTouches && event.changedTouches[0])
            || (event.touches && event.touches[0]);
        if (touch) this.onTouchEnd(this.renderer.toDesign(touch.clientX, touch.clientY));
    });
    wx.onTouchCancel(() => {
        this.drag = null;
        this.touch = null;
    });
};

App.prototype.onTouchStart = function (point) {
    this.sound.playBgm();
    this.touch = { x: point.x, y: point.y };
    this.drag = null;

    if (this.state !== 'playing' || !this.world) return;
    if (this.findButton(point)) return;

    const dx = point.x - ANCHOR.x;
    const dy = point.y - ANCHOR.y;
    if (Math.sqrt(dx * dx + dy * dy) > C.GRAB_RADIUS) return;
    if (!this.canLaunch()) return;

    this.drag = { pos: { x: ANCHOR.x, y: ANCHOR.y }, launch: null };
    this.updateDrag(point);
};

App.prototype.onTouchMove = function (point) {
    if (!this.drag) return;
    this.updateDrag(point);
};

App.prototype.updateDrag = function (point) {
    if (!this.drag) return;
    const clamped = Rules.clampDragPosition(point, ANCHOR, C.MAX_DRAG_LENGTH);
    const launch = Rules.computeLaunch(
        clamped, ANCHOR, C.MAX_DRAG_LENGTH, C.MIN_DRAG_LENGTH, C.MAX_LAUNCH_SPEED
    );
    if (launch) {
        this.drag.pos = clamped;
        this.drag.launch = launch;
    } else {
        this.drag.pos = { x: ANCHOR.x, y: ANCHOR.y };
        this.drag.launch = null;
    }
};

App.prototype.onTouchEnd = function (point) {
    if (this.state === 'playing' && this.world && this.drag) {
        const clamped = Rules.clampDragPosition(point, ANCHOR, C.MAX_DRAG_LENGTH);
        const launch = Rules.computeLaunch(
            clamped, ANCHOR, C.MAX_DRAG_LENGTH, C.MIN_DRAG_LENGTH, C.MAX_LAUNCH_SPEED
        );
        this.drag = null;
        this.touch = null;
        if (launch && this.canLaunch()) {
            if (Physics.launch(this.world, clamped, launch.velocity, this.selectedBird)) {
                this.sound.play('shoot');
                if (this.world.shotsLeft === 1) {
                    this.showTaunt('last', this.pickPig());
                }
                if (this.world.birds[this.selectedBird] <= 0) {
                    this.selectNextBird();
                }
            }
        } else {
            this.showTaunt('cancel', this.pickPig());
        }
        return;
    }

    const startTouch = this.touch;
    this.touch = null;
    if (!startTouch) return;

    const moved = Math.abs(point.x - startTouch.x) + Math.abs(point.y - startTouch.y);
    if (moved > 26) return;

    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
        const button = this.buttons[i];
        if (this.pointInButton(button, startTouch.x, startTouch.y)
            && this.pointInButton(button, point.x, point.y)) {
            if (button.onTap) button.onTap();
            return;
        }
    }
};

App.prototype.pointInButton = function (button, x, y) {
    return Math.abs(x - button.x) <= button.w / 2 && Math.abs(y - button.y) <= button.h / 2;
};

App.prototype.findButton = function (point) {
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
        if (this.pointInButton(this.buttons[i], point.x, point.y)) return this.buttons[i];
    }
    return null;
};

App.prototype.canLaunch = function () {
    const world = this.world;
    return !!world && !world.finished && !world.resolved
        && world.shotsLeft > 0 && world.projectiles.length === 0;
};

// ---------------------------------------------------------------- 场景切换

App.prototype.showLevels = function () {
    this.state = 'levels';
    this.world = null;
    this.result = null;
    this.resultMeta = null;
    this.drag = null;
    this.touch = null;
};

App.prototype.startLevel = function (levelId) {
    let level = null;
    for (let i = 0; i < this.levels.length; i += 1) {
        if (this.levels[i].id === levelId) level = this.levels[i];
    }
    if (!level) return;

    this.state = 'playing';
    this.world = Physics.createWorld(level);
    this.result = null;
    this.resultMeta = null;
    this.drag = null;
    this.touch = null;
    this.bubbles = [];
    this.resultTaunt = '';

    const order = ['normal', 'split', 'bomb'];
    this.selectedBird = 'normal';
    for (let i = 0; i < order.length; i += 1) {
        if (this.world.birds[order[i]] > 0) {
            this.selectedBird = order[i];
            break;
        }
    }

    this.showTaunt('start', this.pickPig());
};

App.prototype.finishLevel = function (result) {
    const level = this.world.level;
    const previousBest = Storage.bestScoreOf(this.progress, level.id);
    let isNewBest = false;

    if (result.cleared) {
        const applied = Storage.applyResult(this.progress, level.id, result.stars, result.score);
        this.progress = applied.data;
        Storage.save(this.progress);
        isNewBest = result.score > previousBest;
    }

    let index = -1;
    for (let i = 0; i < this.levels.length; i += 1) {
        if (this.levels[i].id === level.id) index = i;
    }
    const hasNext = result.cleared && index >= 0 && index + 1 < this.levels.length;

    this.result = result;
    this.resultMeta = {
        bestScore: Storage.bestScoreOf(this.progress, level.id),
        isNewBest,
        hasNext,
        nextId: hasNext ? this.levels[index + 1].id : null
    };
    this.resultTaunt = Taunts.pick(result.cleared ? 'win' : 'lose');
    this.state = 'result';
    this.drag = null;
    this.touch = null;
};

App.prototype.toggleSound = function () {
    this.progress.soundOn = !this.progress.soundOn;
    Storage.save(this.progress);
    this.sound.setEnabled(this.progress.soundOn);
};

App.prototype.toggleMusic = function () {
    this.progress.musicOn = !this.progress.musicOn;
    Storage.save(this.progress);
    this.sound.setMusicEnabled(this.progress.musicOn);
};

// ---------------------------------------------------------------- 渲染入口

App.prototype.render = function () {
    this.renderer.resize();
    this.buttons = [];
    this.renderer.begin();

    if (this.state === 'levels') {
        this.renderLevels();
    } else if (this.state === 'playing') {
        this.renderGame(true);
    } else {
        this.renderGame(false);
        this.renderResult();
    }
};

// ---------------------------------------------------------------- 关卡选择

App.prototype.renderLevels = function () {
    const r = this.renderer;
    r.background(this.elapsed, 'night');

    r.roundRect(0, 288, 980, 92, 24, 'rgba(12,20,30,0.42)');

    r.text('制裁嚣张猪', 0, 300, 52, COLORS.gold, 'center', 'bold');
    r.text('选鸟、算风、击倒所有猪猪：铁盔 2 血、国王 3 血', 0, 262, 20, '#eaf6ff');
    r.text('★ ' + Storage.totalStars(this.progress) + ' / ' + (this.levels.length * 3),
        430, 300, 24, COLORS.gold);

    const soundButton = {
        x: -540, y: -302, w: 150, h: 46,
        onTap: () => this.toggleSound()
    };
    r.roundRect(soundButton.x, soundButton.y, soundButton.w, soundButton.h, 16, COLORS.buttonNeutral);
    r.text('音效：' + (this.progress.soundOn ? '开' : '关'), soundButton.x, soundButton.y, 20, COLORS.text);
    this.buttons.push(soundButton);

    const musicButton = {
        x: -372, y: -302, w: 150, h: 46,
        onTap: () => this.toggleMusic()
    };
    r.roundRect(musicButton.x, musicButton.y, musicButton.w, musicButton.h, 16, COLORS.buttonNeutral);
    r.text('音乐：' + (this.progress.musicOn ? '开' : '关'), musicButton.x, musicButton.y, 20, COLORS.text);
    this.buttons.push(musicButton);

    const perPage = 10;
    const totalPages = Math.max(1, Math.ceil(this.levels.length / perPage));
    this.levelPage = Math.max(0, Math.min(this.levelPage, totalPages - 1));
    const startIndex = this.levelPage * perPage;
    const pageLevels = this.levels.slice(startIndex, startIndex + perPage);

    const perRow = 5;
    const topCy = 66;

    pageLevels.forEach((level, pageIndex) => {
        const index = startIndex + pageIndex;
        const prevId = index > 0 ? this.levels[index - 1].id : null;
        const unlocked = Storage.isUnlocked(this.progress, prevId);
        const stars = Storage.starsOf(this.progress, level.id);
        const best = Storage.bestScoreOf(this.progress, level.id);

        const row = Math.floor(pageIndex / perRow);
        const col = pageIndex % perRow;
        const count = Math.min(perRow, pageLevels.length - row * perRow);
        const rowWidth = count * C.CARD_WIDTH + (count - 1) * C.CARD_GAP;
        const cx = -rowWidth / 2 + C.CARD_WIDTH / 2 + col * (C.CARD_WIDTH + C.CARD_GAP);
        const cy = topCy - row * (C.CARD_HEIGHT + 24);

        r.roundRect(
            cx, cy, C.CARD_WIDTH, C.CARD_HEIGHT, 18,
            unlocked ? COLORS.panelLight : COLORS.panel,
            unlocked ? COLORS.goldDim : '#2e3644', 2
        );

        r.text('第 ' + level.id + ' 关', cx, cy + 62, 24, unlocked ? COLORS.text : COLORS.textDim);
        r.text(level.name, cx, cy + 36, 16, unlocked ? COLORS.textDim : '#6e7684');

        for (let i = 0; i < 3; i += 1) {
            r.text('★', cx + (i - 1) * 32, cy + 8, 26,
                unlocked && i < stars ? COLORS.gold : COLORS.goldDim);
        }

        r.text(unlocked ? '最高分 ' + best : '最高分 --', cx, cy - 24, 14,
            unlocked ? COLORS.textDim : '#646c7a');

        const playY = cy - 66;
        if (unlocked) {
            const button = {
                x: cx, y: playY, w: C.CARD_WIDTH - 36, h: 40,
                onTap: () => this.startLevel(level.id)
            };
            r.roundRect(button.x, button.y, button.w, button.h, 12, COLORS.buttonPrimary);
            r.text(stars > 0 ? '再次挑战' : '开始挑战', button.x, button.y, 19, COLORS.black);
            this.buttons.push(button);
        } else {
            r.roundRect(cx, playY, C.CARD_WIDTH - 36, 40, 12, '#303846');
            r.text('通关上一关解锁', cx, playY, 14, COLORS.textDim);
        }
    });

    if (totalPages > 1) {
        const prevDisabled = this.levelPage <= 0;
        const nextDisabled = this.levelPage >= totalPages - 1;
        const prevButton = {
            x: -110, y: -302, w: 52, h: 46,
            onTap: () => { if (this.levelPage > 0) this.levelPage -= 1; }
        };
        const nextButton = {
            x: 110, y: -302, w: 52, h: 46,
            onTap: () => { if (this.levelPage < totalPages - 1) this.levelPage += 1; }
        };
        r.roundRect(prevButton.x, prevButton.y, prevButton.w, prevButton.h, 14,
            prevDisabled ? '#2a3240' : COLORS.buttonNeutral);
        r.text('‹', prevButton.x, prevButton.y + 2, 30, prevDisabled ? '#5a6474' : COLORS.text);
        r.roundRect(nextButton.x, nextButton.y, nextButton.w, nextButton.h, 14,
            nextDisabled ? '#2a3240' : COLORS.buttonNeutral);
        r.text('›', nextButton.x, nextButton.y + 2, 30, nextDisabled ? '#5a6474' : COLORS.text);
        if (!prevDisabled) this.buttons.push(prevButton);
        if (!nextDisabled) this.buttons.push(nextButton);
        r.text('第 ' + (this.levelPage + 1) + ' / ' + totalPages + ' 页', 0, -302, 18, '#f4ead8');
    }

    r.roundRect(0, -342, 780, 32, 10, 'rgba(12,20,30,0.62)');
    r.text('素材仅用于课程非商业演示，版权归原方所有；为临时素材，正式版将替换',
        0, -342, 16, '#ffe9a8', 'center', 'bold');
};

// ---------------------------------------------------------------- 游戏场景

App.prototype.renderGame = function (interactive) {
    const r = this.renderer;
    const world = this.world;
    if (!world) return;

    r.background(this.elapsed, world.level.theme || 'night');

    for (let i = 0; i < world.blocks.length; i += 1) {
        this.drawBlock(world.blocks[i]);
    }
    for (let i = 0; i < world.targets.length; i += 1) {
        const target = world.targets[i];
        if (target.alive) this.drawTarget(target);
    }

    this.drawSling();

    if (interactive) this.drawAim();

    if (world.projectiles.length > 0) {
        for (let i = 0; i < world.projectiles.length; i += 1) {
            this.drawProjectile(world.projectiles[i]);
        }
    }

    for (let i = 0; i < world.fx.length; i += 1) {
        const fx = world.fx[i];
        const progress = fx.age / fx.life;
        r.ring(fx.x, fx.y, fx.r + progress * 46, '#ffcd64', 3, 1 - progress);
    }

    // 连击 / 金靶飘字
    for (let i = 0; i < world.texts.length; i += 1) {
        const bonus = world.texts[i];
        const progress = bonus.age / bonus.life;
        this.ctx.save();
        this.ctx.globalAlpha = 1 - progress;
        r.text(bonus.text, bonus.x, bonus.y + progress * 40, 22, bonus.color);
        this.ctx.restore();
    }

    this.drawHud(interactive);

    if (interactive) this.drawTaunts();
};

App.prototype.drawBlock = function (block) {
    const style = block.material === 'stone'
        ? { fill: COLORS.stone, edge: COLORS.stoneEdge }
        : { fill: COLORS.wood, edge: COLORS.woodEdge };
    const radius = Math.min(6, block.w / 2, block.h / 2);
    this.renderer.roundRect(block.x, block.y, block.w, block.h, radius, style.fill, style.edge, 2);
};

/** 三种猪的显示尺寸系数：国王猪最大，铁盔猪次之，普通猪最小 */
App.prototype.pigScale = function (target) {
    if (target.type === 'king') return 1.55;
    if (target.type === 'helmet') return 1.16;
    return 1;
};

/** 按类型与剩余生命挑选贴图：国王猪 3/2/1 血三套形象，铁盔猪掉盔后换图 */
App.prototype.pigSpriteKey = function (target) {
    if (target.type === 'king') {
        if (target.hp <= 1) return 'pig-king-last';
        if (target.hp < target.maxHp) return 'pig-king-hurt';
        return 'pig-king';
    }
    if (target.type === 'helmet' && target.hp < target.maxHp) {
        return 'pig-helmet-broken';
    }
    return 'pig-' + target.type;
};

App.prototype.drawTarget = function (target) {
    const r = this.renderer;
    const key = this.pigSpriteKey(target);
    const scale = this.pigScale(target);
    // 贴图底部与物理碰撞圆底部对齐，放大后不会陷进木板
    const drawY = target.y + target.r * (1.25 * scale - 1);

    if (r.sprite(key, target.x, drawY, target.r * 2.5 * scale)) return;

    // 贴图未加载时的兜底：按猪的类型着色
    const colors = {
        normal: { outer: '#6fbf3f', inner: '#9fe06f' },
        helmet: { outer: '#8a97a8', inner: '#c9d3e0' },
        king: { outer: '#f2b138', inner: '#fff0b8' }
    };
    const style = colors[target.type] || colors.normal;
    const radius = target.r * scale;
    r.circle(target.x, drawY, radius, style.outer);
    r.circle(target.x, drawY, radius * 0.62, style.inner);
    r.circle(target.x - radius * 0.3, drawY + radius * 0.32, radius * 0.14, '#141820');
    r.circle(target.x + radius * 0.3, drawY + radius * 0.32, radius * 0.14, '#141820');
};

App.prototype.drawBird = function (type, x, y, size, angle) {
    const r = this.renderer;
    if (r.sprite('bird-' + type, x, y, size, angle)) return;
    const colors = { normal: '#c9333f', split: '#d9534f', bomb: '#2a303c' };
    r.circle(x, y, size * 0.42, colors[type] || colors.normal);
    r.circle(x - size * 0.1, y + size * 0.12, size * 0.12, 'rgba(255,255,255,0.55)');
};

App.prototype.drawProjectile = function (projectile) {
    const angle = -Math.atan2(projectile.vy, projectile.vx);
    this.drawBird(projectile.type, projectile.x, projectile.y, projectile.radius * 3.1, angle);
};

App.prototype.drawSling = function () {
    const r = this.renderer;
    const a = ANCHOR;

    r.line(a.x - 18, C.GROUND_Y + 18, a.x - 6, a.y, COLORS.slingWood, 10);
    r.line(a.x + 18, C.GROUND_Y + 18, a.x + 6, a.y, COLORS.slingWood, 10);
    r.line(a.x - 30, C.GROUND_Y + 22, a.x + 30, C.GROUND_Y + 22, COLORS.slingWood, 8);

    if (this.drag && this.drag.launch) {
        const p = this.drag.pos;
        r.line(a.x - 6, a.y, p.x, p.y, COLORS.slingBand, 4);
        r.line(p.x, p.y, a.x + 6, a.y, COLORS.slingBand, 4);
    }

    if (this.canLaunch()) {
        const p = this.drag && this.drag.launch ? this.drag.pos : a;
        this.drawBird(this.selectedBird, p.x, p.y, 40, 0);
    }
};

App.prototype.drawAim = function () {
    if (!this.drag || !this.drag.launch) return;
    const start = this.drag.pos;
    const velocity = this.drag.launch.velocity;
    const windX = this.world ? this.world.wind : 0;
    const spread = C.BIRDS.split.splitSpread;
    const offsets = this.selectedBird === 'split'
        ? [-spread, 0, spread]
        : [0];

    for (let k = 0; k < offsets.length; k += 1) {
        const offset = offsets[k];
        const cos = Math.cos(offset);
        const sin = Math.sin(offset);
        const fanVelocity = {
            x: velocity.x * cos - velocity.y * sin,
            y: velocity.x * sin + velocity.y * cos
        };
        const points = Rules.simulateTrajectory({
            start,
            velocity: fanVelocity,
            gravityY: C.GRAVITY_Y,
            groundY: C.GROUND_Y,
            windX
        });

        const isCenter = offsets.length === 1 || offset === 0;
        const baseAlpha = isCenter ? 0.95 : 0.85;
        const rgb = offsets.length > 1
            ? ['255,90,90', '80,180,255', '90,230,130'][k]
            : '255,255,255';
        for (let i = 0; i < points.length; i += 1) {
            const radius = Math.max(2.5, 6 - i * 0.06);
            const alpha = Math.max(isCenter ? 0.32 : 0.28, baseAlpha - i * 0.014);
            this.renderer.circle(points[i].x, points[i].y, radius,
                'rgba(' + rgb + ',' + alpha.toFixed(3) + ')');
        }
    }
};

App.prototype.drawHud = function (interactive) {
    const r = this.renderer;
    const world = this.world;

    r.rect(-C.DESIGN_WIDTH / 2, 273, C.DESIGN_WIDTH, 70, 'rgba(10,16,26,0.67)');

    if (interactive) {
        const back = { x: -548, y: 300, w: 128, h: 46, onTap: () => this.showLevels() };
        r.roundRect(back.x, back.y, back.w, back.h, 16, COLORS.buttonNeutral);
        r.text('‹ 关卡', back.x, back.y, 22, COLORS.text);
        this.buttons.push(back);
    } else {
        r.roundRect(-548, 300, 128, 46, 16, COLORS.buttonNeutral);
        r.text('‹ 关卡', -548, 300, 22, COLORS.text);
    }

    r.text(world.level.name, 0, 300, 26, COLORS.text);
    r.text('剩余小鸟 ' + world.shotsLeft, 320, 300, 22, COLORS.gold);
    r.text('剩余猪 ' + world.targetsLeft + '/' + world.totalTargets, 500, 300, 22, COLORS.text);

    if (world.wind) {
        const arrow = world.wind > 0 ? '→' : '←';
        r.text('风 ' + arrow + ' ' + Math.abs(world.wind), -372, 300, 20, '#9fd0ff');
    }

    if (interactive) {
        const restart = { x: 548, y: -300, w: 104, h: 42, onTap: () => this.startLevel(world.level.id) };
        r.roundRect(restart.x, restart.y, restart.w, restart.h, 14, COLORS.buttonNeutral);
        r.text('重玩', restart.x, restart.y, 20, COLORS.text);
        this.buttons.push(restart);
    } else {
        r.roundRect(548, -300, 104, 42, 14, COLORS.buttonNeutral);
        r.text('重玩', 548, -300, 20, COLORS.text);
    }

    if (interactive) {
        const order = ['normal', 'split', 'bomb'];
        for (let i = 0; i < order.length; i += 1) {
            const type = order[i];
            const count = world.birds[type] || 0;
            const x = -556 + i * 86;
            const y = -322;
            const selected = this.selectedBird === type && count > 0;
            r.roundRect(x, y, 76, 62, 14,
                selected ? 'rgba(242,177,56,0.24)' : 'rgba(18,27,41,0.72)',
                selected ? COLORS.gold : '#3a4658', selected ? 3 : 1);
            if (count > 0) {
                this.drawBird(type, x, y + 9, 34, 0);
            } else {
                this.ctx.save();
                this.ctx.globalAlpha = 0.28;
                this.drawBird(type, x, y + 9, 34, 0);
                this.ctx.restore();
            }
            r.text('×' + count, x, y - 21, 15, count > 0 ? COLORS.text : COLORS.textDim);
            this.buttons.push({ x, y, w: 76, h: 62, onTap: () => this.selectBird(type) });
        }
        r.text('点击切换鸟种；按住小鸟向左拖动发射', 250, -322, 18, '#f4ead8');
    } else {
        r.text('按住小鸟向左拖动，松手发射（虚线已计入风力）', -300, -300, 18, COLORS.textDim);
    }
};

App.prototype.selectBird = function (type) {
    if (!this.world || !C.BIRDS[type]) return;
    if ((this.world.birds[type] || 0) <= 0) return;
    this.selectedBird = type;
};

App.prototype.selectNextBird = function () {
    const order = ['normal', 'split', 'bomb'];
    for (let i = 0; i < order.length; i += 1) {
        if ((this.world.birds[order[i]] || 0) > 0) {
            this.selectedBird = order[i];
            return;
        }
    }
};

App.prototype.pickPig = function () {
    const world = this.world;
    if (!world) return null;
    const alive = [];
    for (let i = 0; i < world.targets.length; i += 1) {
        if (world.targets[i].alive) alive.push(world.targets[i]);
    }
    if (alive.length === 0) return null;
    return alive[Math.floor(Math.random() * alive.length)];
};

App.prototype.showTaunt = function (key, target) {
    if (!target) return;
    const text = Taunts.pick(key);
    if (!text) return;
    if (this.bubbles.length >= 2) this.bubbles.shift();
    this.bubbles.push({ text, target, x: target.x, y: target.y, age: 0, life: 1.9 });
};

App.prototype.drawTaunts = function () {
    const r = this.renderer;
    const ctx = this.ctx;
    for (let i = 0; i < this.bubbles.length; i += 1) {
        const bubble = this.bubbles[i];
        const alpha = Math.min(1, (bubble.life - bubble.age) / 0.3);
        const width = Math.min(320, r.measureText(bubble.text, 19) + 34);
        const target = bubble.target;
        const bx = Math.max(-560 + width / 2, Math.min(560 - width / 2, bubble.x));
        const by = Math.min(250, bubble.y + (target ? target.r * this.pigScale(target) : 16) + 46);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        r.roundRect(bx, by, width, 44, 14, 'rgba(255,252,240,0.96)', '#d8b25a', 2);
        r.text(bubble.text, bx, by, 19, '#3a2a18');
        const tailX = Math.max(bx - width / 2 + 16, Math.min(bx + width / 2 - 16, bubble.x));
        r.circle(tailX, by - 26, 6, 'rgba(255,252,240,0.96)');
        ctx.restore();
    }
};

// ---------------------------------------------------------------- 结算

App.prototype.renderResult = function () {
    const r = this.renderer;
    const result = this.result;
    const meta = this.resultMeta;
    if (!result || !meta) return;

    r.rect(-C.DESIGN_WIDTH / 2, -C.DESIGN_HEIGHT / 2, C.DESIGN_WIDTH, C.DESIGN_HEIGHT, COLORS.overlay);
    r.roundRect(0, 0, 620, 450, 28, COLORS.panel, COLORS.goldDim, 2);

    r.text(result.cleared ? '通关！' : '闯关失败', 0, 162, 46,
        result.cleared ? COLORS.gold : COLORS.buttonDanger, 'center', 'bold');

    for (let i = 0; i < 3; i += 1) {
        r.text('★', (i - 1) * 62, 96, 48, i < result.stars ? COLORS.gold : COLORS.goldDim);
    }

    r.text('本局得分 ' + result.score, 0, 26, 26, COLORS.text);

    if (result.cleared) {
        r.text(meta.isNewBest ? '新纪录！' : '历史最高分 ' + meta.bestScore, 0, -14, 20,
            meta.isNewBest ? COLORS.gold : COLORS.textDim);
    } else {
        r.text('没有剩余小鸟啦，再试一次吧', 0, -14, 20, COLORS.textDim);
    }

    if (this.resultTaunt) {
        r.text(this.resultTaunt, 0, -68, 20, '#ffd76a');
    }

    const items = [
        { text: '重玩', color: COLORS.buttonNeutral, onTap: () => this.startLevel(this.world.level.id) }
    ];
    if (result.cleared && meta.hasNext) {
        items.push({ text: '下一关', color: COLORS.buttonPrimary, onTap: () => this.startLevel(meta.nextId) });
    }
    items.push({ text: '返回列表', color: COLORS.buttonNeutral, onTap: () => this.showLevels() });

    const width = 160;
    const gap = 24;
    const total = items.length * width + (items.length - 1) * gap;
    items.forEach((item, index) => {
        const x = -total / 2 + width / 2 + index * (width + gap);
        const button = { x, y: -150, w: width, h: 52, onTap: item.onTap };
        r.roundRect(button.x, button.y, button.w, button.h, 18, item.color);
        r.text(item.text, button.x, button.y, 24,
            item.color === COLORS.buttonPrimary ? COLORS.black : COLORS.text);
        this.buttons.push(button);
    });

    if (result.cleared && !meta.hasNext) {
        r.text('已通关全部关卡，期待新关卡！', 0, -196, 18, COLORS.textDim);
    }
};

module.exports = App;
