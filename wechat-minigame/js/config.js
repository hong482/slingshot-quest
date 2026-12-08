/**
 * 全局常量与配色（与 Cocos 版保持一致）
 * 坐标约定：屏幕中心为 (0, 0)，设计分辨率 1280 x 720，y 轴向上。
 */
module.exports = {
    DESIGN_WIDTH: 1280,
    DESIGN_HEIGHT: 720,

    GROUND_Y: -280,
    SLING_ANCHOR: { x: -470, y: -110 },

    MAX_DRAG_LENGTH: 130,
    MIN_DRAG_LENGTH: 18,
    MAX_LAUNCH_SPEED: 1200,
    /** 手指按下的有效范围（距挂点） */
    GRAB_RADIUS: 190,

    GRAVITY_Y: -750,
    PROJECTILE_RADIUS: 14,

    /** 鸟种配置：伤害、碰撞半径、限用效果参数 */
    BIRDS: {
        normal: {
            name: '普通鸟',
            image: 'images/bird-normal.png',
            damage: 1,
            radius: 14,
            limit: 99
        },
        split: {
            name: '分身鸟',
            image: 'images/bird-split.png',
            damage: 1,
            radius: 12,
            limit: 2,
            splitCount: 3,
            splitSpread: 0.24
        },
        bomb: {
            name: '爆破鸟',
            image: 'images/bird-bomb.png',
            damage: 2,
            radius: 15,
            limit: 1,
            blastRadius: 120
        }
    },

    /** 猪的耐久与分值 */
    PIGS: {
        normal: { hp: 1, bonus: 0, image: 'images/pig-normal.png' },
        helmet: { hp: 2, bonus: 50, image: 'images/pig-helmet.png' },
        king: { hp: 3, bonus: 150, image: 'images/pig-king.png' }
    },

    PROJECTILE_REST_SPEED: 25,
    PROJECTILE_REST_TIME: 1.2,
    TARGET_HIT_SPEED: 260,

    WIN_DELAY: 0.9,
    LOSE_DELAY: 2.4,

    STORAGE_KEY: 'slingshot_quest_progress_v1',

    CARD_WIDTH: 208,
    CARD_HEIGHT: 196,
    CARD_GAP: 18,
    CARD_Y: -34,

    COLORS: {
        skyTop: '#162135',
        skyBottom: '#294060',
        hillFar: '#203a4e',
        hillNear: '#1c4e4e',
        ground: '#3a6042',
        groundEdge: '#26442e',
        slingWood: '#7a4e2e',
        slingBand: '#d66a4a',
        wood: '#b07c48',
        woodEdge: '#78502c',
        stone: '#7e8ca0',
        stoneEdge: '#546072',
        targetOuter: '#e4572e',
        targetMid: '#f5f0e6',
        targetInner: '#e4572e',
        projectile: '#2a303c',
        projectileShine: '#78c8ff',
        panel: 'rgba(18,27,41,0.94)',
        panelLight: '#1e2b3f',
        gold: '#f2b138',
        goldDim: '#605846',
        text: '#f0f4fa',
        textDim: '#96a5b9',
        buttonPrimary: '#f2b138',
        buttonNeutral: '#46546a',
        buttonDanger: '#c45252',
        overlay: 'rgba(4,8,14,0.75)',
        black: '#141820',
        white: '#ffffff'
    },

    /** 每个关卡可选的夜空主题（动态背景按主题换色） */
    THEMES: {
        night: {
            top: '#162135', bottom: '#294060', moon: '#223c52',
            halo: 'rgba(150,200,255,0.07)', hillFar: '#203a4e', hillNear: '#1c4e4e',
            starAlpha: 0.9, firefly: 'rgba(255,236,160,'
        },
        dusk: {
            top: '#2a1c3a', bottom: '#6a4149', moon: '#5a3b4e',
            halo: 'rgba(255,180,140,0.08)', hillFar: '#3a2a3e', hillNear: '#2e3f46',
            starAlpha: 0.5, firefly: 'rgba(255,210,150,'
        },
        dawn: {
            top: '#1f2b46', bottom: '#6b5560', moon: '#4a4358',
            halo: 'rgba(255,200,170,0.09)', hillFar: '#2f3a4c', hillNear: '#2b4a4a',
            starAlpha: 0.4, firefly: 'rgba(200,235,255,'
        },
        purple: {
            top: '#1b1633', bottom: '#3d2b55', moon: '#332a4a',
            halo: 'rgba(190,150,255,0.08)', hillFar: '#2a2445', hillNear: '#233a4a',
            starAlpha: 0.95, firefly: 'rgba(220,190,255,'
        }
    }
};
