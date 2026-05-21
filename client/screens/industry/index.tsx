import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { formatDate } from '@/utils/date';
import * as api from '@/utils/api';

// 柔和卡片风颜色
const COLORS = {
  primary: '#6C63FF',
  primaryEnd: '#896BFF',
  secondary: '#FF6584',
  background: '#F0F0F3',
  surface: '#FFFFFF',
  inset: '#E8E8EB',
  shadowDark: '#D1D9E6',
  shadowLight: '#FFFFFF',
  textPrimary: '#2D3436',
  textSecondary: '#636E72',
  textPlaceholder: '#B2BEC3',
  success: '#00B894',
};

// 聚合文章类型
interface SourceEntry {
  name: string;
  url: string;
  time: string;
}

interface AggregatedArticle {
  id: string;
  title: string;
  summary: string;
  sources: SourceEntry[];
  publishedAt: string;
  heat: number;
  category?: string;
  imageUrl?: string;
}

// 行业数据
const INDUSTRIES = [
  { id: '1', name: '科技', icon: 'cpu', count: 128, color: '#4F46E5' },
  { id: '2', name: '金融', icon: 'trending-up', count: 89, color: '#059669' },
  { id: '3', name: '医疗健康', icon: 'heart', count: 76, color: '#DC2626' },
  { id: '4', name: '新能源', icon: 'sun', count: 65, color: '#EA580C' },
  { id: '5', name: '消费', icon: 'shopping-bag', count: 54, color: '#7C3AED' },
  { id: '6', name: '教育', icon: 'book-open', count: 43, color: '#0891B2' },
  { id: '7', name: '地产', icon: 'home', count: 38, color: '#BE185D' },
  { id: '8', name: '制造', icon: 'tool', count: 35, color: '#64748B' },
];

const ICON_MAP: Record<string, string> = {
  'cpu': 'cpu',
  'trending-up': 'trending-up',
  'heart': 'heart',
  'sun': 'sun',
  'shopping-bag': 'shopping-bag',
  'book-open': 'book-open',
  'home': 'home',
  'tool': 'tool',
};

