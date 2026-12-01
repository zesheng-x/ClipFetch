/** 从央视网链接中提取内容所在月份（yyyyMM） */
export function extractCctvYearMonth(url: string): string | null {
    const trimmed = url.trim()
    if (!trimmed) {
        return null
    }

    // 常见单集/栏目路径：/2025/05/24/VIDE....shtml
    const pathMatch = trimmed.match(/\/(20\d{2})\/(0[1-9]|1[0-2])\/\d{1,2}\//)
    if (pathMatch) {
        return `${pathMatch[1]}${pathMatch[2]}`
    }

    // 部分链接把日期写在 VIDExxx20250524 尾部
    const idMatch = trimmed.match(/VIDE[A-Za-z0-9]*?(20\d{2})(0[1-9]|1[0-2])\d{2}/i)
    if (idMatch) {
        return `${idMatch[1]}${idMatch[2]}`
    }

    return null
}

/** 确保月份区间覆盖指定 yyyyMM，并校正 from > to 的情况 */
export function ensureMonthRangeCovers(
    fromMonth: string,
    toMonth: string,
    coverMonth: string | null,
): { fromMonth: string; toMonth: string } {
    let from = fromMonth
    let to = toMonth
    if (coverMonth) {
        if (!from || coverMonth < from) {
            from = coverMonth
        }
        if (!to || coverMonth > to) {
            to = coverMonth
        }
    }
    if (from && to && from > to) {
        return { fromMonth: to, toMonth: from }
    }
    return { fromMonth: from, toMonth: to }
}
