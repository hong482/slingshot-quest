/**
 * 结算弹窗：星级、得分、重玩 / 下一关 / 返回列表
 */
import { BlockInputEvents, Color, Graphics, Node } from 'cc';
import { Palette } from '../core/Theme';
import { createButton, createLabel, createNode, createStars, drawRoundRect } from '../core/UiFactory';

export interface ResultViewData {
    cleared: boolean;
    stars: number;
    score: number;
    bestScore: number;
    isNewBest: boolean;
    hasNext: boolean;
}

export interface ResultViewHandlers {
    onReplay: () => void;
    onNext: () => void;
    onBack: () => void;
}

export class ResultDialogView {
    readonly root: Node;

    constructor(parent: Node, data: ResultViewData, handlers: ResultViewHandlers) {
        this.root = createNode(parent, 'ResultDialog', 1280, 720, 0, 0);
        this.root.addComponent(BlockInputEvents);

        const overlay = this.root.addComponent(Graphics);
        overlay.fillColor = Palette.overlay;
        overlay.rect(-640, -360, 1280, 720);
        overlay.fill();

        const panel = createNode(this.root, 'Panel', 620, 450, 0, 0);
        drawRoundRect(panel, 620, 450, 28, Palette.panel, Palette.goldDim, 2);

        createLabel(panel, data.cleared ? '通关！' : '闯关失败', 46, 0, 162, {
            width: 520,
            height: 60,
            color: data.cleared ? Palette.gold : Palette.buttonDanger,
        });

        createStars(panel, data.stars, 0, 96, 48, 62);

        createLabel(panel, `本局得分 ${data.score}`, 26, 0, 26, {
            width: 520,
            height: 36,
            color: Palette.text,
        });

        if (data.cleared) {
            createLabel(
                panel,
                data.isNewBest ? '新纪录！' : `历史最高分 ${data.bestScore}`,
                20,
                0,
                -14,
                { width: 520, height: 30, color: data.isNewBest ? Palette.gold : Palette.textDim },
            );
        } else {
            createLabel(panel, '没有剩余弹丸啦，再试一次吧', 20, 0, -14, {
                width: 520,
                height: 30,
                color: Palette.textDim,
            });
        }

        const buttons: { text: string; color: Color; onClick: () => void }[] = [];
        buttons.push({ text: '重玩', color: Palette.buttonNeutral, onClick: handlers.onReplay });
        if (data.cleared && data.hasNext) {
            buttons.push({ text: '下一关', color: Palette.buttonPrimary, onClick: handlers.onNext });
        }
        buttons.push({ text: '返回列表', color: Palette.buttonNeutral, onClick: handlers.onBack });

        const buttonWidth = 160;
        const gap = 24;
        const totalWidth = buttons.length * buttonWidth + (buttons.length - 1) * gap;
        buttons.forEach((item, index) => {
            const x = -totalWidth / 2 + buttonWidth / 2 + index * (buttonWidth + gap);
            createButton(
                panel,
                item.text,
                buttonWidth,
                52,
                x,
                -150,
                item.color,
                item.onClick,
                item.color === Palette.buttonPrimary ? Palette.black : Palette.text,
                24,
            );
        });

        if (data.cleared && !data.hasNext) {
            createLabel(panel, '已通关全部关卡，期待新关卡！', 18, 0, -196, {
                width: 520,
                height: 28,
                color: Palette.textDim,
            });
        }
    }

    destroy(): void {
        if (this.root.isValid) this.root.destroy();
    }
}
