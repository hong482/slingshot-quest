/**
 * 单局游戏会话：串联 关卡 → 物理 → 交互 → 结算
 * 职责：生成关卡实体、管理弹丸生命周期、判定目标击倒、判定胜负。
 */
import {
    _decorator,
    Color,
    Collider2D,
    Component,
    Contact2DType,
    Graphics,
    IPhysics2DContact,
    Layers,
    Node,
    RigidBody2D,
    tween,
    UIOpacity,
    UITransform,
    Vec2,
    Vec3,
} from 'cc';
import { SoundManager } from '../audio/SoundManager';
import {
    GROUND_Y,
    LOSE_DELAY,
    PIXELS_PER_METER,
    PROJECTILE_REST_SPEED,
    PROJECTILE_REST_TIME,
    SLING_ANCHOR,
    TARGET_HIT_SPEED,
    WIN_DELAY,
} from '../core/GameConfig';
import { Palette } from '../core/Theme';
import { createNode } from '../core/UiFactory';
import type { LevelConfig } from '../level/LevelTypes';
import { bodyOf, createBoxBody, createCircleBody, materialStyle } from '../physics/BodyFactory';
import { ProjectilePool } from '../physics/ProjectilePool';
import { SlingshotController } from '../interaction/SlingshotController';
import { TrajectoryPreview } from '../interaction/TrajectoryPreview';
import { computeScore, computeStars } from './ScoreRules';
import type { LaunchResult } from './LaunchMath';
import { buildBackground } from '../ui/BackgroundView';

const { ccclass } = _decorator;

export interface HudState {
    shotsLeft: number;
    targetsLeft: number;
    totalTargets: number;
}

export interface SessionResult {
    cleared: boolean;
    stars: number;
    score: number;
    shotsLeft: number;
    targetsDown: number;
    totalTargets: number;
}

export interface SessionDeps {
    sound: SoundManager;
    onHudChanged: (state: HudState) => void;
    onFinished: (result: SessionResult) => void;
}

interface TargetEntity {
    node: Node;
    collider: Collider2D;
    alive: boolean;
}

interface ProjectileHandle {
    node: Node;
    body: RigidBody2D;
    collider: Collider2D;
}

@ccclass('GameSession')
export class GameSession extends Component {
    private level!: LevelConfig;
    private deps!: SessionDeps;

    private worldLayer!: Node;
    private fxLayer!: Node;
    private bandGraphics!: Graphics;
    private ballPreview!: Node;
    private trajectory!: TrajectoryPreview;
    private controller: SlingshotController | null = null;
    private pool!: ProjectilePool;

    private readonly targets: TargetEntity[] = [];
    private started = false;

    private shotsLeft = 0;
    private targetsLeft = 0;
    private targetsDown = 0;
    private totalTargets = 0;

    private activeProjectile: ProjectileHandle | null = null;
    private restTimer = 0;
    private loseTimer = 0;
    private resolved = false;
    private finished = false;

    init(level: LevelConfig, deps: SessionDeps): void {
        this.level = level;
        this.deps = deps;
        this.shotsLeft = level.shots;
        this.targetsLeft = level.targets.length;
        this.totalTargets = level.targets.length;

        buildBackground(this.node, true);
        this.buildGround();
        this.worldLayer = createNode(this.node, 'WorldLayer', 1280, 720, 0, 0);
        this.fxLayer = createNode(this.node, 'FxLayer', 1280, 720, 0, 0);
        this.spawnBlocks();
        this.spawnTargets();
        this.buildSling();
        this.trajectory = new TrajectoryPreview(this.node);

        this.pool = new ProjectilePool(this.node);
        this.controller = new SlingshotController(this.node, this.node.getComponent(UITransform)!, {
            canLaunch: () => this.canLaunch(),
            onAim: (position, launch) => this.handleAim(position, launch),
            onLaunch: (position, launch) => this.handleLaunch(position, launch),
            onCancel: () => this.resetAim(),
        });

        this.started = true;
        this.deps.onHudChanged(this.hudState());
    }

