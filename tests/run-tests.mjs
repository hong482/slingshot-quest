/**
 * 边界测试用例（Node 24 直接运行 TypeScript 源码，无需额外依赖）
 * 运行：node tests/run-tests.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { computeScore, computeStars, maxScore } from '../assets/scripts/game/ScoreRules.ts';
import { clampDragPosition, computeLaunch } from '../assets/scripts/game/LaunchMath.ts';
import { simulateTrajectory } from '../assets/scripts/game/TrajectoryMath.ts';
import { validateLevel } from '../assets/scripts/level/LevelValidator.ts';
import {
    applyResult,
    bestScoreOf,
    createEmptyProgress,
    isUnlocked,
    parseProgress,
    serializeProgress,
    totalStars,
} from '../assets/scripts/storage/ProgressModel.ts';

const here = dirname(fileURLToPath(import.meta.url));
const levelDir = join(here, '..', 'assets', 'resources', 'levels');

const ANCHOR = { x: -470, y: -110 };
const THRESHOLDS = { three: 2, two: 1 };
const MAX_DRAG = 130;
const MIN_DRAG = 18;
const MAX_SPEED = 1200;
const GRAVITY_Y = -750;
const GROUND_Y = -280;

let passed = 0;
const failures = [];

function test(name, fn) {
    try {
        fn();
        passed += 1;
        console.log(`  PASS  ${name}`);
    } catch (err) {
        failures.push({ name, message: err.message });
        console.log(`  FAIL  ${name}\n        ${err.message}`);
    }
}

function loadLevels() {
    return readdirSync(levelDir)
        .filter((file) => file.endsWith('.json'))
        .sort()
        .map((file) => ({ file, data: JSON.parse(readFileSync(join(levelDir, file), 'utf8')) }));
}

console.log('== 星级规则 ==');
test('剩余 2 发及以上为三星，1 发两星，0 发一星', () => {
    assert.equal(computeStars(5, THRESHOLDS), 3);
    assert.equal(computeStars(2, THRESHOLDS), 3);
    assert.equal(computeStars(1, THRESHOLDS), 2);
    assert.equal(computeStars(0, THRESHOLDS), 1);
});
test('负数剩余按 0 处理，不会出现 0 星', () => {
    assert.equal(computeStars(-3, THRESHOLDS), 1);
});
test('自定义阈值同样生效', () => {
    const custom = { three: 3, two: 2 };
    assert.equal(computeStars(3, custom), 3);
    assert.equal(computeStars(2, custom), 2);
    assert.equal(computeStars(1, custom), 1);
});

console.log('== 评分规则 ==');
test('得分 = 目标 ×100 + 剩余 ×50 + 通关 200', () => {
    assert.equal(computeScore({ targetsDown: 3, remainingShots: 2, cleared: true }), 600);
    assert.equal(computeScore({ targetsDown: 0, remainingShots: 0, cleared: false }), 0);
});
test('理论最高分覆盖剩余弹丸上限', () => {
    assert.equal(maxScore(6, 6), 6 * 100 + 5 * 50 + 200);
});

console.log('== 拖拽与发射换算 ==');
test('拖拽点超出最大长度时按半径钳制', () => {
    const clamped = clampDragPosition({ x: ANCHOR.x + 300, y: ANCHOR.y }, ANCHOR, MAX_DRAG);
    const dx = clamped.x - ANCHOR.x;
    const dy = clamped.y - ANCHOR.y;
    assert.ok(Math.abs(Math.sqrt(dx * dx + dy * dy) - MAX_DRAG) < 1e-6);
});
test('拖拽长度为 0 时不发射（不消耗弹丸）', () => {
    assert.equal(computeLaunch(ANCHOR, ANCHOR, MAX_DRAG, MIN_DRAG, MAX_SPEED), null);
});
test('拖拽长度小于最小阈值视为误触', () => {
    const result = computeLaunch({ x: ANCHOR.x - 5, y: ANCHOR.y }, ANCHOR, MAX_DRAG, MIN_DRAG, MAX_SPEED);
    assert.equal(result, null);
});
test('拉满时初速度等于上限，超长拖拽被钳制', () => {
    const full = computeLaunch({ x: ANCHOR.x - MAX_DRAG, y: ANCHOR.y }, ANCHOR, MAX_DRAG, MIN_DRAG, MAX_SPEED);
    assert.ok(full);
    assert.ok(Math.abs(full.speed - MAX_SPEED) < 1e-6);

    const over = computeLaunch({ x: ANCHOR.x - 900, y: ANCHOR.y }, ANCHOR, MAX_DRAG, MIN_DRAG, MAX_SPEED);
    assert.ok(over);
    assert.ok(Math.abs(over.speed - MAX_SPEED) < 1e-6);
    assert.ok(Math.abs(over.dragLength - 900) < 1e-6);
});
test('发射方向与拖拽方向相反', () => {
    const result = computeLaunch({ x: ANCHOR.x - 100, y: ANCHOR.y - 40 }, ANCHOR, MAX_DRAG, MIN_DRAG, MAX_SPEED);
    assert.ok(result);
    assert.ok(result.velocity.x > 0, '向左下拖拽应向右上发射');
    assert.ok(result.velocity.y > 0);
});

console.log('== 轨迹预测 ==');
test('轨迹点沿着发射方向前进并受重力下坠', () => {
    const points = simulateTrajectory({
        start: ANCHOR,
        velocity: { x: 700, y: 700 },
        gravityY: GRAVITY_Y,
        groundY: GROUND_Y,
    });
    assert.ok(points.length > 4);
    assert.ok(points[0].x > ANCHOR.x);
    // 最高点之后必须开始下降
    const peak = points.reduce((best, p) => (p.y > best.y ? p : best), points[0]);
    assert.ok(points[points.length - 1].y < peak.y);
});
test('轨迹不会穿过地面，且最大时长内有点', () => {
    const points = simulateTrajectory({
        start: ANCHOR,
        velocity: { x: 0, y: 0 },
        gravityY: GRAVITY_Y,
        groundY: GROUND_Y,
    });
    assert.ok(points.length > 0);
    points.forEach((p) => assert.ok(p.y >= GROUND_Y - 12.001));
});

console.log('== 存档解析与容错 ==');
test('空存档回退为默认值', () => {
    const data = parseProgress(null);
    assert.equal(data.soundOn, true);
    assert.deepEqual(data.records, {});
});
test('非法 JSON 不崩溃', () => {
    const data = parseProgress('{not-json');
    assert.deepEqual(data.records, {});
});
test('星级与分数越界会被归一化', () => {
    const data = parseProgress('{"records":{"1":{"stars":9,"bestScore":-5}}}');
    assert.equal(data.records['1'].stars, 3);
    assert.equal(data.records['1'].bestScore, 0);
});
test('非法 key 被忽略', () => {
    const data = parseProgress('{"records":{"abc":{"stars":3,"bestScore":10}}}');
    assert.equal(Object.keys(data.records).length, 0);
});
test('序列化后可完整还原', () => {
    let data = createEmptyProgress();
    data = applyResult(data, 1, 2, 550).data;
    data = { ...data, soundOn: false };
    const restored = parseProgress(serializeProgress(data));
    assert.equal(restored.records['1'].stars, 2);
    assert.equal(restored.records['1'].bestScore, 550);
    assert.equal(restored.soundOn, false);
});

console.log('== 成绩只升不降 ==');
test('首次通关写入成绩', () => {
    const result = applyResult(createEmptyProgress(), 1, 2, 500);
    assert.equal(result.improved, true);
    assert.equal(bestScoreOf(result.data, 1), 500);
});
test('重复挑战更差成绩不覆盖', () => {
    let data = applyResult(createEmptyProgress(), 1, 3, 800).data;
    data = applyResult(data, 1, 1, 300).data;
    assert.equal(data.records['1'].stars, 3);
    assert.equal(bestScoreOf(data, 1), 800);
});
test('更高分数会刷新最高分', () => {
    let data = applyResult(createEmptyProgress(), 1, 3, 800).data;
    data = applyResult(data, 1, 3, 900).data;
    assert.equal(bestScoreOf(data, 1), 900);
});
test('总星数统计正确', () => {
    let data = createEmptyProgress();
    data = applyResult(data, 1, 3, 1).data;
    data = applyResult(data, 2, 2, 1).data;
    assert.equal(totalStars(data), 5);
});

console.log('== 关卡解锁 ==');
test('第一关默认解锁，后续关卡需上一关通关', () => {
    const empty = createEmptyProgress();
    assert.equal(isUnlocked(empty, null), true);
    assert.equal(isUnlocked(empty, 1), false);

    const cleared = applyResult(empty, 1, 1, 100).data;
    assert.equal(isUnlocked(cleared, 1), true);
});

console.log('== 关卡 JSON 校验 ==');
const levels = loadLevels();
test('至少存在 5 个关卡文件', () => {
    assert.ok(levels.length >= 5, `实际 ${levels.length} 个`);
});
test('每个关卡结构合法且刚体不超过 40', () => {
    levels.forEach(({ file, data }) => {
        const result = validateLevel(data);
        assert.ok(result.ok, `${file}: ${result.errors.join('；')}`);
        assert.ok(result.bodyCount <= 40, `${file} 刚体数 ${result.bodyCount}`);
    });
});
test('关卡 id 唯一且 targets 非空', () => {
    const ids = new Set();
    levels.forEach(({ file, data }) => {
        assert.ok(!ids.has(data.id), `${file} id 重复`);
        ids.add(data.id);
        assert.ok(Array.isArray(data.targets) && data.targets.length > 0);
    });
});
test('目标坐标在地面之上且在屏幕范围内', () => {
    levels.forEach(({ file, data }) => {
        data.targets.forEach((target) => {
            assert.ok(target.y - target.r >= GROUND_Y - 1, `${file} 目标陷入地面`);
            assert.ok(target.x + target.r <= 640 && target.x - target.r >= -640, `${file} 目标超出屏幕`);
        });
    });
});
test('超过 40 个刚体时校验失败', () => {
    const blocks = Array.from({ length: 41 }, (_, i) => ({ kind: 'box', x: i, y: 0, w: 10, h: 10 }));
    const result = validateLevel({
        id: 99,
        name: '压测',
        shots: 3,
        starThresholds: THRESHOLDS,
        blocks,
        targets: [],
    });
    assert.equal(result.ok, false);
});
test('关卡校验能拦截错误阈值与空目标', () => {
    const result = validateLevel({
        id: 1,
        name: 'bad',
        shots: 3,
        starThresholds: { three: 5, two: 4 },
        blocks: [],
        targets: [],
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.length >= 2);
});

console.log('== 通关与三星可达性 ==');
test('每关目标数不超过「弹丸数 - 2」，保证逐发命中即可三星', () => {
    levels.forEach(({ file, data }) => {
        assert.ok(
            data.targets.length <= data.shots - data.starThresholds.three,
            `${file}: 目标 ${data.targets.length}，弹丸 ${data.shots}，三星阈值 ${data.starThresholds.three}`,
        );
    });
});

test('每个目标都存在可命中的弹道（忽略障碍的物理可达性）', () => {
    levels.forEach(({ file, data }) => {
        data.targets.forEach((target, targetIndex) => {
            let reachable = false;
            for (let degree = 0; degree <= 80 && !reachable; degree += 2) {
                const rad = (degree * Math.PI) / 180;
                for (let power = 0.35; power <= 1.0001 && !reachable; power += 0.05) {
                    const speed = MAX_SPEED * power;
                    const points = simulateTrajectory({
                        start: ANCHOR,
                        velocity: { x: Math.cos(rad) * speed, y: Math.sin(rad) * speed },
                        gravityY: GRAVITY_Y,
                        groundY: GROUND_Y,
                        step: 0.02,
                        maxPoints: 160,
                        maxX: 1000,
                    });
                    reachable = points.some((p) => {
                        const dx = p.x - target.x;
                        const dy = p.y - target.y;
                        return Math.sqrt(dx * dx + dy * dy) <= target.r * 0.9;
                    });
                }
            }
            assert.ok(reachable, `${file} 的第 ${targetIndex + 1} 个目标 (${target.x}, ${target.y}) 弹道不可达`);
        });
    });
});

console.log('');
console.log(`结果：${passed} 通过，${failures.length} 失败，共 ${passed + failures.length} 项`);
if (failures.length > 0) {
    process.exitCode = 1;
}
