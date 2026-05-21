import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { useSafeRouter } from "@/hooks/useSafeRouter";
import { useFocusEffect } from "expo-router";
import { api } from "@/utils/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const COLORS = {
  primary: "#6C63FF",
  secondary: "#FF6584",
  background: "#F0F0F3",
  surface: "#FFFFFF",
  inset: "#E8E8EB",
  textPrimary: "#2D2D3A",
  textSecondary: "#6B7280",
  textPlaceholder: "#9CA3AF",
  border: "#E5E7EB",
  success: "#059669",
  error: "#EF4444",
};

const CATEGORIES = [
  "全部", "股市", "政策", "科技", "金融", "国际", "地产", "消费", "能源",
];

interface Source {
  name: string;
  url: string;
}

interface SentimentItem {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  heat: number;
  imageUrl: string;
  category: string;
  sources: Source[];
}

export default function PublicSentimentScreen() {
  const router = useSafeRouter();
  const [sentiments, setSentiments] = useState<SentimentItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("全部");
  const [refreshing, setRefreshing] = useState(false);

  const fetchSentiments = useCallback(async () => {
    try {
      const data = await api.get<{ sentiments: SentimentItem[] }>("/api/v1/sentiments");
      setSentiments(data.sentiments);
    } catch (e) {
      console.warn("fetch sentiments error", e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchSentiments();
    }, [fetchSentiments])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchSentiments();
    setRefreshing(false);
  }, [fetchSentiments]);

  const filtered = selectedCategory === "全部"
    ? sentiments
    : sentiments.filter((s) => s.category === selectedCategory);

  const sorted = [...filtered].sort((a, b) => b.heat - a.heat);
  const topSentiments = sorted.slice(0, 3);
  const otherSentiments = sorted.slice(3);

  const formatRelativeTime = useCallback((iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + "分钟前";
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + "小时前";
    const days = Math.floor(hours / 24);
    return days + "天前";
  }, []);

  const formatNumber = (num: number) => {
    if (num >= 100000000) return (num / 100000000).toFixed(1) + "亿";
    if (num >= 10000) return (num / 10000).toFixed(1) + "万";
    return num.toString();
  };

  const getHeatColor = (heat: number) => {
    if (heat > 500000) return COLORS.error;
    if (heat > 100000) return COLORS.secondary;
    return COLORS.textSecondary;
  };

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>泛舆情捕捉</Text>
        <Text style={styles.headerSubtitle}>全网热门舆情实时监测</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.heatStatItem}>
          <Text style={styles.heatStatNumber}>{sentiments.length}</Text>
          <Text style={styles.heatStatLabel}>话题数</Text>
        </View>
        <View style={styles.heatStatDivider} />
        <View style={styles.heatStatItem}>
          <Text style={[styles.heatStatNumber, { color: COLORS.success }]}>火热</Text>
          <Text style={styles.heatStatLabel}>舆情态势</Text>
        </View>
      </View>

      <View style={styles.categoryRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryTab,
                cat === selectedCategory && styles.categoryTabActive,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryTabText,
                  cat === selectedCategory && styles.categoryTabTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {topSentiments.length > 0 && (
        <View style={styles.topSection}>
          <View style={styles.topSectionHeader}>
            <Feather name="zap" size={18} color={COLORS.secondary} />
            <Text style={styles.sectionTitle}>置顶热点 TOP 3</Text>
          </View>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {topSentiments.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={styles.topCard}
                activeOpacity={0.9}
                onPress={() => router.push("/feed-detail", { id: item.id })}
              >
                <View style={styles.topCardContent}>
                  <View style={styles.topCardBadge}>
                    <Text style={styles.topCardBadgeText}>
                      {"#" + (index + 1).toString().padStart(2, "0")}
                    </Text>
                  </View>
                  <Text style={styles.topCardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.topCardSummary} numberOfLines={2}>
                    {item.summary}
                  </Text>
                  <View style={styles.topCardFooter}>
                    <Text style={styles.topCardTime}>
                      {formatRelativeTime(item.publishedAt)}
                    </Text>
                    <View style={styles.topCardHeatRow}>
                      <Feather name="trending-up" size={12} color={COLORS.secondary} />
                      <Text style={styles.topCardHeat}>
                        {formatNumber(item.heat)}
                      </Text>
                    </View>
                  </View>
                </View>
                {/* 来源重叠显示 */}
                {item.sources.length > 0 && (
                  <View style={styles.topCardSourcesOverlay}>
                    <View style={styles.sourcesIconsRow}>
                      {item.sources.slice(0, 3).map((s, sIdx) => (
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
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Feather name="trending-up" size={18} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>热度榜单</Text>
          <Text style={styles.sectionCount}>{otherSentiments.length} 条</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 200, paddingHorizontal: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {otherSentiments.length > 0 ? (
          otherSentiments.map((item, index) => (
          <TouchableOpacity
            key={item.id}
            style={styles.listItem}
            activeOpacity={0.9}
            onPress={() => router.push("/feed-detail", { id: item.id })}
          >
            <View style={styles.rankNum}>
              <Text style={[styles.rankNumText, { color: getHeatColor(item.heat) }]}>
                {index + 4}
              </Text>
            </View>
            <View style={styles.listItemContent}>
              <Text style={styles.listItemTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.listItemSummary} numberOfLines={2}>
                {item.summary}
              </Text>
              <View style={styles.listItemFooter}>
                <Text style={styles.listItemTime}>
                  {formatRelativeTime(item.publishedAt)}
                </Text>
                <View style={styles.listItemHeat}>
                  <Feather name="trending-up" size={12} color={getHeatColor(item.heat)} />
                  <Text style={[styles.listItemHeatText, { color: getHeatColor(item.heat) }]}>
                    {formatNumber(item.heat)}
                  </Text>
                </View>
              </View>
            </View>

            {/* 来源重叠显示在右下角 */}
            {item.sources.length > 0 && (
              <View style={styles.sourcesOverlay}>
                <View style={styles.sourcesIconsRow}>
                  {item.sources.slice(0, 3).map((s, sIdx) => (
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
                  {item.sources.length > 3 && (
                    <View style={[styles.sourceIcon, styles.sourceMore, { marginLeft: -8 }]}>
                      <Text style={styles.sourceMoreText}>+{item.sources.length - 3}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </TouchableOpacity>
        ))) : (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color={COLORS.textPlaceholder} />
            <Text style={styles.emptyText}>暂无相关舆情数据</Text>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  heatStatItem: {
    flex: 1,
    alignItems: "center",
  },
  heatStatNumber: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  heatStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  heatStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  categoryRow: {
    marginBottom: 16,
    paddingLeft: 20,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryTabText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  categoryTabTextActive: {
    color: "#fff",
  },
  topSection: {
    marginBottom: 24,
    paddingLeft: 20,
  },
  topSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  sectionCount: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: "auto",
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  topCard: {
    width: SCREEN_WIDTH * 0.65,
    borderRadius: 16,
    overflow: "hidden",
    marginRight: 12,
    backgroundColor: COLORS.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  topCardContent: {
    padding: 16,
  },
  topCardBadge: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  topCardBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#fff",
  },
  topCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  topCardSummary: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 8,
  },
  topCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  topCardTime: {
    fontSize: 12,
    color: COLORS.textPlaceholder,
  },
  topCardHeatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  topCardHeat: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.secondary,
  },
  topCardSourcesOverlay: {
    paddingLeft: 16,
    paddingBottom: 12,
  },
  listItem: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  rankNum: {
    width: 32,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  rankNumText: {
    fontSize: 18,
    fontWeight: "700",
  },
  listItemContent: {
    flex: 1,
  },
  listItemTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  listItemSummary: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: 6,
  },
  listItemFooter: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listItemTime: {
    fontSize: 12,
    color: COLORS.textPlaceholder,
  },
  listItemHeat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  listItemHeatText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sourcesOverlay: {
    justifyContent: "flex-end",
    paddingLeft: 8,
  },
  sourcesIconsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  sourceIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  sourceMore: {
    backgroundColor: COLORS.inset,
    justifyContent: "center",
    alignItems: "center",
  },
  sourceMoreText: {
    fontSize: 9,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 12,
    textAlign: "center",
  },
});