export default function IndustryScreen() {
  const router = useSafeRouter();
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [articles, setArticles] = useState<AggregatedArticle[]>([]);

  // 获取行业文章
  const fetchArticles = useCallback(async (industryId: string | null) => {
    try {
      const endpoint = industryId
        ? `/api/v1/feed/industry/${industryId}`
        : '/api/v1/feed/personal';
      const data = await api.get(endpoint);
      setArticles(data.articles || []);
    } catch {
      // fallback
    }
  }, []);

  // 页面获取
  React.useEffect(() => {
    fetchArticles(null);
  }, [fetchArticles]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchArticles(selectedIndustry);
    setRefreshing(false);
  }, [selectedIndustry, fetchArticles]);

  const handleSelectIndustry = (id: string) => {
    const newId = id === selectedIndustry ? null : id;
    setSelectedIndustry(newId);
    fetchArticles(newId);
  };

  // 格式化时间
  const formatRelativeTime = useCallback((iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}分钟前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    return `${days}天前`;
  }, []);

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>行业信息空间</Text>
        <Text style={styles.headerSubtitle}>汇聚各行业可靠信源</Text>
      </View>

      {/* 行业分类 */}
      <View style={styles.industrySection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.industryScroll}>
          <TouchableOpacity
            style={[
              styles.industryTab,
              !selectedIndustry && styles.industryTabActive,
            ]}
            onPress={() => {
              setSelectedIndustry(null);
              fetchArticles(null);
            }}
          >
            <Text style={[styles.industryTabText, !selectedIndustry && styles.industryTabTextActive]}>
              全部
            </Text>
          </TouchableOpacity>
          {INDUSTRIES.map((industry) => (
            <TouchableOpacity
              key={industry.id}
              style={[
                styles.industryTab,
                selectedIndustry === industry.id && styles.industryTabActive,
                { borderColor: selectedIndustry === industry.id ? industry.color : 'transparent' },
              ]}
              onPress={() => handleSelectIndustry(industry.id)}
            >
              <View style={[styles.industryIconContainer, { backgroundColor: `${industry.color}20` }]}>
                <Feather name={ICON_MAP[industry.icon] as any} size={16} color={industry.color} />
              </View>
              <Text style={[styles.industryTabText, selectedIndustry === industry.id && { color: industry.color }]}>
                {industry.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 信息流 */}
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* 统计 */}
        <View style={styles.statsRow}>
          <Text style={styles.statsText}>
            {selectedIndustry
              ? `行业：${INDUSTRIES.find(i => i.id === selectedIndustry)?.name || ''}`
              : '全部行业'}
          </Text>
          <Text style={styles.statsCount}>{articles.length} 条聚合信息</Text>
        </View>

        {/* 列表信息流 */}
        <View style={styles.listContainer}>
          {articles.map((article) => (
            <TouchableOpacity
              key={article.id}
              style={styles.articleCard}
              activeOpacity={0.9}
              onPress={() => router.push('/feed-detail', { id: article.id })}
            >
              <View style={styles.articleContent}>
                {/* 标题 */}
                <View style={styles.titleRow}>
                  {article.heat > 100000 && (
                    <View style={styles.hotTag}>
                      <Feather name="zap" size={12} color="#fff" />
                    </View>
                  )}
                  <Text style={styles.articleTitle} numberOfLines={2}>
                    {article.title}
                  </Text>
                </View>

                {/* 要点摘要 */}
                <Text style={styles.articleSummary} numberOfLines={2}>
                  {article.summary}
                </Text>

                {/* 底部 */}
                <View style={[styles.articleFooter, { marginTop: 12 }]}>
                  <Text style={styles.articleTime}>
                    {formatRelativeTime(article.publishedAt)}
                  </Text>
                  <View style={styles.heatRow}>
                    <Feather name="trending-up" size={13} color={COLORS.secondary} />
                    <Text style={styles.heatText}>
                      {article.heat >= 10000
                        ? `${(article.heat / 10000).toFixed(1)}w`
                        : article.heat}
                    </Text>
                  </View>
                </View>
              </View>

              {/* 来源重叠显示在右下角 */}
              {article.sources.length > 0 && (
                <View style={styles.sourcesOverlay}>
                  <View style={styles.sourcesIconsRow}>
                    {article.sources.slice(0, 3).map((source, sIdx) => (
                      <View
                        key={sIdx}
                        style={[
                          styles.sourceIcon,
                          {
                            marginLeft: sIdx === 0 ? 0 : -8,
                            zIndex: 3 - sIdx,
                            backgroundColor: sIdx === 0 ? COLORS.primary : COLORS.inset,
                          },
                        ]}
                      >
                        <Feather
                          name="rss"
                          size={10}
                          color={sIdx === 0 ? "#fff" : COLORS.primary}
                        />
                      </View>
                    ))}
                    {article.sources.length > 3 && (
                      <View style={[styles.sourceIcon, styles.sourceMore, { marginLeft: -8 }]}>
                        <Text style={styles.sourceMoreText}>+{article.sources.length - 3}</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </TouchableOpacity>
          ))}

          {articles.length === 0 && (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={48} color={COLORS.textPlaceholder} />
              <Text style={styles.emptyText}>该行业暂无聚合信息</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  industrySection: {
    backgroundColor: COLORS.background,
    paddingBottom: 12,
  },
  industryScroll: {
    paddingHorizontal: 16,
    gap: 10,
  },
  industryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.inset,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 8,
  },
  industryTabActive: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
  },
  industryIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  industryTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  industryTabTextActive: {
    color: COLORS.primary,
  },
  scrollContent: {
    flexGrow: 1,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  statsText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  statsCount: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  listContainer: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 20,
  },
  articleCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadowDark,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  articleContent: {
    flex: 1,
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  hotTag: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  articleTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  articleSummary: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginTop: 8,
  },
  sourcesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
  },
  sourceBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    maxWidth: 72,
  },
  articleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  articleTime: {
    fontSize: 12,
    color: COLORS.textPlaceholder,
  },
  heatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heatText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  sourcesOverlay: {
    justifyContent: 'flex-end',
    paddingLeft: 8,
    paddingBottom: 12,
  },
  sourcesIconsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  sourceIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  sourceMore: {
    backgroundColor: COLORS.inset,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceMoreText: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
  },
});