    protected onDestroy(): void {
        this.controller?.destroy();
        this.trajectory?.destroy();
        this.pool?.destroyAll();
    }

    protected update(dt: number): void {
        if (!this.started || this.finished) return;

        this.checkTargetsOutOfBounds();
        this.updateProjectile(dt);
        this.updateLoseCountdown(dt);
    }

    // ---------------------------------------------------------------- 构建关卡

    private buildGround(): void {
        createBoxBody(this.node, {
            name: 'Ground',
            x: 0,
            y: GROUND_Y - 200,
            w: 4000,
            h: 400,
            fill: new Color(0, 0, 0, 0),
            isStatic: true,
            friction: 0.9,
            restitution: 0,
        });
    }

    private spawnBlocks(): void {
        this.level.blocks.forEach((block, index) => {
            const style = materialStyle(block.material);
            createBoxBody(this.worldLayer, {
                name: `Block_${index}`,
                x: block.x,
                y: block.y,
                w: block.w,
                h: block.h,
                angle: block.angle ?? 0,
                fill: style.fill,
                edge: style.edge,
                density: style.density,
            });
        });
    }

    private spawnTargets(): void {
        this.level.targets.forEach((target, index) => {
            const { node, collider } = createCircleBody(this.worldLayer, {
                name: `Target_${index}`,
                x: target.x,
                y: target.y,
                radius: target.r,
            });
            const entity: TargetEntity = { node, collider, alive: true };
            this.targets.push(entity);
            collider.on(Contact2DType.BEGIN_CONTACT, (_self, other, contact) => {
                this.handleTargetContact(entity, other, contact);
            });
        });
    }

    private buildSling(): void {
        const slingLayer = createNode(this.node, 'SlingLayer', 1280, 720, 0, 0);
        const graphics = slingLayer.addComponent(Graphics);
        graphics.strokeColor = Palette.slingWood;
        graphics.lineWidth = 10;
        graphics.moveTo(SLING_ANCHOR.x - 18, GROUND_Y + 18);
        graphics.lineTo(SLING_ANCHOR.x - 6, SLING_ANCHOR.y);
        graphics.moveTo(SLING_ANCHOR.x + 18, GROUND_Y + 18);
        graphics.lineTo(SLING_ANCHOR.x + 6, SLING_ANCHOR.y);
        graphics.stroke();
        graphics.lineWidth = 8;
        graphics.moveTo(SLING_ANCHOR.x - 30, GROUND_Y + 22);
        graphics.lineTo(SLING_ANCHOR.x + 30, GROUND_Y + 22);
        graphics.stroke();

        const bandNode = createNode(this.node, 'BandLayer', 1280, 720, 0, 0);
        this.bandGraphics = bandNode.addComponent(Graphics);
        this.drawBand(null);

        this.ballPreview = createNode(this.node, 'BallPreview', 40, 40, SLING_ANCHOR.x, SLING_ANCHOR.y);
        const ballGraphics = this.ballPreview.addComponent(Graphics);
        ballGraphics.fillColor = Palette.projectile;
        ballGraphics.circle(0, 0, 14);
        ballGraphics.fill();
        ballGraphics.fillColor = new Color(110, 190, 240, 255);
        ballGraphics.circle(-4, 5, 4.5);
        ballGraphics.fill();
    }

    // ---------------------------------------------------------------- 交互回调

    private canLaunch(): boolean {
        return this.shotsLeft > 0 && !this.activeProjectile && !this.resolved && !this.finished;
    }

    private handleAim(position: Vec2, launch: LaunchResult): void {
        if (!this.canLaunch()) return;
        this.ballPreview.setPosition(position.x, position.y, 0);
        this.drawBand(position);
        this.trajectory.show(position, new Vec2(launch.velocity.x, launch.velocity.y));
    }

