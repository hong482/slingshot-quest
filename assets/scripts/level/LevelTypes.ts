/**
 * 关卡配置的数据结构定义（关卡解析层）
 * 关卡由 JSON 驱动，新增关卡只需要在 resources/levels 下新增 json 文件，无需改代码。
 */

export type BlockMaterial = 'wood' | 'stone';

/** 场景中的方块（静态地面除外），动态刚体 */
export interface LevelBlock {
    kind: 'box';
    /** 中心点坐标（Canvas 中心为原点） */
    x: number;
    y: number;
    /** 宽高 */
    w: number;
    h: number;
    /** 旋转角度（度），默认 0 */
    angle?: number;
    /** 材质，决定颜色与手感，默认 wood */
    material?: BlockMaterial;
}

/** 目标物，圆形刚体，被击倒 / 摧毁即算消灭 */
export interface LevelTarget {
    x: number;
    y: number;
    /** 半径 */
    r: number;
}

/** 星级阈值：剩余弹丸数 >= three 得三星，>= two 得两星，否则一星 */
export interface LevelStarThresholds {
    three: number;
    two: number;
}

export interface LevelConfig {
    /** 关卡唯一 id，必须为正整数且全局唯一 */
    id: number;
    /** 显示名称 */
    name: string;
    /** 本关可发射弹丸数量 */
    shots: number;
    /** 星级阈值 */
    starThresholds: LevelStarThresholds;
    /** 方块列表 */
    blocks: LevelBlock[];
    /** 目标列表 */
    targets: LevelTarget[];
}
