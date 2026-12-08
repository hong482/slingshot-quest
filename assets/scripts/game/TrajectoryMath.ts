/**
 * 抛物线轨迹预测（纯函数，无引擎依赖）
 * 与物理层使用同一个重力加速度，因此预览虚线能真实反映弹道。
 */
import type { Vec2Like } from './LaunchMath';

export interface TrajectoryOptions {
    start: Vec2Like;
    velocity: Vec2Like;
    gravityY: number;
    groundY: number;
    /** 最大模拟时长（秒） */
    maxTime?: number;
    /** 采样间隔（秒） */
    step?: number;
    /** 最多采样点数量 */
    maxPoints?: number;
    /** x 超过该值后停止模拟 */
    maxX?: number;
}

/** 按初速度和重力逐点采样抛物线，忽略碰撞 */
export function simulateTrajectory(options: TrajectoryOptions): Vec2Like[] {
    const {
        start,
        velocity,
        gravityY,
        groundY,
        maxTime = 2.6,
        step = 0.055,
        maxPoints = 48,
        maxX = 900,
    } = options;

    const points: Vec2Like[] = [];
    for (let i = 1; i <= maxPoints; i += 1) {
        const t = i * step;
        if (t > maxTime) break;
        const x = start.x + velocity.x * t;
        const y = start.y + velocity.y * t + 0.5 * gravityY * t * t;
        if (y < groundY - 12) break;
        points.push({ x, y });
        if (x > maxX) break;
    }
    return points;
}
