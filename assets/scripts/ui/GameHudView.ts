/**
 * 游戏内 HUD：返回、关卡名、剩余弹丸、剩余目标、重玩
 */
import { Color, Label, Node } from 'cc';
import { Palette } from '../core/Theme';
import { createButton, createLabel, createNode, drawRoundRect } from '../core/UiFactory';
import type { LevelConfig } from '../level/LevelTypes';

export interface HudState {
    shotsLeft: number;
    targetsLeft: number;
    totalTargets: number;
}

export interface HudHandlers {
    onBack: () => void;
    onRestart: () => void;
}

export class GameHudView {
    readonly root: Node;
    private readonly shotsLabel: Label;
    private readonly targetsLabel: Label;

    constructor(parent: Node, level: LevelConfig, handlers: HudHandlers) {
        this.root = createNode(parent, 'Hud', 1280, 720, 0, 0);

        const bar = createNode(this.root, 'TopBar', 1280, 70, 0, 308);
        drawRoundRect(bar, 1280, 70, 0, new Color(10, 16, 26, 170));

        createButton(this.root, '‹ 关卡', 128, 46, -548, 300, Palette.buttonNeutral, handlers.onBack, Palette.text, 22);
        createLabel(this.root, level.name, 26, 0, 300, { width: 520, height: 40, color: Palette.text });

        this.shotsLabel = createLabel(this.root, '', 22, 320, 300, {
            width: 220,
            height: 34,
            color: Palette.gold,
        });
        this.targetsLabel = createLabel(this.root, '', 22, 500, 300, {
            width: 240,
            height: 34,
            color: Palette.text,
        });

        createButton(this.root, '重玩', 104, 42, 548, -300, Palette.buttonNeutral, handlers.onRestart, Palette.text, 20);

        createLabel(this.root, '按住弹丸向左拖动，松手发射', 18, -330, -300, {
            width: 460,
            height: 30,
            color: Palette.textDim,
        });
    }

    update(state: HudState): void {
        this.shotsLabel.string = `剩余弹丸 ${state.shotsLeft}`;
        this.targetsLabel.string = `剩余目标 ${state.targetsLeft}/${state.totalTargets}`;
    }

    destroy(): void {
        if (this.root.isValid) this.root.destroy();
    }
}
