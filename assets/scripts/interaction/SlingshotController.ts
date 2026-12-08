/**
 * 交互层：弹弓拖拽输入
 * 只负责把触摸事件换算成「拖拽点 + 初速度」，不直接操作物理世界。
 */
import { EventTouch, Node, UITransform, Vec2, Vec3 } from 'cc';
import { MAX_DRAG_LENGTH, MAX_LAUNCH_SPEED, MIN_DRAG_LENGTH, SLING_ANCHOR } from '../core/GameConfig';
import { clampDragPosition, computeLaunch, type LaunchResult } from '../game/LaunchMath';

export interface SlingshotCallbacks {
    /** 当前是否允许拉弓（有弹丸且上一发已结束） */
    canLaunch(): boolean;
    /** 拖拽中，参数为被钳制后的弹丸位置 */
    onAim(position: Vec2, launch: LaunchResult): void;
    /** 松手，发射 */
    onLaunch(position: Vec2, launch: LaunchResult): void;
    /** 取消（拖拽距离过短或触摸中断） */
    onCancel(): void;
}

export class SlingshotController {
    private readonly anchor = new Vec2(SLING_ANCHOR.x, SLING_ANCHOR.y);
    private dragging = false;
    /** 触摸起始点需要距离挂点足够近，避免误触 */
    private readonly grabRadius = 190;

    constructor(
        private readonly input: Node,
        private readonly transform: UITransform,
        private readonly callbacks: SlingshotCallbacks,
    ) {
        this.input.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.input.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.input.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.input.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    reset(): void {
        this.dragging = false;
    }

    destroy(): void {
        if (!this.input.isValid) return;
        this.input.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.input.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.input.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.input.off(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    private toLocal(touch: EventTouch): Vec2 {
        const ui = touch.getUILocation();
        // UI 坐标系与世界坐标系在 Canvas 下同源，convertToNodeSpaceAR 会减去 Canvas 中心
        const local = this.transform.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        return new Vec2(local.x, local.y);
    }

    private onTouchStart(event: EventTouch): void {
        if (!this.callbacks.canLaunch()) return;
        const point = this.toLocal(event);
        const dx = point.x - this.anchor.x;
        const dy = point.y - this.anchor.y;
        if (Math.sqrt(dx * dx + dy * dy) > this.grabRadius) return;

        this.dragging = true;
        this.updateDrag(point);
    }

    private onTouchMove(event: EventTouch): void {
        if (!this.dragging) return;
        this.updateDrag(this.toLocal(event));
    }

    private onTouchEnd(event: EventTouch): void {
        if (!this.dragging) return;
        this.dragging = false;

        const point = this.toLocal(event);
        const clamped = clampDragPosition(point, this.anchor, MAX_DRAG_LENGTH);
        const launch = computeLaunch(clamped, this.anchor, MAX_DRAG_LENGTH, MIN_DRAG_LENGTH, MAX_LAUNCH_SPEED);
        if (!launch) {
            this.callbacks.onCancel();
            return;
        }
        this.callbacks.onLaunch(new Vec2(clamped.x, clamped.y), launch);
    }

    private onTouchCancel(): void {
        if (!this.dragging) return;
        this.dragging = false;
        this.callbacks.onCancel();
    }

    private updateDrag(point: Vec2): void {
        const clamped = clampDragPosition(point, this.anchor, MAX_DRAG_LENGTH);
        const launch = computeLaunch(clamped, this.anchor, MAX_DRAG_LENGTH, MIN_DRAG_LENGTH, MAX_LAUNCH_SPEED);
        if (launch) {
            this.callbacks.onAim(new Vec2(clamped.x, clamped.y), launch);
        } else {
            this.callbacks.onCancel();
        }
    }
}