    private handleLaunch(position: Vec2, launch: LaunchResult): void {
        if (!this.canLaunch()) return;

        this.shotsLeft -= 1;
        this.deps.onHudChanged(this.hudState());
        this.trajectory.hide();
        this.drawBand(null);
        this.ballPreview.active = false;

        const node = this.pool.acquire(position);
        const body = node.getComponent(RigidBody2D)!;
        // linearVelocity 使用 Box2D 的米/秒，需要把像素/秒换算过去
        body.linearVelocity = new Vec2(
            launch.velocity.x / PIXELS_PER_METER,
            launch.velocity.y / PIXELS_PER_METER,
        );
        const collider = node.getComponent(Collider2D)!;

        this.activeProjectile = { node, body, collider };
        this.restTimer = 0;
        this.loseTimer = 0;
        this.deps.sound.play('shoot');
    }

    private resetAim(): void {
        this.ballPreview.setPosition(SLING_ANCHOR.x, SLING_ANCHOR.y, 0);
        this.drawBand(null);
        this.trajectory.hide();
    }

    private drawBand(ballPosition: Vec2 | null): void {
        const g = this.bandGraphics;
        g.clear();
        g.strokeColor = Palette.slingBand;
        g.lineWidth = 4;

        const leftPost = new Vec2(SLING_ANCHOR.x - 6, SLING_ANCHOR.y);
        const rightPost = new Vec2(SLING_ANCHOR.x + 6, SLING_ANCHOR.y);
        const point = ballPosition ?? leftPost;

        g.moveTo(leftPost.x, leftPost.y);
        g.lineTo(point.x, point.y);
        if (ballPosition) {
            g.lineTo(rightPost.x, rightPost.y);
        }
        g.stroke();
    }

    // ---------------------------------------------------------------- 物理与结算

    private handleTargetContact(entity: TargetEntity, other: Collider2D, contact: IPhysics2DContact | null): void {
        if (!entity.alive || this.resolved || this.finished) return;

        const hitByProjectile = !!this.activeProjectile && other === this.activeProjectile.collider;
        const impactSpeed = GameSession.impactSpeed(entity.collider, other, contact);
        if (hitByProjectile || impactSpeed >= TARGET_HIT_SPEED) {
            this.destroyTarget(entity);
        }
    }

    private static impactSpeed(a: Collider2D, b: Collider2D, contact: IPhysics2DContact | null): number {
        if (!contact) return 0;
        const manifold = contact.getWorldManifold();
        if (!manifold) return 0;
        const va = bodyOf(a)?.linearVelocity;
        const vb = bodyOf(b)?.linearVelocity;
        const ax = va ? va.x : 0;
        const ay = va ? va.y : 0;
        const bx = vb ? vb.x : 0;
        const by = vb ? vb.y : 0;
        // 速度是米/秒，阈值是像素/秒，先换算再比较
        return Math.abs((ax - bx) * manifold.normal.x + (ay - by) * manifold.normal.y) * PIXELS_PER_METER;
    }

    private destroyTarget(entity: TargetEntity): void {
        if (!entity.alive) return;
        entity.alive = false;
        this.targetsLeft -= 1;
        this.targetsDown += 1;
        // 不在物理回调内直接销毁碰撞体，延迟到下一帧更安全
        const collider = entity.collider;
        this.scheduleOnce(() => {
            if (collider.isValid) collider.enabled = false;
        }, 0);

        this.deps.sound.play('hit', 0.6);
        this.spawnBurst(entity.node.position);
        this.deps.onHudChanged(this.hudState());

        const node = entity.node;
        tween(node)
            .to(0.18, { scale: new Vec3(0.05, 0.05, 1) })
            .call(() => {
                if (node.isValid) node.destroy();
            })
            .start();

        if (this.targetsLeft <= 0) {
            this.scheduleWin();
        }
    }

