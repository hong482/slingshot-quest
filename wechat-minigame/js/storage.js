/**
 * 本地存档（微信小游戏 Storage）：字段容错、成绩只升不降、解锁推导。
 * 存储 key 与原 Cocos 版一致。
 */
const C = require('./config');

const VERSION = 1;

function emptyProgress() {
    return { version: VERSION, records: {}, soundOn: true, musicOn: true };
}

function normalizeRecord(raw) {
    if (typeof raw !== 'object' || raw === null) return null;
    const stars = typeof raw.stars === 'number' && isFinite(raw.stars) ? raw.stars : 0;
    const bestScore = typeof raw.bestScore === 'number' && isFinite(raw.bestScore) ? raw.bestScore : 0;
    return {
        stars: Math.min(3, Math.max(0, Math.floor(stars))),
        bestScore: Math.max(0, Math.floor(bestScore))
    };
}

function parseProgress(raw) {
    if (!raw) return emptyProgress();
    let parsed;
    try {
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (err) {
        return emptyProgress();
    }
    if (typeof parsed !== 'object' || parsed === null) return emptyProgress();

    const data = emptyProgress();
    if (typeof parsed.soundOn === 'boolean') data.soundOn = parsed.soundOn;
    if (typeof parsed.musicOn === 'boolean') data.musicOn = parsed.musicOn;

    if (parsed.records && typeof parsed.records === 'object') {
        Object.keys(parsed.records).forEach((key) => {
            if (!/^\d+$/.test(key)) return;
            const record = normalizeRecord(parsed.records[key]);
            if (record) data.records[key] = record;
        });
    }
    return data;
}

function serializeProgress(data) {
    return JSON.stringify({
        version: VERSION,
        soundOn: data.soundOn,
        musicOn: data.musicOn,
        records: data.records
    });
}

function load() {
    try {
        const raw = wx.getStorageSync(C.STORAGE_KEY);
        return parseProgress(raw);
    } catch (err) {
        return emptyProgress();
    }
}

function save(data) {
    try {
        wx.setStorageSync(C.STORAGE_KEY, serializeProgress(data));
    } catch (err) {
        // 存储失败不影响游戏继续
    }
}

function getRecord(data, levelId) {
    return data.records[String(levelId)] || null;
}

function starsOf(data, levelId) {
    const record = getRecord(data, levelId);
    return record ? record.stars : 0;
}

function bestScoreOf(data, levelId) {
    const record = getRecord(data, levelId);
    return record ? record.bestScore : 0;
}

function applyResult(data, levelId, stars, score) {
    const key = String(levelId);
    const old = data.records[key];
    const nextStars = Math.min(3, Math.max(0, Math.floor(stars)));
    const nextScore = Math.max(0, Math.floor(score));
    const merged = {
        stars: Math.max(old ? old.stars : 0, nextStars),
        bestScore: Math.max(old ? old.bestScore : 0, nextScore)
    };
    const records = {};
    Object.keys(data.records).forEach((k) => { records[k] = data.records[k]; });
    records[key] = merged;
    return {
        data: {
            version: VERSION,
            soundOn: data.soundOn,
            musicOn: data.musicOn,
            records
        },
        improved: !old || merged.stars > old.stars || merged.bestScore > old.bestScore
    };
}

/** 第一关默认解锁；其余关卡需要上一关至少一星 */
function isUnlocked(data, prevLevelId) {
    if (prevLevelId === null) return true;
    const prev = getRecord(data, prevLevelId);
    return !!prev && prev.stars >= 1;
}

function totalStars(data) {
    return Object.keys(data.records).reduce((sum, key) => sum + (data.records[key].stars || 0), 0);
}

module.exports = {
    emptyProgress,
    parseProgress,
    serializeProgress,
    load,
    save,
    getRecord,
    starsOf,
    bestScoreOf,
    applyResult,
    isUnlocked,
    totalStars
};
