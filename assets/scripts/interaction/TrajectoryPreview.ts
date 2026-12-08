/**
 * 交互层：拖拽时的虚线轨迹预览
 * 预测算法复用 game/TrajectoryMath，与真实物理使用同一重力。
 */
import { Color, Graphics, Node, UITransform, Vec2 } from 'cc';
import { GRAVITY_Y, GROUND_Y } from '../core/GameConfig';
import { simulateTrajectory } from '../game/TrajectoryMath';

export class TrajectoryPreview {
    private readonly node: Node;
    private readonly graphics: Graphics;

    constructor(parent: Node) {
        this.node = new Node('TrajectoryPreview');
        this.node.addComponent(UITransform).setContentSize(1600, 900);
        this.graphics = this.node.addComponent(Graphics);
        parent.addChild(this.node);
        this.node.active = false;
    }

    show(start: Vec2, velocity: Vec2): void {
        const points = simulateTrajectory({
            start: { x: start.x, y: start.y },
            velocity: { x: velocity.x, y: velocity.y },
            gravityY: GRAVITY_Y,
            groundY: GROUND_Y,
        });

        this.graphics.clear();
        this.node.active = points.length > 0;

        points.forEach((point, index) => {
            const radius = Math.max(2, 5 - index * 0.06);
            const alpha = Math.max(70, 230 - index * 4);
            this.graphics.fillColor = new Color(255, 255, 255, alpha);
            this.graphics.circle(point.x, point.y, radius);
            this.graphics.fill();
        });
    }

    hide(): void {
        this.graphics.clear();
        this.node.active = false;
    }

    destroy(): void {
        if (this.node.isValid) this.node.destroy();
    }
}
