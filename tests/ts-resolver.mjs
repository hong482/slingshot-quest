/**
 * Node 加载钩子：让测试可以直接 import 不带扩展名的 TypeScript 源码
 * （Cocos Creator 中 import 路径不带 .ts，Node ESM 默认要求扩展名）
 */
export async function resolve(specifier, context, nextResolve) {
    try {
        return await nextResolve(specifier, context);
    } catch (err) {
        if (!specifier.startsWith('.')) throw err;
        for (const suffix of ['.ts', '/index.ts']) {
            try {
                return await nextResolve(specifier + suffix, context);
            } catch {
                // 继续尝试下一个后缀
            }
        }
        throw err;
    }
}
