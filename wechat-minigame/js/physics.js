/**
 * 简化物理世界（不依赖引擎）：
 * - 鸟：普通鸟 / 分身鸟（飞行 1 秒分裂成 3 只）/ 爆破鸟（命中产生 120px 冲击波）；
 * - 方块：有重量，失去支撑会坠落，被撞后会滑动/坠落；
 * - 猪：普通 1 血 / 铁盔 2 血 / 国王 3 血，血量归零或掉出场景即被击倒；
 * - 胜负判定：猪清空判胜，鸟用尽且场上无飞行物判负。
 */
const C = require('./config');
const Rules = require('./rules');

const GROUND = C.GROUND_Y;

function pigTypeOf(target) {
    if (target.type) return target.type;
    return target.gold ? 'king' : 'normal';
}

function birdConfig(type) {
    return C.BIRDS[type] || C.BIRDS.normal;
}

function createWorld(level) {
    const birds = { normal: 0, split: 0, bomb: 0 };
    if (level.birds) {
        Object.keys(birds).forEach((key) => { birds[key] = level.birds[key] || 0; });
    } else {
        birds.normal = level.shots;
    }

    return {
        level,
        blocks: level.blocks.map((block, index) => ({
            id: index,
            x: block.x,
            y: block.y,
            w: block.w,
            h: block.h,
            material: block.material || 'wood',
            mass: Math.max(1, block.w * block.h * (block.material === 'stone' ? 6 : 3) / 1000),
            vx: 0,
            vy: 0
        })),
        targets: level.targets.map((target, index) => {
            const type = pigTypeOf(target);
            const pig = C.PIGS[type] || C.PIGS.normal;
            return {
                id: index,
                x: target.x,
                baseX: target.x,
                y: target.y,
                r: target.r,
                vx: 0,
                vy: 0,
                type,
                hp: pig.hp,
                maxHp: pig.hp,
                amp: target.move ? target.move.amp : 0,
                moveSpeed: target.move ? target.move.speed : 0,
                phase: target.move ? (target.move.phase || 0) : 0,
                falling: false,
                alive: true
            };
        }),
        projectiles: [],
        birds,
        wind: level.wind || 0,
        time: 0,
        bonus: 0,
        shotHits: 0,
        shotActive: false,
        shotConnected: false,
        texts: [],
        shotsLeft: birds.normal + birds.split + birds.bomb,
        targetsLeft: level.targets.length,
        targetsDown: 0,
        totalTargets: level.targets.length,
        resolved: false,
        finished: false,
        winTimer: 0,
        loseTimer: 0,
        fx: [],
        result: null
    };
}

function launch(world, position, velocity, birdType) {
    const type = C.BIRDS[birdType] ? birdType : 'normal';
    if (world.finished || world.resolved) return false;
    if (world.projectiles.length > 0) return false;
    if (world.shotsLeft <= 0) return false;
    if (!world.birds[type] || world.birds[type] <= 0) return false;

    const config = birdConfig(type);
    world.birds[type] -= 1;
    world.shotsLeft -= 1;
    world.shotHits = 0;
    world.shotActive = true;
    world.shotConnected = false;
    world.loseTimer = 0;

    // 分身鸟：发射时立刻在空中分成三只，各自沿扇形轨迹飞行
    const baseAngle = Math.atan2(velocity.y, velocity.x);
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
    const count = type === 'split' ? config.splitCount : 1;

    for (let i = 0; i < count; i += 1) {
        let vx = velocity.x;
        let vy = velocity.y;
        let radius = config.radius;

        if (type === 'split') {
            const offset = (i - (config.splitCount - 1) / 2) * config.splitSpread;
            const angle = baseAngle + offset;
            vx = Math.cos(angle) * speed;
            vy = Math.sin(angle) * speed;
            radius = 10;
        }

        world.projectiles.push({
            x: position.x,
            y: position.y,
            vx,
            vy,
            type,
            radius,
            damage: config.damage,
            restTimer: 0,
            hitCooldowns: {}
        });
    }
    return true;
}

function removeProjectile(world, projectile) {
    const index = world.projectiles.indexOf(projectile);
    if (index >= 0) world.projectiles.splice(index, 1);
}

/** 分身：发射时以当前速度方向为中心，分成 3 只小一号的鸟（扇形散开） */

