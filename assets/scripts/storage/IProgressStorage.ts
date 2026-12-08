/**
 * 存储层接口（业务层只依赖该接口，方便后续替换为云开发 / 远端存储）
 */
import type { ProgressData } from './ProgressModel';

export interface IProgressStorage {
    load(): ProgressData;
    save(data: ProgressData): void;
}
