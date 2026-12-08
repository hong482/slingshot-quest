/**
 * 猪的挑衅语：按触发时机分组，随机取且短时间内不重复。
 */
const POOLS = {
    start: [
        '又来一个招笑的？',
        '这次别又打偏了。',
        '哟，又来送分了？'
    ],
    cancel: [
        '是演员吗？',
        '弹弓都拉不动？',
        '就这？还没拉就放了。'
    ],
    miss: [
        '不想赢直说~',
        '是用脚趾瞄准的吗？',
        '这发是打空气呢？'
    ],
    down: [
        '啊——不算不算！',
        '不是你真会啊？',
        '我还没准备好呢！'
    ],
    last: [
        '最后一发，压力大吗？',
        '手别抖啊~',
        '就剩这一只了，省着点。'
    ],
    win: [
        '打的好，下次别打了。',
        '大佬我服了。',
        '这不科学……'
    ],
    lose: [
        '就这水平？回家练练吧。',
        '猪都替你着急。',
        '下次记得带准星。'
    ]
};

const lastPicks = {};

function pick(key) {
    const pool = POOLS[key];
    if (!pool || pool.length === 0) return '';
    if (pool.length === 1) return pool[0];

    let index = 0;
    for (let i = 0; i < 8; i += 1) {
        index = Math.floor(Math.random() * pool.length);
        if (index !== lastPicks[key]) break;
    }
    lastPicks[key] = index;
    return pool[index];
}

module.exports = { pick };
