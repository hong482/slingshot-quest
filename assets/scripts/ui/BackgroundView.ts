/**
 * 程序化背景：天空、远山、近山、地面（全部由 Graphics 绘制，不依赖图片素材）
 */
import { Graphics, Node } from 'cc';
import { DESIGN_HEIGHT, DESIGN_WIDTH, GROUND_Y } from '../core/GameConfig';
import { Palette } from '../core/Theme';
import { createNode } from '../core/UiFactory';

export function buildBackground(parent: Node, showGround = true): Node {
    const node = createNode(parent, 'Background', DESIGN_WIDTH, DESIGN_HEIGHT, 0, 0);
    const graphics = node.addComponent(Graphics);

    // 天空
    graphics.fillColor = Palette.skyTop;
    graphics.rect(-DESIGN_WIDTH / 2, -DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT);
    graphics.fill();
    graphics.fillColor = Palette.skyBottom;
    graphics.rect(-DESIGN_WIDTH / 2, GROUND_Y, DESIGN_WIDTH, 900);
    graphics.fill();

    // 月亮 / 光晕
    graphics.fillColor = Palette.hillFar;
    graphics.circle(420, 200, 90);
    graphics.fill();
    graphics.fillColor = Palette.hillNear;
    graphics.ellipse(-330, -60, 520, 300);
    graphics.fill();
    graphics.fillColor = Palette.hillFar;
    graphics.ellipse(330, -40, 460, 240);
    graphics.fill();

    if (showGround) {
        graphics.fillColor = Palette.ground;
        graphics.rect(-DESIGN_WIDTH, GROUND_Y - 260, DESIGN_WIDTH * 2, 260);
        graphics.fill();
        graphics.fillColor = Palette.groundEdge;
        graphics.rect(-DESIGN_WIDTH, GROUND_Y - 8, DESIGN_WIDTH * 2, 8);
        graphics.fill();
    }

    return node;
}
