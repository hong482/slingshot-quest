/**
 * 弹射数学（交互层与物理层共用的纯函数）
 * 拖拽 -> 初速度的换算逻辑集中在这里，方便单元测试覆盖边界值。
 */

export interface Vec2Like {
    x: number;
    y: number;
}

export interface LaunchResult {
    /** 发射方向初速度 */
    velocity: Vec2Like;
    /** 速度大小 */
    speed: number;
    /** 拖拽长度（未钳制前） */
    dragLength: number;
}

/** 把拖拽点限制在挂点周围 maxDrag 半径内 */
export function clampDragPosition(drag: Vec2Like, anchor: Vec2Like, maxDrag: number): Vec2Like {
    const dx = drag.x - anchor.x;
    const dy = drag.y - anchor.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len <= maxDrag || len === 0) {
        return { x: drag.x, y: drag.y };
    }
    const k = maxDrag / len;
    return { x: anchor.x + dx * k, y: anchor.y + dy * k };
}

/**
 * 弹弓发射：拉得越长初速度越大，方向与拖拽方向相反。
 * 拖拽长度小于 minDrag 时返回 null（视为误触，不消耗弹丸）。
 */
export function computeLaunch(
    drag: Vec2Like,
    anchor: Vec2Like,
    maxDrag: number,
    minDrag: number,
    maxSpeed: number,
): LaunchResult | null {
    const dx = drag.x - anchor.x;
    const dy = drag.y - anchor.y;
    const dragLength = Math.sqrt(dx * dx + dy * dy);
    if (dragLength < minDrag) return null;

    const clamped = Math.min(dragLength, maxDrag);
    const speed = (clamped / maxDrag) * maxSpeed;
    // 发射方向 = 挂点 - 拖拽点
    const dirX = -dx / dragLength;
    const dirY = -dy / dragLength;

    return {
        velocity: { x: dirX * speed, y: dirY * speed },
        speed,
        dragLength,
    };
}
