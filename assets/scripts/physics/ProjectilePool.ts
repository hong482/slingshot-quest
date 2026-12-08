/**
 * 物理层：弹丸对象池
 * 复用节点与渲染组件，只重建物理相关组件，避免反复实例化带来的卡顿。
 */
import {
    CircleCollider2D,
    Color,
    ERigidBody2DType,
    Graphics,
    Layers,
    Node,
    RigidBody2D,
    UITransform,
    Vec2,
} from 'cc';
import { PROJECTILE_RADIUS } from '../core/GameConfig';
import { Palette } from '../core/Theme';

export class ProjectilePool {
    private readonly freeNodes: Node[] = [];
    private readonly allNodes: Set<Node> = new Set();

    constructor(private readonly parent: Node, private readonly limit = 8) {}

    /** 取出一颗弹丸并放到指定位置（此时还没有速度） */
    acquire(position: Vec2): Node {
        let node = this.freeNodes.pop();
        if (!node) {
            node = this.createNode();
        }

        node.active = true;
        node.setPosition(position.x, position.y, 0);
        node.angle = 0;

        const body = node.addComponent(RigidBody2D);
        body.type = ERigidBody2DType.Dynamic;
        body.gravityScale = 1;
        body.allowSleep = true;
        body.linearDamping = 0.05;
        body.angularDamping = 0.2;
        body.enabledContactListener = false;

        const collider = node.addComponent(CircleCollider2D);
        collider.radius = PROJECTILE_RADIUS;
        collider.density = 6;
        collider.friction = 0.4;
        collider.restitution = 0.15;
        collider.apply();

        return node;
    }

    /** 回收弹丸：移除物理组件并隐藏节点（必须在物理步之外调用） */
    release(node: Node): void {
        const collider = node.getComponent(CircleCollider2D);
        if (collider) node.removeComponent(CircleCollider2D);
        const body = node.getComponent(RigidBody2D);
        if (body) node.removeComponent(RigidBody2D);

        node.active = false;
        if (this.freeNodes.length < this.limit) {
            this.freeNodes.push(node);
        } else {
            this.allNodes.delete(node);
            node.destroy();
        }
    }

    destroyAll(): void {
        this.allNodes.forEach((node) => {
            if (node.isValid) node.destroy();
        });
        this.allNodes.clear();
        this.freeNodes.length = 0;
    }

    private createNode(): Node {
        const node = new Node('Projectile');
        node.layer = Layers.Enum.UI_2D;
        const transform = node.addComponent(UITransform);
        transform.setContentSize(PROJECTILE_RADIUS * 2, PROJECTILE_RADIUS * 2);

        const graphics = node.addComponent(Graphics);
        graphics.fillColor = Palette.projectile;
        graphics.circle(0, 0, PROJECTILE_RADIUS);
        graphics.fill();
        graphics.fillColor = new Color(110, 190, 240, 255);
        graphics.circle(-4, 5, 4.5);
        graphics.fill();
        graphics.fillColor = new Color(70, 120, 160, 120);
        graphics.circle(4, -5, 3);
        graphics.fill();

        this.parent.addChild(node);
        this.allNodes.add(node);
        return node;
    }
}