    private spawnBurst(position: Vec3): void {
        const node = new Node('Burst');
        node.layer = Layers.Enum.UI_2D;
        node.addComponent(UITransform).setContentSize(80, 80);
        const graphics = node.addComponent(Graphics);
        graphics.strokeColor = new Color(255, 205, 100, 255);
        graphics.lineWidth = 3;
        for (let i = 0; i < 8; i += 1) {
            const angle = (Math.PI * 2 * i) / 8;
            graphics.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
            graphics.lineTo(Math.cos(angle) * 34, Math.sin(angle) * 34);
        }
        graphics.stroke();

        this.fxLayer.addChild(node);
        node.setPosition(position);

        const opacity = node.addComponent(UIOpacity);
        tween(node).to(0.35, { scale: new Vec3(1.7, 1.7, 1) }).start();
        tween(opacity)
            .to(0.35, { opacity: 0 })
            .call(() => {
                if (node.isValid) node.destroy();
            })
            .start();
    }

    private updateProjectile(dt: number): void {
        const projectile = this.activeProjectile;
        if (!projectile) return;

        const position = projectile.node.position;
        if (position.y < GROUND_Y - 160 || position.x > 900 || position.x < -900) {
            this.recycleProjectile();
            return;
        }

        const velocity = projectile.body.linearVelocity;
        const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y) * PIXELS_PER_METER;
        if (speed < PROJECTILE_REST_SPEED) {
            this.restTimer += dt;
            if (this.restTimer >= PROJECTILE_REST_TIME) {
                this.recycleProjectile();
            }
        } else {
            this.restTimer = 0;
        }
    }

    private recycleProjectile(): void {
        const projectile = this.activeProjectile;
        if (!projectile) return;
        this.activeProjectile = null;

        const node = projectile.node;
        node.active = false;
        this.scheduleOnce(() => {
            if (node.isValid) this.pool.release(node);
        }, 0);

        if (this.shotsLeft > 0 && !this.resolved && !this.finished) {
            this.ballPreview.active = true;
            this.ballPreview.setPosition(SLING_ANCHOR.x, SLING_ANCHOR.y, 0);
            this.drawBand(null);
        }
    }

    private checkTargetsOutOfBounds(): void {
        this.targets.forEach((target) => {
            if (!target.alive || !target.node.isValid) return;
            const position = target.node.position;
            if (position.y < GROUND_Y - 160 || position.x > 900 || position.x < -900) {
                this.destroyTarget(target);
            }
        });
    }

    private updateLoseCountdown(dt: number): void {
        if (this.resolved) return;
        if (this.shotsLeft <= 0 && !this.activeProjectile && this.targetsLeft > 0) {
            this.loseTimer += dt;
            if (this.loseTimer >= LOSE_DELAY) {
                this.finish({
                    cleared: false,
                    stars: 0,
                    score: computeScore({ targetsDown: this.targetsDown, remainingShots: 0, cleared: false }),
                    shotsLeft: 0,
                    targetsDown: this.targetsDown,
                    totalTargets: this.totalTargets,
                });
            }
        } else {
            this.loseTimer = 0;
        }
    }

    private scheduleWin(): void {
        if (this.resolved || this.finished) return;
        this.resolved = true;
        this.trajectory.hide();
        this.drawBand(null);
        this.scheduleOnce(() => {
            const stars = computeStars(this.shotsLeft, this.level.starThresholds);
            this.deps.sound.play('win', 0.8);
            this.finish({
                cleared: true,
                stars,
                score: computeScore({
                    targetsDown: this.targetsDown,
                    remainingShots: this.shotsLeft,
                    cleared: true,
                }),
                shotsLeft: this.shotsLeft,
                targetsDown: this.targetsDown,
                totalTargets: this.totalTargets,
            });
        }, WIN_DELAY);
    }

    private finish(result: SessionResult): void {
        if (this.finished) return;
        this.finished = true;
        this.controller?.destroy();
        this.controller = null;
        this.deps.onFinished(result);
    }

    private hudState(): HudState {
        return {
            shotsLeft: this.shotsLeft,
            targetsLeft: this.targetsLeft,
            totalTargets: this.totalTargets,
        };
    }
}
