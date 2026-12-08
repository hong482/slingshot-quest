/**
 * 兜底启动器
 * 正常情况下 GameApp 已经挂载在场景的 Canvas 上；如果场景里的脚本引用丢失（例如换机器后
 * uuid 未正确导入），这里会在场景启动后自动把 GameApp 补挂到 Canvas，保证游戏仍能运行。
 */
import { Director, director, find } from 'cc';
import { GameApp } from './GameApp';

function ensureGameApp(): void {
    const canvas = find('Canvas');
    if (!canvas) return;
    if (!canvas.getComponent(GameApp)) {
        canvas.addComponent(GameApp);
    }
}

director.on(Director.EVENT_AFTER_SCENE_LAUNCH, ensureGameApp);
