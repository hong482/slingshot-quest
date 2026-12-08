/**
 * 视觉主题：所有颜色集中在这里，美术资源全部由 Graphics 程序化绘制（自制素材，无外部 IP）。
 */
import { Color } from 'cc';

export const Palette = {
    skyTop: new Color(22, 33, 53, 255),
    skyBottom: new Color(41, 64, 96, 255),
    hillFar: new Color(32, 58, 78, 255),
    hillNear: new Color(28, 78, 78, 255),
    ground: new Color(58, 96, 66, 255),
    groundEdge: new Color(38, 68, 46, 255),
    slingWood: new Color(122, 78, 46, 255),
    slingBand: new Color(214, 106, 74, 255),
    wood: new Color(176, 124, 72, 255),
    woodEdge: new Color(120, 80, 44, 255),
    stone: new Color(126, 140, 160, 255),
    stoneEdge: new Color(84, 96, 114, 255),
    targetOuter: new Color(228, 87, 46, 255),
    targetMid: new Color(245, 240, 230, 255),
    targetInner: new Color(228, 87, 46, 255),
    projectile: new Color(42, 48, 60, 255),
    projectileShine: new Color(120, 200, 255, 255),
    panel: new Color(18, 27, 41, 240),
    panelLight: new Color(30, 43, 63, 255),
    gold: new Color(242, 177, 56, 255),
    goldDim: new Color(96, 88, 70, 255),
    text: new Color(240, 244, 250, 255),
    textDim: new Color(150, 165, 185, 255),
    buttonPrimary: new Color(242, 177, 56, 255),
    buttonSuccess: new Color(76, 166, 110, 255),
    buttonNeutral: new Color(70, 84, 106, 255),
    buttonDanger: new Color(196, 82, 82, 255),
    overlay: new Color(4, 8, 14, 190),
    white: new Color(255, 255, 255, 255),
    black: new Color(20, 24, 32, 255),
} as const;
