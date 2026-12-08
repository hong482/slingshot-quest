/**
 * 星级与评分规则（纯函数，无引擎依赖）
 */
import type { LevelStarThresholds } from '../level/LevelTypes';

/** 每击倒一个目标的基础分 */
export const SCORE_PER_TARGET = 100;
/** 每剩余一颗弹丸的奖励分 */
export const SCORE_PER_LEFT_SHOT = 50;
/** 通关奖励分 */
export const SCORE_CLEAR_BONUS = 200;

/**
 * 根据剩余弹丸数判定星级。
 * 规则：剩余 >= three 三星；剩余 >= two 两星；否则一星。
 */
export function computeStars(remainingShots: number, thresholds: LevelStarThresholds): number {
    const left = Math.max(0, Math.floor(remainingShots));
    if (left >= thresholds.three) return 3;
    if (left >= thresholds.two) return 2;
    return 1;
}

export interface ScoreInput {
    /** 已击倒的目标数 */
    targetsDown: number;
    /** 通关时剩余弹丸数 */
    remainingShots: number;
    /** 是否通关 */
    cleared: boolean;
}

export function computeScore(input: ScoreInput): number {
    const targets = Math.max(0, input.targetsDown);
    const left = Math.max(0, input.remainingShots);
    const clearBonus = input.cleared ? SCORE_CLEAR_BONUS : 0;
    return targets * SCORE_PER_TARGET + left * SCORE_PER_LEFT_SHOT + clearBonus;
}

/** 本关理论最高分（全部目标击倒 + 通关后最多可剩余的弹丸） */
export function maxScore(totalTargets: number, totalShots: number): number {
    // 通关至少消耗 1 发，因此最多能保留 totalShots - 1 发
    const maxLeft = Math.max(0, totalShots - 1);
    return totalTargets * SCORE_PER_TARGET + maxLeft * SCORE_PER_LEFT_SHOT + SCORE_CLEAR_BONUS;
}
