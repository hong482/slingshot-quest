/**
 * 关卡仓库（关卡解析层）
 * 扫描 resources/levels 目录下全部 JSON，自动发现关卡 —— 新增关卡无需修改代码。
 */
import { JsonAsset, resources } from 'cc';
import type { LevelConfig } from './LevelTypes';
import { validateLevel } from './LevelValidator';

export class LevelRepository {
    private cache: LevelConfig[] | null = null;

    /** 加载全部关卡并按 id 升序排列 */
    async loadAll(): Promise<LevelConfig[]> {
        if (this.cache) return this.cache;

        const assets = await new Promise<JsonAsset[]>((resolve, reject) => {
            resources.loadDir('levels', JsonAsset, (err, list) => {
                if (err) reject(err);
                else resolve(list);
            });
        });

        const levels: LevelConfig[] = [];
        const problems: string[] = [];

        assets.forEach((asset) => {
            const result = validateLevel(asset.json);
            if (result.ok) {
                levels.push(asset.json as LevelConfig);
            } else {
                problems.push(`${asset.name}: ${result.errors.join('；')}`);
            }
        });

        levels.sort((a, b) => a.id - b.id);

        const duplicated = levels.filter((level, index) => index > 0 && levels[index - 1].id === level.id);
        if (duplicated.length > 0) {
            throw new Error(`关卡 id 重复: ${duplicated.map((l) => l.id).join(',')}`);
        }
        if (levels.length === 0) {
            throw new Error(`没有可用的关卡配置。${problems.join(' / ')}`);
        }
        if (problems.length > 0) {
            console.warn('[LevelRepository] 以下关卡被跳过：\n' + problems.join('\n'));
        }

        this.cache = levels;
        return levels;
    }

    clearCache(): void {
        this.cache = null;
    }
}
