/**
 * 全局玩法参数（纯数据，不依赖引擎，方便被单元测试直接引用）
 * 坐标约定：Canvas 中心为 (0, 0)，设计分辨率 1280 x 720
 */

/** 设计分辨率 */
export const DESIGN_WIDTH = 1280;
export const DESIGN_HEIGHT = 720;

/** 地面顶部所在的 y 坐标 */
export const GROUND_Y = -280;

/** 弹弓挂点（弹丸待发射位置） */
export const SLING_ANCHOR = { x: -470, y: -110 };

/** 拖拽最大有效长度（像素），超过后速度按上限计算 */
export const MAX_DRAG_LENGTH = 130;
/** 小于该拖拽长度视为误触，不消耗弹丸 */
export const MIN_DRAG_LENGTH = 18;

/**
 * 像素/米换算比例。
 * Cocos 2D 物理内部使用「米」，位置按 32 像素 = 1 米 换算；
 * 而 RigidBody2D.linearVelocity 直接对应 Box2D 的米/秒，因此设置/读取速度时需要乘除该系数。
 */
export const PIXELS_PER_METER = 32;

/** 弹丸最大初速度（像素/秒） */
export const MAX_LAUNCH_SPEED = 1200;

/** 2D 物理重力加速度（像素/秒²，方向向下，由 PhysicsSystem2D 内部换算为米） */
export const GRAVITY_Y = -750;

/** 弹丸半径 */
export const PROJECTILE_RADIUS = 14;

/** 目标被非弹丸物体撞倒所需的最小相对撞击速度（像素/秒） */
export const TARGET_HIT_SPEED = 260;

/** 单关刚体数量上限 */
export const MAX_BODIES_PER_LEVEL = 40;

/** 本地存储 key（存储层唯一入口） */
export const STORAGE_KEY = 'slingshot_quest_progress_v1';

/** 判定弹丸静止的线速度阈值 */
export const PROJECTILE_REST_SPEED = 25;
/** 弹丸静止多久后回收（秒） */
export const PROJECTILE_REST_TIME = 1.2;

/** 通关后延迟多少秒弹出结算，给连锁反应留时间 */
export const WIN_DELAY = 0.9;
/** 弹丸用尽后延迟多少秒判定失败 */
export const LOSE_DELAY = 2.4;
