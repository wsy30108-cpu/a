/**
 * 瀑布流布局工具函数
 */

export interface MasonryItem {
  id: string;
  imageUrl?: string;
  aspectRatio: number;
  title?: string;
  subtitle?: string;
  source?: string;
  publishedAt?: string;
  heat?: number;
}

/**
 * 视觉优化后的高度计算器
 * 拉大高低反差范围，制造视觉错落感
 */
export function getOptimizedDimensions(
  originalAspectRatio: number,
  columnWidth: number
) {
  // Min 0.5: 允许最高为宽度的 2 倍 (长卡片)
  // Max 2.0: 允许最扁为宽度的 0.5 倍 (短卡片)
  const CLAMPED_RATIO = Math.min(Math.max(originalAspectRatio, 0.5), 2.0);

  return {
    height: columnWidth / CLAMPED_RATIO,
    isClamped: originalAspectRatio < 0.5 || originalAspectRatio > 2.0,
  };
}

/**
 * 贪心分配算法 - 分配到最短列
 */
export function distributeItems<T extends MasonryItem>(
  items: T[],
  columnWidth: number,
  columns = 2
): T[][] {
  const FOOTER_HEIGHT = 64; // 标题+来源区域高度

  const columnArrays: T[][] = Array.from({ length: columns }, () => []);
  const columnHeights: number[] = Array(columns).fill(0);

  items.forEach((item) => {
    const { height: imgHeight } = getOptimizedDimensions(item.aspectRatio || 1, columnWidth);
    const totalItemHeight = imgHeight + FOOTER_HEIGHT;

    const shortestIndex = columnHeights.indexOf(Math.min(...columnHeights));

    columnArrays[shortestIndex].push(item);
    columnHeights[shortestIndex] += totalItemHeight;
  });

  return columnArrays;
}

/**
 * 生成随机宽高比的模拟数据
 * 强制混合三种极端比例
 */
export function generateMockMasonryData(count = 20): MasonryItem[] {
  return Array.from({ length: count }).map((_, i) => {
    let ratio: number;
    const seed = Math.random();

    if (seed < 0.2) {
      // 20% 超扁 (16:9)
      ratio = 1.6 + Math.random() * 0.4;
    } else if (seed < 0.7) {
      // 50% 常规 (3:4 ~ 1:1)
      ratio = 0.75 + Math.random() * 0.5;
    } else {
      // 30% 超长 (9:16)
      ratio = 0.5 + Math.random() * 0.2;
    }

    const w = 400;
    const h = Math.floor(w / ratio);

    const titles = [
      '人工智能在金融领域的应用前景分析',
      '量子计算突破：开启新时代',
      '全球半导体产业链新格局',
      '碳中和目标下的能源转型',
      'Web3.0与去中心化未来',
      '生物医药创新趋势',
      '新能源汽车市场展望',
      '元宇宙技术与应用场景',
      '数字货币监管政策解读',
      '可持续发展投资机遇',
    ];

    const sources = ['Bloomberg', 'Reuters', 'WSJ', 'FT', '36kr', '虎嗅', '钛媒体', 'InfoQ'];

    return {
      id: String(i),
      imageUrl: `https://picsum.photos/${w}/${h}?random=${i + 100}`,
      aspectRatio: ratio,
      title: titles[i % titles.length],
      subtitle: seed < 0.3 ? '这是一个较长的摘要描述，可能包含更多信息和细节内容' : '简短摘要',
      source: sources[i % sources.length],
      publishedAt: new Date(Date.now() - i * 3600000).toISOString(),
      heat: Math.floor(Math.random() * 10000),
    };
  });
}