/** 方块下方最高的支撑面（地面或其他方块顶部） */
function blockSupport(world, block) {
    let best = GROUND;
    const bottom = block.y - block.h / 2;
    const left = block.x - block.w / 2;
    const right = block.x + block.w / 2;
    for (let i = 0; i < world.blocks.length; i += 1) {
        const other = world.blocks[i];
        if (other === block) continue;
        const overlap = Math.min(right, other.x + other.w / 2) - Math.max(left, other.x - other.w / 2);
        if (overlap <= 2) continue;
        const top = other.y + other.h / 2;
        if (top <= bottom + 1.5 && top > best) best = top;
    }
    return best;
}

/** 猪下方最高的支撑面 */
function targetSupport(world, target) {
    let best = GROUND;
    for (let i = 0; i < world.blocks.length; i += 1) {
        const block = world.blocks[i];
        if (target.x < block.x - block.w / 2 - target.r * 0.5) continue;
        if (target.x > block.x + block.w / 2 + target.r * 0.5) continue;
        const top = block.y + block.h / 2;
        if (top <= target.y - target.r + 1.5 && top > best) best = top;
    }
    return best;
}

/** 圆与矩形（轴对齐）的穿入深度，<=0 表示没碰到 */
function circleRectPenetration(cx, cy, radius, block) {
    const nearestX = Math.max(block.x - block.w / 2, Math.min(cx, block.x + block.w / 2));
    const nearestY = Math.max(block.y - block.h / 2, Math.min(cy, block.y + block.h / 2));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return { penetration: radius - distance, dx, dy, distance };
}

function updateTexts(world, dt) {
    for (let i = world.texts.length - 1; i >= 0; i -= 1) {
        const text = world.texts[i];
        text.age += dt;
        if (text.age >= text.life) world.texts.splice(i, 1);
    }
}

function updateFx(world, dt) {
    for (let i = world.fx.length - 1; i >= 0; i -= 1) {
        const fx = world.fx[i];
        fx.age += dt;
        if (fx.age >= fx.life) world.fx.splice(i, 1);
    }
}

function destroyTarget(world, target, events) {
    if (!target.alive) return;
    target.alive = false;
    world.targetsLeft -= 1;
    world.targetsDown += 1;
    world.shotHits += 1;
    world.fx.push({ x: target.x, y: target.y, r: target.r, age: 0, life: 0.35 });

    const pig = C.PIGS[target.type];
    if (pig && pig.bonus > 0) {
        world.bonus += pig.bonus;
        const label = target.type === 'king' ? '国王猪 +' : '铁盔猪 +';
        world.texts.push({
            x: target.x, y: target.y + 24,
            text: label + pig.bonus, age: 0, life: 0.9, color: '#ffd76a'
        });
    }
    if (world.shotHits >= 2) {
        world.bonus += 50;
        world.texts.push({
            x: target.x, y: target.y + 48,
            text: '连击 +50', age: 0, life: 0.9, color: '#9fe0ff'
        });
    }

    if (events.onTargetDown) events.onTargetDown(target.x, target.y, target);
}

/** 对猪造成伤害，血量归零时击倒 */
function damageTarget(world, target, damage, events) {
    if (!target.alive) return;
    target.hp -= damage;
    if (target.hp > 0) {
        world.fx.push({ x: target.x, y: target.y, r: target.r * 0.7, age: 0, life: 0.24 });
        if (events.onTargetHit) events.onTargetHit(target);
        return;
    }
    destroyTarget(world, target, events);
}

/** 爆破鸟：120px 冲击波，伤害附近猪并推开附近方块 */
function explode(world, x, y, events) {
    const config = C.BIRDS.bomb;
    const radius = config.blastRadius;
    world.fx.push({ x, y, r: radius * 0.24, age: 0, life: 0.5 });

    for (let i = 0; i < world.targets.length; i += 1) {
        const target = world.targets[i];
        if (!target.alive) continue;
        const dx = target.x - x;
        const dy = target.y - y;
        if (Math.sqrt(dx * dx + dy * dy) <= radius + target.r) {
            damageTarget(world, target, config.damage, events);
        }
    }

    for (let i = 0; i < world.blocks.length; i += 1) {
        const block = world.blocks[i];
        const dx = block.x - x;
        const dy = block.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const reach = radius + Math.max(block.w, block.h) / 2;
        if (distance > reach) continue;
        const strength = 640 * (1 - distance / reach) * (26 / (block.mass + 26));
        block.vx += (dx / distance) * strength;
        block.vy += (dy / distance) * strength * 0.8 + 60;
    }

    if (events.onExplode) events.onExplode(x, y);
}

