/**
 * 关卡校验（关卡解析层，纯函数，无引擎依赖）
 * 运行时加载关卡后先校验，避免错误配置导致黑屏或关卡不可通关。
 */
import { MAX_BODIES_PER_LEVEL } from '../core/GameConfig';
import type { LevelBlock, LevelConfig, LevelTarget } from './LevelTypes';

export interface LevelValidationResult {
    ok: boolean;
    errors: string[];
    bodyCount: number;
}

function isFiniteNumber(v: unknown): v is number {
    return typeof v === 'number' && Number.isFinite(v);
}

function validateBlock(raw: unknown, index: number, errors: string[]): LevelBlock | null {
    if (typeof raw !== 'object' || raw === null) {
        errors.push(`blocks[${index}] 不是对象`);
        return null;
    }
    const b = raw as Partial<LevelBlock>;
    if (!isFiniteNumber(b.x) || !isFiniteNumber(b.y)) {
        errors.push(`blocks[${index}] 缺少合法的 x / y`);
        return null;
    }
    if (!isFiniteNumber(b.w) || !isFiniteNumber(b.h) || b.w <= 0 || b.h <= 0) {
        errors.push(`blocks[${index}] 的 w / h 必须为正数`);
        return null;
    }
    if (b.angle !== undefined && !isFiniteNumber(b.angle)) {
        errors.push(`blocks[${index}] 的 angle 必须是数字`);
        return null;
    }
    if (b.material !== undefined && b.material !== 'wood' && b.material !== 'stone') {
        errors.push(`blocks[${index}] 的 material 只能是 wood 或 stone`);
        return null;
    }
    return {
        kind: 'box',
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        angle: b.angle ?? 0,
        material: b.material ?? 'wood',
    };
}

function validateTarget(raw: unknown, index: number, errors: string[]): LevelTarget | null {
    if (typeof raw !== 'object' || raw === null) {
        errors.push(`targets[${index}] 不是对象`);
        return null;
    }
    const t = raw as Partial<LevelTarget>;
    if (!isFiniteNumber(t.x) || !isFiniteNumber(t.y)) {
        errors.push(`targets[${index}] 缺少合法的 x / y`);
        return null;
    }
    if (!isFiniteNumber(t.r) || t.r <= 0) {
        errors.push(`targets[${index}] 的 r 必须为正数`);
        return null;
    }
    return { x: t.x, y: t.y, r: t.r };
}

/**
 * 校验一份关卡原始数据，返回规范化后的配置是否合法。
 * 注意：只做结构与数值校验，不做“是否可通关”的玩法校验。
 */
export function validateLevel(raw: unknown): LevelValidationResult {
    const errors: string[] = [];

    if (typeof raw !== 'object' || raw === null) {
        return { ok: false, errors: ['关卡数据不是对象'], bodyCount: 0 };
    }

    const level = raw as Partial<LevelConfig>;

    if (!isFiniteNumber(level.id) || !Number.isInteger(level.id) || level.id <= 0) {
        errors.push('id 必须是正整数');
    }
    if (typeof level.name !== 'string' || level.name.trim().length === 0) {
        errors.push('name 不能为空');
    }
    if (!isFiniteNumber(level.shots) || !Number.isInteger(level.shots) || level.shots < 1 || level.shots > 20) {
        errors.push('shots 必须是 1~20 之间的整数');
    }

    const thresholds = level.starThresholds;
    if (!thresholds || !isFiniteNumber(thresholds.three) || !isFiniteNumber(thresholds.two)) {
        errors.push('starThresholds 缺少 three / two');
    } else {
        if (thresholds.three < thresholds.two) {
            errors.push('starThresholds.three 不能小于 two');
        }
        if (thresholds.two < 0 || thresholds.three < 1) {
            errors.push('星级阈值不能为负数');
        }
        if (isFiniteNumber(level.shots) && thresholds.three > level.shots) {
            errors.push('三星阈值不能大于本关弹丸总数');
        }
    }

    if (!Array.isArray(level.blocks)) {
        errors.push('blocks 必须是数组');
    }
    if (!Array.isArray(level.targets) || level.targets.length === 0) {
        errors.push('targets 必须是非空数组');
    }

    let bodyCount = 0;
    if (Array.isArray(level.blocks)) {
        level.blocks.forEach((b, i) => {
            if (validateBlock(b, i, errors)) bodyCount += 1;
        });
    }
    if (Array.isArray(level.targets)) {
        level.targets.forEach((t, i) => {
            if (validateTarget(t, i, errors)) bodyCount += 1;
        });
    }

    if (bodyCount > MAX_BODIES_PER_LEVEL) {
        errors.push(`刚体数量 ${bodyCount} 超过上限 ${MAX_BODIES_PER_LEVEL}`);
    }

    return { ok: errors.length === 0, errors, bodyCount };
}
