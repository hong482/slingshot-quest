/**
 * 本地存储实现（存储层）
 * 使用 sys.localStorage：微信小游戏与浏览器预览共用同一套 API，刷新/重启后数据仍在。
 */
import { sys } from 'cc';
import { STORAGE_KEY } from '../core/GameConfig';
import type { IProgressStorage } from './IProgressStorage';
import { createEmptyProgress, parseProgress, serializeProgress, type ProgressData } from './ProgressModel';

export class LocalProgressStorage implements IProgressStorage {
    load(): ProgressData {
        try {
            const raw = sys.localStorage.getItem(STORAGE_KEY);
            return parseProgress(raw);
        } catch (err) {
            console.warn('[ProgressStorage] 读取失败，使用默认存档', err);
            return createEmptyProgress();
        }
    }

    save(data: ProgressData): void {
        try {
            sys.localStorage.setItem(STORAGE_KEY, serializeProgress(data));
        } catch (err) {
            console.warn('[ProgressStorage] 写入失败', err);
        }
    }
}