function hitProjectileBlock(projectile, block) {
    const contact = circleRectPenetration(projectile.x, projectile.y, projectile.radius, block);
    if (contact.penetration <= 0) return false;

    // 求出碰撞法线（从方块指向弹丸）
    let nx;
    let ny;
    if (contact.distance > 0.0001) {
        nx = contact.dx / contact.distance;
        ny = contact.dy / contact.distance;
    } else {
        const dxRatio = (projectile.x - block.x) / (block.w / 2 + 0.001);
        const dyRatio = (projectile.y - block.y) / (block.h / 2 + 0.001);
        if (Math.abs(dxRatio) > Math.abs(dyRatio)) {
            nx = dxRatio > 0 ? 1 : -1;
            ny = 0;
        } else {
            nx = 0;
            ny = dyRatio > 0 ? 1 : -1;
        }
    }

    // 推出方块，避免卡住
    const push = contact.penetration + 0.5;
    projectile.x += nx * push;
    projectile.y += ny * push;

    const normalSpeed = projectile.vx * nx + projectile.vy * ny;
    if (normalSpeed >= 0) return true;

    const restitution = 0.38;
    projectile.vx -= (1 + restitution) * normalSpeed * nx;
    projectile.vy -= (1 + restitution) * normalSpeed * ny;

    // 把冲击力传给方块：石头更重、更难推动
    const impact = Math.abs(normalSpeed);
    const transfer = Math.min(700, impact * 0.55) * (30 / (block.mass + 15));
    block.vx -= nx * transfer;
    block.vy -= ny * transfer;

    return true;
}

function updateProjectileItem(world, projectile, dt, events) {
    const speed = Math.sqrt(projectile.vx * projectile.vx + projectile.vy * projectile.vy);
    const steps = Math.max(1, Math.min(12, Math.ceil((speed * dt) / 10)));
    const stepTime = dt / steps;

    for (let step = 0; step < steps; step += 1) {
        projectile.vx += world.wind * stepTime;
        projectile.vy += C.GRAVITY_Y * stepTime;
        projectile.x += projectile.vx * stepTime;
        projectile.y += projectile.vy * stepTime;

        // 撞猪
        for (let i = 0; i < world.targets.length; i += 1) {
            const target = world.targets[i];
            if (!target.alive) continue;
            const dx = target.x - projectile.x;
            const dy = target.y - projectile.y;
            const reach = target.r + projectile.radius;
            if (dx * dx + dy * dy > reach * reach) continue;

            const cooldown = projectile.hitCooldowns[target.id];
            if (cooldown && world.time < cooldown) continue;
            projectile.hitCooldowns[target.id] = world.time + 0.35;
            world.shotConnected = true;

            if (projectile.type === 'bomb') {
                explode(world, projectile.x, projectile.y, events);
                removeProjectile(world, projectile);
                return;
            }

            damageTarget(world, target, projectile.damage, events);
            projectile.vx *= 0.72;
            projectile.vy *= 0.72;
        }

        // 撞方块
        for (let i = 0; i < world.blocks.length; i += 1) {
            if (hitProjectileBlock(projectile, world.blocks[i])) {
                world.shotConnected = true;
                if (projectile.type === 'bomb') {
                    explode(world, projectile.x, projectile.y, events);
                    removeProjectile(world, projectile);
                    return;
                }
            }
        }

        // 地面
        if (projectile.y - projectile.radius <= GROUND) {
            if (projectile.type === 'bomb') {
                explode(world, projectile.x, projectile.y, events);
                removeProjectile(world, projectile);
                return;
            }
            projectile.y = GROUND + projectile.radius;
            if (projectile.vy < 0) {
                projectile.vy = -projectile.vy * 0.32;
                projectile.vx *= 0.9;
                if (Math.abs(projectile.vy) < 90) projectile.vy = 0;
            }
        }

        // 飞出场景
        if (projectile.x > 900 || projectile.x < -900 || projectile.y < GROUND - 160) {
            removeProjectile(world, projectile);
            return;
        }
    }

    const currentSpeed = Math.sqrt(projectile.vx * projectile.vx + projectile.vy * projectile.vy);
    if (currentSpeed < C.PROJECTILE_REST_SPEED) {
        projectile.restTimer += dt;
        if (projectile.restTimer >= C.PROJECTILE_REST_TIME) {
            removeProjectile(world, projectile);
        }
    } else {
        projectile.restTimer = 0;
    }
}

function updateProjectiles(world, dt, events) {
    const snapshot = world.projectiles.slice();
    for (let i = 0; i < snapshot.length; i += 1) {
        if (world.projectiles.indexOf(snapshot[i]) < 0) continue;
        updateProjectileItem(world, snapshot[i], dt, events);
    }
}

