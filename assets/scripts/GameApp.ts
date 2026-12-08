/**
 * 游戏入口：挂在 Canvas 上，负责界面切换、进度持久化、音效开关。
 * 场景里只需要一个 Canvas + 本组件，其余节点全部由代码在运行时构建。
 */
import {
    _decorator,
    Component,
    Layers,
    Node,
    ResolutionPolicy,
    UITransform,
    view,
} from 'cc';
import { SoundManager } from './audio/SoundManager';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './core/GameConfig';
import { Palette } from './core/Theme';
import { createButton, createLabel, createNode } from './core/UiFactory';
import { GameSession } from './game/GameSession';
import type { SessionResult } from './game/GameSession';
import type { LevelConfig } from './level/LevelTypes';
import { LevelRepository } from './level/LevelRepository';
import { PhysicsSetup } from './physics/PhysicsSetup';
import { LocalProgressStorage } from './storage/LocalProgressStorage';
import { applyResult, bestScoreOf, type ProgressData } from './storage/ProgressModel';
import { buildBackground } from './ui/BackgroundView';
import { GameHudView } from './ui/GameHudView';
import { buildLevelSelect } from './ui/LevelSelectView';
import { ResultDialogView } from './ui/ResultDialogView';

const { ccclass } = _decorator;

@ccclass('GameApp')
export class GameApp extends Component {
    private storage!: LocalProgressStorage;
    private progress!: ProgressData;
    private sound!: SoundManager;
    private readonly repository = new LevelRepository();
    private levels: LevelConfig[] | null = null;

    private viewRoot: Node | null = null;
    private hud: GameHudView | null = null;

    onLoad(): void {
        try {
            view.setDesignResolutionSize(DESIGN_WIDTH, DESIGN_HEIGHT, ResolutionPolicy.SHOW_ALL);
        } catch (err) {
            console.warn('[GameApp] 设置分辨率策略失败，使用项目默认设置', err);
        }

        PhysicsSetup.init();
        this.storage = new LocalProgressStorage();
        this.progress = this.storage.load();
        this.sound = new SoundManager(this.node);
        this.sound.setEnabled(this.progress.soundOn);

        void this.showLevelSelect();
    }

    // ---------------------------------------------------------------- 界面切换

    private createView(name: string): Node {
        this.clearView();
        const root = new Node(name);
        root.layer = Layers.Enum.UI_2D;
        root.addComponent(UITransform).setContentSize(DESIGN_WIDTH, DESIGN_HEIGHT);
        this.node.addChild(root);
        this.viewRoot = root;
        return root;
    }

    private clearView(): void {
        this.hud = null;
        if (this.viewRoot && this.viewRoot.isValid) {
            this.viewRoot.destroy();
        }
        this.viewRoot = null;
    }

    private async showLevelSelect(): Promise<void> {
        const root = this.createView('LevelSelectRoot');
        buildBackground(root, true);
        createLabel(root, '加载关卡中…', 28, 0, 0, { width: 400, height: 40, color: Palette.textDim });

        try {
            const levels = await this.ensureLevels();
            if (!root.isValid) return;
            root.destroyAllChildren();

            buildLevelSelect(root, levels, this.progress, {
                onPlay: (levelId) => {
                    void this.startLevel(levelId);
                },
                onToggleSound: () => this.toggleSound(),
            });
        } catch (err) {
            if (root.isValid) this.showFatal(root, err);
        }
    }

    private async startLevel(levelId: number): Promise<void> {
        const root = this.createView(`GameRoot_${levelId}`);

        let level: LevelConfig | undefined;
        try {
            const levels = await this.ensureLevels();
            level = levels.find((item) => item.id === levelId);
        } catch (err) {
            if (root.isValid) this.showFatal(root, err);
            return;
        }

        if (!root.isValid) return;
        if (!level) {
            this.showFatal(root, new Error(`未找到关卡 ${levelId}`));
            return;
        }

        const sessionNode = createNode(root, 'SessionNode', DESIGN_WIDTH, DESIGN_HEIGHT, 0, 0);
        const session = sessionNode.addComponent(GameSession);

        this.hud = new GameHudView(root, level, {
            onBack: () => {
                void this.showLevelSelect();
            },
            onRestart: () => {
                void this.startLevel(levelId);
            },
        });

        session.init(level, {
            sound: this.sound,
            onHudChanged: (state) => this.hud?.update(state),
            onFinished: (result) => this.showResult(level!, result),
        });
    }

    private showResult(level: LevelConfig, result: SessionResult): void {
        if (!this.viewRoot || !this.viewRoot.isValid) return;

        const previousBest = bestScoreOf(this.progress, level.id);
        let isNewBest = false;
        if (result.cleared) {
            const applied = applyResult(this.progress, level.id, result.stars, result.score);
            this.progress = applied.data;
            this.storage.save(this.progress);
            isNewBest = result.score > previousBest;
        }

        const levels = this.levels ?? [];
        const index = levels.findIndex((item) => item.id === level.id);
        const hasNext = result.cleared && index >= 0 && index + 1 < levels.length;

        const dialog = new ResultDialogView(
            this.viewRoot,
            {
                cleared: result.cleared,
                stars: result.stars,
                score: result.score,
                bestScore: bestScoreOf(this.progress, level.id),
                isNewBest,
                hasNext,
            },
            {
                onReplay: () => {
                    dialog.destroy();
                    void this.startLevel(level.id);
                },
                onNext: () => {
                    dialog.destroy();
                    const next = levels[index + 1];
                    if (next) void this.startLevel(next.id);
                },
                onBack: () => {
                    dialog.destroy();
                    void this.showLevelSelect();
                },
            },
        );
    }

    private toggleSound(): void {
        this.progress = { ...this.progress, soundOn: !this.progress.soundOn };
        this.storage.save(this.progress);
        this.sound.setEnabled(this.progress.soundOn);
        void this.showLevelSelect();
    }

    private showFatal(root: Node, err: unknown): void {
        root.destroyAllChildren();
        buildBackground(root, true);
        createLabel(root, '关卡加载失败', 42, 0, 90, {
            width: 700,
            height: 60,
            color: Palette.buttonDanger,
        });
        createLabel(root, err instanceof Error ? err.message : String(err), 20, 0, 10, {
            width: 1100,
            height: 200,
            color: Palette.textDim,
        });
        createButton(root, '返回列表', 180, 54, 0, -140, Palette.buttonNeutral, () => {
            void this.showLevelSelect();
        }, Palette.text, 24);
    }

    private async ensureLevels(): Promise<LevelConfig[]> {
        if (!this.levels) {
            this.levels = await this.repository.loadAll();
        }
        return this.levels;
    }
}
