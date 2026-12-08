/**
 * 存档数据模型（存储层，纯函数，无引擎依赖）
 * 负责：序列化 / 反序列化、字段容错、解锁判定、成绩只升不降。
 */

export const PROGRESS_VERSION = 1;

export interface LevelRecord {
    /** 0~3 星 */
    stars: number;
    /** 历史最高分 */
    bestScore: number;
}

export interface ProgressData {
    version: number;
    /** key 为关卡 id 的字符串形式 */
    records: Record<string, LevelRecord>;
    /** 音效开关 */
    soundOn: boolean;
}

export function createEmptyProgress(): ProgressData {
    return { version: PROGRESS_VERSION, records: {}, soundOn: true };
}

function normalizeRecord(raw: unknown): LevelRecord | null {
    if (typeof raw !== 'object' || raw === null) return null;
    const obj = raw as { stars?: unknown; bestScore?: unknown };
    const stars = typeof obj.stars === 'number' && Number.isFinite(obj.stars) ? obj.stars : 0;
    const bestScore = typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore) ? obj.bestScore : 0;
    return {
        stars: Math.min(3, Math.max(0, Math.floor(stars))),
        bestScore: Math.max(0, Math.floor(bestScore)),
    };
}

/**
 * 解析本地存档。
 * 任何异常（空值、非法 JSON、字段类型错误）都回退为安全默认值，保证游戏可继续玩。
 */
export function parseProgress(raw: string | null | undefined): ProgressData {
    if (!raw) return createEmptyProgress();
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return createEmptyProgress();
    }
    if (typeof parsed !== 'object' || parsed === null) return createEmptyProgress();

    const obj = parsed as Partial<ProgressData>;
    const data = createEmptyProgress();
    if (typeof obj.soundOn === 'boolean') data.soundOn = obj.soundOn;

    if (obj.records && typeof obj.records === 'object') {
        Object.keys(obj.records).forEach((key) => {
            if (!/^\d+$/.test(key)) return;
            const record = normalizeRecord((obj.records as Record<string, unknown>)[key]);
            if (record) data.records[key] = record;
        });
    }
    return data;
}

export function serializeProgress(data: ProgressData): string {
    return JSON.stringify({
        version: PROGRESS_VERSION,
        soundOn: data.soundOn,
        records: data.records,
    });
}

export function getRecord(data: ProgressData, levelId: number): LevelRecord | null {
    return data.records[String(levelId)] ?? null;
}

export function bestScoreOf(data: ProgressData, levelId: number): number {
    return getRecord(data, levelId)?.bestScore ?? 0;
}

export function starsOf(data: ProgressData, levelId: number): number {
    return getRecord(data, levelId)?.stars ?? 0;
}

/**
 * 写入一关成绩，返回新对象（不修改入参）。
 * 星级与最高分都只升不降；通关才写入。
 */
export function applyResult(
    data: ProgressData,
    levelId: number,
    stars: number,
    score: number,
): { data: ProgressData; improved: boolean } {
    const key = String(levelId);
    const old = data.records[key];
    const nextStars = Math.min(3, Math.max(0, Math.floor(stars)));
    const nextScore = Math.max(0, Math.floor(score));

    const merged: LevelRecord = {
        stars: Math.max(old?.stars ?? 0, nextStars),
        bestScore: Math.max(old?.bestScore ?? 0, nextScore),
    };
    const improved = !old || merged.stars > old.stars || merged.bestScore > old.bestScore;

    return {
        data: {
            version: PROGRESS_VERSION,
            soundOn: data.soundOn,
            records: { ...data.records, [key]: merged },
        },
        improved,
    };
}

/** 第一关默认解锁；其余关卡需要上一关至少一星（通关） */
export function isUnlocked(data: ProgressData, prevLevelId: number | null): boolean {
    if (prevLevelId === null) return true;
    const prev = getRecord(data, prevLevelId);
    return !!prev && prev.stars >= 1;
}

/** 已获得的总星数 */
export function totalStars(data: ProgressData): number {
    return Object.keys(data.records).reduce((sum, key) => sum + (data.records[key]?.stars ?? 0), 0);
}

/** 已通关的关卡数（至少一星） */
export function clearedCount(data: ProgressData): number {
    return Object.keys(data.records).filter((key) => (data.records[key]?.stars ?? 0) >= 1).length;
}
