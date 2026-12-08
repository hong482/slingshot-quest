/**
 * 音频：背景音乐循环播放 + 音效播放，均使用微信小游戏 InnerAudioContext。
 * 音频不可用时静默降级，不影响玩法。
 */

const SOUND_NAMES = ['shoot', 'hit', 'win'];

function Sound(enabled, musicEnabled) {
    this.enabled = enabled !== false;
    this.musicEnabled = musicEnabled !== false;
    this.clips = {};
    this.bgm = null;
    this.bgmStarted = false;

    try {
        const bgm = wx.createInnerAudioContext();
        bgm.src = 'audio/bgm.wav';
        bgm.loop = true;
        bgm.volume = 0.4;
        bgm.obeyMuteSwitch = false;
        this.bgm = bgm;
    } catch (err) {
        // 背景音乐不可用时忽略
    }

    SOUND_NAMES.forEach((name) => {
        try {
            const audio = wx.createInnerAudioContext();
            audio.src = 'audio/' + name + '.wav';
            audio.obeyMuteSwitch = false;
            this.clips[name] = audio;
        } catch (err) {
            // 忽略
        }
    });

    try {
        if (wx.setInnerAudioOption) {
            wx.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: true });
        }
    } catch (err) {
        // 忽略
    }
}

/** 开始播放背景音乐（首次需要用户交互后才允许出声） */
Sound.prototype.playBgm = function () {
    if (!this.bgm || !this.musicEnabled) return;
    try {
        this.bgm.play();
        this.bgmStarted = true;
    } catch (err) {
        // 忽略
    }
};

Sound.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
};

Sound.prototype.setMusicEnabled = function (enabled) {
    this.musicEnabled = !!enabled;
    if (!this.bgm) return;
    try {
        if (this.musicEnabled) {
            this.playBgm();
        } else {
            this.bgm.pause();
        }
    } catch (err) {
        // 忽略
    }
};

Sound.prototype.play = function (name, volume) {
    if (!this.enabled) return;
    const audio = this.clips[name];
    if (!audio) return;
    try {
        audio.stop();
        audio.volume = volume === undefined ? 0.75 : volume;
        audio.play();
    } catch (err) {
        // 忽略
    }
};

module.exports = Sound;
