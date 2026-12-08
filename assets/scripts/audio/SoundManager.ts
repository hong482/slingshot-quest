/**
 * 音效层：统一管理音效播放与开关
 * 音效资源由 tools/gen_audio.py 程序化生成（自制素材），缺失时静默降级，不影响玩法。
 */
import { AudioClip, AudioSource, Node, resources } from 'cc';

export type SoundName = 'shoot' | 'hit' | 'win';

const SOUND_NAMES: SoundName[] = ['shoot', 'hit', 'win'];

export class SoundManager {
    private readonly source: AudioSource;
    private readonly clips: Map<SoundName, AudioClip> = new Map();
    private enabled = true;

    constructor(host: Node) {
        this.source = host.addComponent(AudioSource);
        resources.loadDir('audio', AudioClip, (err, list) => {
            if (err) {
                console.warn('[SoundManager] 音效加载失败', err);
                return;
            }
            list.forEach((clip) => {
                const name = clip.name as SoundName;
                if (SOUND_NAMES.indexOf(name) >= 0) {
                    this.clips.set(name, clip);
                }
            });
        });
    }

    setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    isEnabled(): boolean {
        return this.enabled;
    }

    play(name: SoundName, volume = 0.75): void {
        if (!this.enabled) return;
        const clip = this.clips.get(name);
        if (!clip) return;
        this.source.playOneShot(clip, volume);
    }
}
