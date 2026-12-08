/**
 * 物理层：引擎内置 2D 物理（Box2D）的初始化
 */
import { PhysicsSystem2D, Vec2 } from 'cc';
import { GRAVITY_Y } from '../core/GameConfig';

export class PhysicsSetup {
    static init(): void {
        const physics = PhysicsSystem2D.instance;
        physics.enable = true;
        // 统一在代码里设置重力，保证轨迹预测与真实物理一致
        physics.gravity = new Vec2(0, GRAVITY_Y);
    }
}
