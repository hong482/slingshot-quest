/**
 * 物理层：根据关卡数据创建刚体节点（方块、目标、地面）
 * 所有碰撞体都按像素尺寸创建，与轨迹预测共用同一套重力参数。
 */
import {
    BoxCollider2D,
    CircleCollider2D,
    Collider2D,
    Color,
    ERigidBody2DType,
    Graphics,
    Layers,
    Node,
    RigidBody2D,
    Size,
    UITransform,
} from 'cc';
import { Palette } from '../core/Theme';
import type { BlockMaterial } from '../level/LevelTypes';

export interface BoxBodyOptions {
    name: string;
    x: number;
    y: number;
    w: number;
    h: number;
    angle?: number;
    fill: Color;
    edge?: Color;
    isStatic?: boolean;
    density?: number;
    friction?: number;
    restitution?: number;
    contactListener?: boolean;
}

export interface CircleBodyOptions {
    name: string;
    x: number;
    y: number;
    radius: number;
    density?: number;
    friction?: number;
    restitution?: number;
    contactListener?: boolean;
}

function setupRigidBody(node: Node, isStatic: boolean, contactListener: boolean): RigidBody2D | null {
    if (isStatic) return null;
    const body = node.addComponent(RigidBody2D);
    body.type = ERigidBody2DType.Dynamic;
    body.allowSleep = true;
    body.gravityScale = 1;
    body.linearDamping = 0.05;
    body.angularDamping = 0.15;
    body.enabledContactListener = contactListener;
    return body;
}

/** 创建一个矩形刚体（可静态），返回节点与碰撞体 */
export function createBoxBody(parent: Node, options: BoxBodyOptions): { node: Node; collider: BoxCollider2D } {
    const node = new Node(options.name);
    node.layer = Layers.Enum.UI_2D;
    const transform = node.addComponent(UITransform);
    transform.setContentSize(options.w, options.h);

    parent.addChild(node);
    node.setPosition(options.x, options.y, 0);
    node.angle = options.angle ?? 0;

    if (options.fill.a > 0) {
        const graphics = node.addComponent(Graphics);
        const radius = Math.min(6, options.w / 2, options.h / 2);
        graphics.fillColor = options.fill;
        graphics.roundRect(-options.w / 2, -options.h / 2, options.w, options.h, radius);
        graphics.fill();
        if (options.edge) {
            graphics.strokeColor = options.edge;
            graphics.lineWidth = 2;
            graphics.roundRect(-options.w / 2, -options.h / 2, options.w, options.h, radius);
            graphics.stroke();
        }
    }

    setupRigidBody(node, !!options.isStatic, !!options.contactListener);

    const collider = node.addComponent(BoxCollider2D);
    collider.size = new Size(options.w, options.h);
    collider.density = options.density ?? 3;
    collider.friction = options.friction ?? 0.65;
    collider.restitution = options.restitution ?? 0.02;
    collider.apply();

    return { node, collider };
}

/** 创建一个圆形刚体，默认画成靶心样式 */
export function createCircleBody(parent: Node, options: CircleBodyOptions): { node: Node; collider: CircleCollider2D } {
    const node = new Node(options.name);
    node.layer = Layers.Enum.UI_2D;
    const transform = node.addComponent(UITransform);
    transform.setContentSize(options.radius * 2, options.radius * 2);

    parent.addChild(node);
    node.setPosition(options.x, options.y, 0);

    const graphics = node.addComponent(Graphics);
    const r = options.radius;
    graphics.fillColor = Palette.targetOuter;
    graphics.circle(0, 0, r);
    graphics.fill();
    graphics.fillColor = Palette.targetMid;
    graphics.circle(0, 0, r * 0.66);
    graphics.fill();
    graphics.fillColor = Palette.targetInner;
    graphics.circle(0, 0, r * 0.33);
    graphics.fill();

    setupRigidBody(node, false, true);

    const collider = node.addComponent(CircleCollider2D);
    collider.radius = r;
    collider.density = options.density ?? 1.5;
    collider.friction = options.friction ?? 0.55;
    collider.restitution = options.restitution ?? 0.05;
    collider.apply();

    return { node, collider };
}

export function materialStyle(material: BlockMaterial | undefined): { fill: Color; edge: Color; density: number } {
    // 密度单位为 kg/m²（2D 物理按面积计算质量），保持「石头比木头重」的手感
    if (material === 'stone') {
        return { fill: Palette.stone, edge: Palette.stoneEdge, density: 6 };
    }
    return { fill: Palette.wood, edge: Palette.woodEdge, density: 3 };
}

/** 接触体上是否挂着刚体（静态碰撞体没有刚体） */
export function bodyOf(collider: Collider2D): RigidBody2D | null {
    return (collider as unknown as { body?: RigidBody2D }).body ?? null;
}
