/**
 * 关卡数据：与原 Cocos 工程 assets/resources/levels 下的 5 个 JSON 完全一致。
 */
module.exports = [
    {
        id: 1,
        name: '试射场',
        theme: 'night',
        wind: 0,
        shots: 4,
        birds: { normal: 4 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 60, y: -180, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 180, y: -180, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 120, y: -70, w: 200, h: 20, material: 'wood' }
        ],
        targets: [
            { x: 90, y: -40, r: 20 },
            { x: 150, y: -40, r: 20 }
        ]
    },
    {
        id: 2,
        name: '双塔工事',
        theme: 'dusk',
        wind: 35,
        shots: 6,
        birds: { normal: 4, split: 1, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 180, y: -270, w: 260, h: 20, material: 'stone' },
            { kind: 'box', x: 90, y: -160, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 270, y: -160, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 180, y: -51, w: 200, h: 18, material: 'wood' }
        ],
        targets: [
            { x: 120, y: -24, r: 18, move: { amp: 16, speed: 1.2, phase: 0 } },
            { x: 180, y: -24, r: 18 },
            { x: 240, y: -24, r: 18 },
            { x: 75, y: -242, r: 18, type: 'helmet' }
        ]
    },
    {
        id: 3,
        name: '吊桥危局',
        theme: 'night',
        wind: -55,
        shots: 5,
        birds: { normal: 3, split: 1, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 20, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 420, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 220, y: -111, w: 440, h: 18, material: 'wood' },
            { kind: 'box', x: -80, y: -258, w: 44, h: 44, material: 'wood' },
            { kind: 'box', x: 520, y: -258, w: 44, h: 44, material: 'wood' }
        ],
        targets: [
            { x: 160, y: -84, r: 18, type: 'helmet' },
            { x: 220, y: -84, r: 18, move: { amp: 26, speed: 1.1, phase: 0.8 } },
            { x: 280, y: -84, r: 18 }
        ]
    },
    {
        id: 4,
        name: '石堡攻坚',
        theme: 'dawn',
        wind: 45,
        shots: 7,
        birds: { normal: 4, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 250, y: -268, w: 360, h: 24, material: 'stone' },
            { kind: 'box', x: 150, y: -176, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 350, y: -176, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 250, y: -87, w: 300, h: 18, material: 'wood' },
            { kind: 'box', x: 205, y: -216, w: 24, h: 80, material: 'wood' },
            { kind: 'box', x: 295, y: -216, w: 24, h: 80, material: 'wood' }
        ],
        targets: [
            { x: 180, y: -60, r: 18, move: { amp: 22, speed: 1.3, phase: 0 } },
            { x: 250, y: -60, r: 18 },
            { x: 320, y: -60, r: 18, move: { amp: 22, speed: 1.3, phase: 1.6 } },
            { x: 100, y: -238, r: 18 },
            { x: 40, y: -262, r: 18, type: 'helmet' }
        ]
    },
    {
        id: 5,
        name: '金字塔',
        theme: 'purple',
        wind: -60,
        shots: 8,
        birds: { normal: 5, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 128, y: -256, w: 64, h: 48, material: 'stone' },
            { kind: 'box', x: 192, y: -256, w: 64, h: 48, material: 'wood' },
            { kind: 'box', x: 256, y: -256, w: 64, h: 48, material: 'wood' },
            { kind: 'box', x: 320, y: -256, w: 64, h: 48, material: 'stone' },
            { kind: 'box', x: 160, y: -208, w: 64, h: 48, material: 'wood' },
            { kind: 'box', x: 224, y: -208, w: 64, h: 48, material: 'stone' },
            { kind: 'box', x: 288, y: -208, w: 64, h: 48, material: 'wood' }
        ],
        targets: [
            { x: 160, y: -167, r: 17 },
            { x: 224, y: -167, r: 17, type: 'king' },
            { x: 288, y: -167, r: 17 },
            { x: -60, y: -263, r: 17, type: 'helmet' },
            { x: 0, y: -263, r: 17 },
            { x: 60, y: -263, r: 17 }
        ]
    },
    {
        id: 6,
        name: '高地哨塔',
        theme: 'night',
        wind: 50,
        shots: 6,
        birds: { normal: 3, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: -100, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 100, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 0, y: -111, w: 240, h: 18, material: 'wood' },
            { kind: 'box', x: 250, y: -258, w: 44, h: 44, material: 'wood' }
        ],
        targets: [
            { x: -60, y: -84, r: 18 },
            { x: 0, y: -84, r: 18, move: { amp: 20, speed: 1.4, phase: 0 } },
            { x: 60, y: -84, r: 18 },
            { x: 180, y: -262, r: 18, type: 'helmet' }
        ]
    },
    {
        id: 7,
        name: '风车磨坊',
        theme: 'dusk',
        wind: -65,
        shots: 6,
        birds: { normal: 4, split: 1, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 150, y: -270, w: 300, h: 20, material: 'stone' },
            { kind: 'box', x: 60, y: -160, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 240, y: -160, w: 26, h: 200, material: 'wood' },
            { kind: 'box', x: 150, y: -51, w: 220, h: 18, material: 'wood' },
            { kind: 'box', x: -180, y: -258, w: 44, h: 44, material: 'wood' }
        ],
        targets: [
            { x: 100, y: -24, r: 18 },
            { x: 150, y: -24, r: 18, move: { amp: 18, speed: 1.2, phase: 0.6 } },
            { x: 200, y: -24, r: 18 },
            { x: -250, y: -262, r: 18, type: 'helmet' }
        ]
    },
    {
        id: 8,
        name: '双子烽火',
        theme: 'dawn',
        wind: 55,
        shots: 7,
        birds: { normal: 4, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: -300, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: -180, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: -240, y: -111, w: 140, h: 18, material: 'wood' },
            { kind: 'box', x: 180, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: 300, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: 240, y: -111, w: 140, h: 18, material: 'wood' }
        ],
        targets: [
            { x: -270, y: -84, r: 18 },
            { x: -210, y: -84, r: 18, move: { amp: 16, speed: 1.5, phase: 0 } },
            { x: 210, y: -84, r: 18, move: { amp: 16, speed: 1.5, phase: 1.5 } },
            { x: 270, y: -84, r: 18 },
            { x: 0, y: -262, r: 18, type: 'king' }
        ]
    },
    {
        id: 9,
        name: '悬空栈道',
        theme: 'purple',
        wind: -70,
        shots: 7,
        birds: { normal: 4, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: -60, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 380, y: -200, w: 28, h: 160, material: 'stone' },
            { kind: 'box', x: 160, y: -111, w: 460, h: 18, material: 'wood' },
            { kind: 'box', x: -250, y: -258, w: 44, h: 44, material: 'wood' }
        ],
        targets: [
            { x: 0, y: -84, r: 17, type: 'helmet' },
            { x: 80, y: -84, r: 17, move: { amp: 18, speed: 1.5, phase: 0 } },
            { x: 160, y: -84, r: 17, type: 'king' },
            { x: 240, y: -84, r: 17, move: { amp: 18, speed: 1.3, phase: 1.5 } },
            { x: 320, y: -84, r: 17 },
            { x: -320, y: -262, r: 17 }
        ]
    },
    {
        id: 10,
        name: '终极堡垒',
        theme: 'night',
        wind: 75,
        shots: 8,
        birds: { normal: 5, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 150, y: -270, w: 360, h: 20, material: 'stone' },
            { kind: 'box', x: 20, y: -160, w: 28, h: 200, material: 'stone' },
            { kind: 'box', x: 280, y: -160, w: 28, h: 200, material: 'stone' },
            { kind: 'box', x: 150, y: -51, w: 300, h: 18, material: 'wood' },
            { kind: 'box', x: 100, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 200, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 150, y: 26, w: 160, h: 16, material: 'wood' },
            { kind: 'box', x: -250, y: -258, w: 44, h: 44, material: 'wood' }
        ],
        targets: [
            { x: 60, y: -24, r: 18 },
            { x: 240, y: -24, r: 18 },
            { x: 150, y: 50, r: 16, gold: true },
            { x: -150, y: -262, r: 18, type: 'helmet' }
        ]
    },
    {
        id: 11,
        name: '熔岩吊桥',
        theme: 'dusk',
        wind: -80,
        shots: 8,
        birds: { normal: 5, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 0, y: -270, w: 200, h: 20, material: 'stone' },
            { kind: 'box', x: -70, y: -160, w: 24, h: 200, material: 'wood' },
            { kind: 'box', x: 70, y: -160, w: 24, h: 200, material: 'wood' },
            { kind: 'box', x: 0, y: -51, w: 220, h: 18, material: 'wood' }
        ],
        targets: [
            { x: -50, y: -24, r: 17 },
            { x: 0, y: -24, r: 17, move: { amp: 18, speed: 1.6, phase: 0 } },
            { x: 50, y: -24, r: 17 },
            { x: -260, y: -262, r: 18, type: 'helmet' },
            { x: 260, y: -262, r: 18 }
        ]
    },
    {
        id: 12,
        name: '四柱祭坛',
        theme: 'purple',
        wind: 85,
        shots: 8,
        birds: { normal: 5, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 0, y: -270, w: 420, h: 20, material: 'stone' },
            { kind: 'box', x: -150, y: -160, w: 24, h: 200, material: 'stone' },
            { kind: 'box', x: -50, y: -160, w: 24, h: 200, material: 'stone' },
            { kind: 'box', x: 50, y: -160, w: 24, h: 200, material: 'stone' },
            { kind: 'box', x: 150, y: -160, w: 24, h: 200, material: 'stone' },
            { kind: 'box', x: 0, y: -51, w: 380, h: 18, material: 'wood' },
            { kind: 'box', x: -60, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 60, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 0, y: 26, w: 160, h: 16, material: 'wood' }
        ],
        targets: [
            { x: -120, y: -25, r: 17 },
            { x: -30, y: -25, r: 17, type: 'helmet' },
            { x: 90, y: -25, r: 17 },
            { x: 170, y: -25, r: 17 },
            { x: 0, y: 50, r: 16, type: 'king' }
        ]
    },
    {
        id: 13,
        name: '风车回廊',
        theme: 'night',
        wind: -90,
        shots: 9,
        birds: { normal: 6, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: -260, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: -140, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: -200, y: -111, w: 150, h: 18, material: 'wood' },
            { kind: 'box', x: 140, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: 260, y: -200, w: 26, h: 160, material: 'stone' },
            { kind: 'box', x: 200, y: -111, w: 150, h: 18, material: 'wood' },
            { kind: 'box', x: 0, y: -270, w: 140, h: 20, material: 'stone' }
        ],
        targets: [
            { x: -230, y: -84, r: 17, type: 'helmet' },
            { x: -170, y: -84, r: 17 },
            { x: 170, y: -84, r: 17 },
            { x: 230, y: -84, r: 17, move: { amp: 14, speed: 1.4, phase: 0.5 } },
            { x: 0, y: -242, r: 18, type: 'king' }
        ]
    },
    {
        id: 14,
        name: '叠塔迷阵',
        theme: 'dawn',
        wind: 95,
        shots: 9,
        birds: { normal: 6, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 0, y: -270, w: 320, h: 20, material: 'stone' },
            { kind: 'box', x: -120, y: -160, w: 26, h: 200, material: 'stone' },
            { kind: 'box', x: 120, y: -160, w: 26, h: 200, material: 'stone' },
            { kind: 'box', x: 0, y: -51, w: 300, h: 18, material: 'wood' },
            { kind: 'box', x: -80, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 80, y: -12, w: 22, h: 60, material: 'wood' },
            { kind: 'box', x: 0, y: 26, w: 180, h: 16, material: 'wood' },
            { kind: 'box', x: -50, y: 49, w: 18, h: 30, material: 'wood' },
            { kind: 'box', x: 50, y: 49, w: 18, h: 30, material: 'wood' },
            { kind: 'box', x: 0, y: 71, w: 140, h: 14, material: 'wood' }
        ],
        targets: [
            { x: -120, y: -25, r: 17, type: 'helmet' },
            { x: 120, y: -25, r: 17 },
            { x: -50, y: 50, r: 16 },
            { x: 50, y: 50, r: 16 },
            { x: 0, y: 94, r: 16, type: 'king' }
        ]
    },
    {
        id: 15,
        name: '猪王城堡',
        theme: 'purple',
        wind: -100,
        shots: 10,
        birds: { normal: 7, split: 2, bomb: 1 },
        starThresholds: { three: 2, two: 1 },
        blocks: [
            { kind: 'box', x: 0, y: -270, w: 520, h: 20, material: 'stone' },
            { kind: 'box', x: -220, y: -160, w: 28, h: 200, material: 'stone' },
            { kind: 'box', x: 220, y: -160, w: 28, h: 200, material: 'stone' },
            { kind: 'box', x: 0, y: -51, w: 480, h: 18, material: 'wood' },
            { kind: 'box', x: -90, y: -12, w: 24, h: 60, material: 'wood' },
            { kind: 'box', x: 90, y: -12, w: 24, h: 60, material: 'wood' },
            { kind: 'box', x: 0, y: 26, w: 240, h: 16, material: 'wood' },
            { kind: 'box', x: -60, y: 49, w: 20, h: 30, material: 'wood' },
            { kind: 'box', x: 60, y: 49, w: 20, h: 30, material: 'wood' },
            { kind: 'box', x: 0, y: 71, w: 140, h: 14, material: 'wood' }
        ],
        targets: [
            { x: -180, y: -25, r: 18 },
            { x: 0, y: -25, r: 18, type: 'helmet' },
            { x: 180, y: -25, r: 18 },
            { x: -60, y: 50, r: 16 },
            { x: 60, y: 50, r: 16 },
            { x: 0, y: 94, r: 16, type: 'king' },
            { x: -380, y: -262, r: 18 },
            { x: 380, y: -262, r: 18 }
        ]
    }
];
