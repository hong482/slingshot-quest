/**
 * UI 工具：用 Graphics + Label 程序化搭建界面，不依赖任何图片资源
 */
import {
    Button,
    Color,
    Graphics,
    Label,
    Layers,
    Node,
    Size,
    UITransform,
    Vec3,
} from 'cc';
import { Palette } from './Theme';

export function createNode(parent: Node, name: string, width: number, height: number, x = 0, y = 0): Node {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    const transform = node.addComponent(UITransform);
    transform.setContentSize(new Size(width, height));
    parent.addChild(node);
    node.setPosition(new Vec3(x, y, 0));
    return node;
}

export function drawRoundRect(
    node: Node,
    width: number,
    height: number,
    radius: number,
    fill: Color,
    stroke?: Color,
    lineWidth = 2,
): Graphics {
    const graphics = node.getComponent(Graphics) ?? node.addComponent(Graphics);
    graphics.clear();
    graphics.fillColor = fill;
    graphics.roundRect(-width / 2, -height / 2, width, height, radius);
    graphics.fill();
    if (stroke) {
        graphics.strokeColor = stroke;
        graphics.lineWidth = lineWidth;
        graphics.roundRect(-width / 2, -height / 2, width, height, radius);
        graphics.stroke();
    }
    return graphics;
}

export interface LabelOptions {
    width?: number;
    height?: number;
    color?: Color;
}

export function createLabel(
    parent: Node,
    text: string,
    fontSize: number,
    x: number,
    y: number,
    options: LabelOptions = {},
): Label {
    const width = options.width ?? 600;
    const height = options.height ?? Math.ceil(fontSize * 1.4);
    const node = createNode(parent, `Label_${text}`, width, height, x, y);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = Math.ceil(fontSize * 1.25);
    label.color = options.color ?? Palette.text;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.NONE;
    return label;
}

export function createButton(
    parent: Node,
    text: string,
    width: number,
    height: number,
    x: number,
    y: number,
    background: Color,
    onClick: () => void,
    textColor: Color = Palette.black,
    fontSize = 28,
): Node {
    const node = createNode(parent, `Button_${text}`, width, height, x, y);
    drawRoundRect(node, width, height, Math.min(18, height / 2), background);

    createLabel(node, text, fontSize, 0, 0, { width, height, color: textColor });

    const button = node.addComponent(Button);
    button.transition = Button.Transition.SCALE;
    button.zoomScale = 0.94;
    button.target = node;
    node.on(Button.EventType.CLICK, onClick);
    return node;
}

/** 生成一行星星文本（金色已获得 / 灰色未获得） */
export function createStars(
    parent: Node,
    stars: number,
    x: number,
    y: number,
    fontSize = 34,
    spacing = 40,
): Node {
    const container = createNode(parent, 'Stars', spacing * 3 + 10, fontSize + 10, x, y);
    for (let i = 0; i < 3; i += 1) {
        createLabel(container, '★', fontSize, (i - 1) * spacing, 0, {
            width: spacing,
            height: fontSize + 8,
            color: i < stars ? Palette.gold : Palette.goldDim,
        });
    }
    return container;
}
