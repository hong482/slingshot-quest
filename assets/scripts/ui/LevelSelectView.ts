/**
 * 关卡选择界面：显示解锁状态、星级、最高分
 */
import { Color, Node } from 'cc';
import { Palette } from '../core/Theme';
import { createButton, createLabel, createNode, createStars, drawRoundRect } from '../core/UiFactory';
import type { LevelConfig } from '../level/LevelTypes';
import {
    bestScoreOf,
    isUnlocked,
    starsOf,
    totalStars,
    type ProgressData,
} from '../storage/ProgressModel';
import { buildBackground } from './BackgroundView';

export interface LevelSelectHandlers {
    onPlay: (levelId: number) => void;
    onToggleSound: () => void;
}

const CARD_WIDTH = 206;
const CARD_HEIGHT = 272;
const CARD_GAP = 18;
const CARD_Y = -34;

export function buildLevelSelect(
    parent: Node,
    levels: LevelConfig[],
    progress: ProgressData,
    handlers: LevelSelectHandlers,
): void {
    buildBackground(parent, true);

    createLabel(parent, '弹弓闯关', 58, 0, 282, {
        width: 600,
        height: 70,
        color: Palette.gold,
    });
    createLabel(parent, '拖拽弹弓蓄力，松手发射，击倒全部靶心即可通关', 22, 0, 238, {
        width: 900,
        height: 34,
        color: Palette.textDim,
    });

    const starTotal = totalStars(progress);
    createLabel(parent, `★ ${starTotal} / ${levels.length * 3}`, 26, 510, 288, {
        width: 220,
        height: 36,
        color: Palette.gold,
    });

    createButton(
        parent,
        `音效：${progress.soundOn ? '开' : '关'}`,
        150,
        48,
        -540,
        -306,
        Palette.buttonNeutral,
        handlers.onToggleSound,
        Palette.text,
        22,
    );

    createLabel(parent, '提示：星级只看剩余弹丸，剩余越多星越多', 20, 0, -306, {
        width: 760,
        height: 32,
        color: Palette.textDim,
    });

    const totalWidth = levels.length * CARD_WIDTH + (levels.length - 1) * CARD_GAP;
    const startX = -totalWidth / 2 + CARD_WIDTH / 2;

    levels.forEach((level, index) => {
        const prevId = index > 0 ? levels[index - 1].id : null;
        const unlocked = isUnlocked(progress, prevId);
        const stars = starsOf(progress, level.id);
        const best = bestScoreOf(progress, level.id);
        const card = createNode(
            parent,
            `LevelCard_${level.id}`,
            CARD_WIDTH,
            CARD_HEIGHT,
            startX + index * (CARD_WIDTH + CARD_GAP),
            CARD_Y,
        );

        drawRoundRect(
            card,
            CARD_WIDTH,
            CARD_HEIGHT,
            20,
            unlocked ? Palette.panelLight : Palette.panel,
            unlocked ? Palette.goldDim : new Color(46, 54, 68, 255),
        );

        createLabel(card, `第 ${level.id} 关`, 28, 0, 92, {
            width: CARD_WIDTH - 24,
            height: 38,
            color: unlocked ? Palette.text : Palette.textDim,
        });

        createLabel(card, level.name, 19, 0, 54, {
            width: CARD_WIDTH - 24,
            height: 30,
            color: unlocked ? Palette.textDim : new Color(110, 118, 132, 255),
        });

        createStars(card, unlocked ? stars : 0, 0, 4, 34, 44);

        createLabel(card, unlocked ? `最高分 ${best}` : '最高分 --', 18, 0, -48, {
            width: CARD_WIDTH - 24,
            height: 28,
            color: unlocked ? Palette.textDim : new Color(100, 108, 122, 255),
        });

        if (unlocked) {
            const playNode = createNode(card, 'Play', CARD_WIDTH - 40, 46, 0, -92);
            drawRoundRect(playNode, CARD_WIDTH - 40, 46, 14, Palette.buttonPrimary);
            createLabel(playNode, stars > 0 ? '再次挑战' : '开始挑战', 22, 0, 0, {
                width: CARD_WIDTH - 40,
                height: 46,
                color: Palette.black,
            });
            playNode.on(Node.EventType.TOUCH_END, () => handlers.onPlay(level.id));
        } else {
            const lockNode = createNode(card, 'Lock', CARD_WIDTH - 40, 46, 0, -92);
            drawRoundRect(lockNode, CARD_WIDTH - 40, 46, 14, new Color(48, 56, 70, 255));
            createLabel(lockNode, '通关上一关解锁', 18, 0, 0, {
                width: CARD_WIDTH - 40,
                height: 46,
                color: Palette.textDim,
            });
        }
    });
}