function updateBlocks(world, dt, events) {
    for (let i = 0; i < world.blocks.length; i += 1) {
        const block = world.blocks[i];
        const support = blockSupport(world, block);
        const bottom = block.y - block.h / 2;
        const airborne = block.vy > 5 || bottom > support + 1;

        if (airborne) {
            block.vy += C.GRAVITY_Y * dt;
            block.y += block.vy * dt;
            block.x += block.vx * dt;

            if (block.vy <= 0 && block.y - block.h / 2 <= support) {
                block.y = support + block.h / 2;
                block.vy = 0;
                block.vx *= 0.6;
            }
        } else {
            block.y = support + block.h / 2;
            block.vy = 0;
            block.x += block.vx * dt;
            block.vx *= Math.pow(0.02, dt);
            if (Math.abs(block.vx) < 3) block.vx = 0;
        }

        // 掉落的方块砸到猪
        for (let j = 0; j < world.targets.length; j += 1) {
            const target = world.targets[j];
            if (!target.alive) continue;
            const contact = circleRectPenetration(target.x, target.y, target.r, block);
            if (contact.penetration > 2) {
                const relativeSpeed = Math.sqrt(
                    (block.vx - target.vx) * (block.vx - target.vx) +
                    (block.vy - target.vy) * (block.vy - target.vy)
                );
                if (relativeSpeed >= C.TARGET_HIT_SPEED) {
                    damageTarget(world, target, 1, events);
                }
            }
        }
    }
}

function updateTargets(world, dt, events) {
    for (let i = 0; i < world.targets.length; i += 1) {
        const target = world.targets[i];
        if (!target.alive) continue;

        // 会移动的猪：左右摆动，落地后绕新位置继续摆动
        if (target.amp > 0 && !target.falling) {
            target.x = target.baseX + Math.sin(world.time * target.moveSpeed + target.phase) * target.amp;
        }

        const support = targetSupport(world, target);
        const bottom = target.y - target.r;
        const airborne = target.falling || target.vy > 5 || bottom > support + 1;

        if (airborne) {
            target.falling = true;
            target.vy += C.GRAVITY_Y * dt;
            target.y += target.vy * dt;
            target.x += target.vx * dt;
            if (target.vy <= 0 && target.y - target.r <= support) {
                target.y = support + target.r;
                target.vy = 0;
                target.vx = 0;
                target.falling = false;
                target.baseX = target.x;
            }
        } else {
            target.y = support + target.r;
            target.vy = 0;
            target.vx *= 0.85;
            if (Math.abs(target.vx) < 3) target.vx = 0;
        }

        if (target.x < -900 || target.x > 900 || target.y < GROUND - 160) {
            destroyTarget(world, target, events);
        }
    }
}

function finish(world, cleared, events) {
    if (world.finished) return;
    world.finished = true;
    world.resolved = true;

    const shotsLeft = cleared ? world.shotsLeft : 0;
    const stars = cleared ? Rules.computeStars(world.shotsLeft, world.level.starThresholds) : 0;
    const score = Rules.computeScore({
        targetsDown: world.targetsDown,
        remainingShots: shotsLeft,
        cleared
    }) + world.bonus;

    world.result = {
        cleared,
        stars,
        score,
        shotsLeft,
        targetsDown: world.targetsDown,
        totalTargets: world.totalTargets
    };
    if (events.onFinish) events.onFinish(world.result);
}

function step(world, dt, events) {
    if (world.finished) {
        world.time += dt;
        updateFx(world, dt);
        updateTexts(world, dt);
        return;
    }

    dt = Math.min(dt, 1 / 30);
    world.time += dt;
    updateFx(world, dt);
    updateTexts(world, dt);
    updateProjectiles(world, dt, events);
    updateBlocks(world, dt, events);
    updateTargets(world, dt, events);

    if (world.shotActive && world.projectiles.length === 0) {
        world.shotActive = false;
        if (events.onShotEnd) events.onShotEnd(world.shotConnected);
    }

    if (!world.resolved && world.targetsLeft <= 0) {
        world.resolved = true;
        world.winTimer = 0;
    }

    if (world.resolved) {
        world.winTimer += dt;
        if (world.winTimer >= C.WIN_DELAY) finish(world, true, events);
        return;
    }

    const idle = world.shotsLeft <= 0 && world.projectiles.length === 0 && world.targetsLeft > 0;
    world.loseTimer = idle ? world.loseTimer + dt : 0;
    if (world.loseTimer >= C.LOSE_DELAY) finish(world, false, events);
}

module.exports = {
    createWorld,
    launch,
    step
};
