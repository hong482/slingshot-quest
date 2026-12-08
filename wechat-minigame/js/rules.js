/**
 * 玩法纯逻辑：拖拽换算、轨迹预测、星级与评分。
 * 与 Cocos 版保持同一套参数，保证手感一致。
 */

/** 把拖拽点限制在挂点周围 maxDrag 半径内 */
function clampDragPosition(drag, anchor, maxDrag) {
    const dx = drag.x - anchor.x;
    const dy = drag.y - anchor.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len <= maxDrag || len === 0) return { x: drag.x, y: drag.y };
    const k = maxDrag / len;
    return { x: anchor.x + dx * k, y: anchor.y + dy * k };
}

/** 拖拽 -> 初速度；拖拽距离太短返回 null（视为误触，不消耗弹丸） */
function computeLaunch(drag, anchor, maxDrag, minDrag, maxSpeed) {
    const dx = drag.x - anchor.x;
    const dy = drag.y - anchor.y;
    const dragLength = Math.sqrt(dx * dx + dy * dy);
    if (dragLength < minDrag) return null;

    const clamped = Math.min(dragLength, maxDrag);
    const speed = (clamped / maxDrag) * maxSpeed;
    return {
        velocity: {
            x: (-dx / dragLength) * speed,
            y: (-dy / dragLength) * speed
        },
        speed,
        dragLength
    };
}

/** 按初速度和重力逐点采样抛物线，忽略碰撞 */
function simulateTrajectory(options) {
    const start = options.start;
    const velocity = options.velocity;
    const gravityY = options.gravityY;
    const groundY = options.groundY;
    const maxTime = options.maxTime === undefined ? 2.6 : options.maxTime;
    const step = options.step === undefined ? 0.055 : options.step;
    const maxPoints = options.maxPoints === undefined ? 48 : options.maxPoints;
    const maxX = options.maxX === undefined ? 900 : options.maxX;
    const windX = options.windX === undefined ? 0 : options.windX;

    const points = [];
    for (let i = 1; i <= maxPoints; i += 1) {
        const t = i * step;
        if (t > maxTime) break;
        const x = start.x + velocity.x * t + 0.5 * windX * t * t;
        const y = start.y + velocity.y * t + 0.5 * gravityY * t * t;
        if (y < groundY - 12) break;
        points.push({ x, y });
        if (x > maxX) break;
    }
    return points;
}

/** 剩余 >= three 三星；>= two 两星；否则一星 */
function computeStars(remainingShots, thresholds) {
    const left = Math.max(0, Math.floor(remainingShots));
    if (left >= thresholds.three) return 3;
    if (left >= thresholds.two) return 2;
    return 1;
}

/** 得分 = 目标 ×100 + 剩余 ×50 + 通关 200 */
function computeScore(input) {
    const targets = Math.max(0, input.targetsDown);
    const left = Math.max(0, input.remainingShots);
    const clearBonus = input.cleared ? 200 : 0;
    return targets * 100 + left * 50 + clearBonus;
}

module.exports = {
    clampDragPosition,
    computeLaunch,
    simulateTrajectory,
    computeStars,
    computeScore
};
