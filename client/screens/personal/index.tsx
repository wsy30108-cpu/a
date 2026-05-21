import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSafeRouter } from "@/hooks/useSafeRouter";
import { Feather } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { api } from "@/utils/api";

const COLORS = {
  primary: "#6C63FF",
  secondary: "#FF6584",
  background: "#F0F0F3",
  surface: "#FFFFFF",
  inset: "#E8E8EB",
  textPrimary: "#2D3436",
  textSecondary: "#636E72",
  textPlaceholder: "#B2BEC3",
  border: "#E5E7EB",
};

interface Source {
  name: string;
  url: string;
}

interface Article {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  heat: number;
  imageUrl: string;
  sources: Source[];
}

type FeedTab = 'stream' | 'structured';

interface StructuredConfig {
  id: string;
  outputStructure: string;
  style?: string;
  createdAt: string;
  updatedAt: string;
}

interface StructuredResult {
  id: string;
  configId: string;
  htmlContent: string;
  sourceArticles: string[];
  createdAt: string;
}

export default function PersonalSpaceScreen() {
  const router = useSafeRouter();
  const insets = useSafeAreaInsets();

  const [feedTab, setFeedTab] = useState<FeedTab>('stream');
  const [keywords, setKeywords] = useState<string[]>(["宏观经济", "产业政策", "科技创新", "资本市场"]);
  const [sources, setSources] = useState<Source[]>([
    { name: "财新网", url: "https://www.caixin.com" },
    { name: "华尔街见闻", url: "https://wallstreetcn.com" },
    { name: "第一财经", url: "https://www.yicai.com" },
  ]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [structuredConfigs, setStructuredConfigs] = useState<StructuredConfig[]>([]);
  const [currentResult, setCurrentResult] = useState<StructuredResult | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isAutoGenerating, setIsAutoGenerating] = useState(false);
  const [autoGenerateError, setAutoGenerateError] = useState<string | null>(null);
  const [autoGenerateRole, setAutoGenerateRole] = useState<string | null>(null);
  const [structuredConfigsLoaded, setStructuredConfigsLoaded] = useState(false);
  const hasTriedAutoGenerate = useRef(false);
  const [showKeywordModal, setShowKeywordModal] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [newKeyword, setNewKeyword] = useState("");
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");

  const fetchArticles = useCallback(async () => {
    try {
      const data = await api.get<{ articles: Article[] }>("/api/v1/feed/personal", {
        keywords: keywords.join(","),
      });
      setArticles(data.articles);
    } catch (e) {
      console.warn("fetch articles error", e);
    }
  }, [keywords]);

  const fetchStructuredConfigs = useCallback(async () => {
    try {
      const data = await api.get<{ configs: StructuredConfig[] }>("/api/v1/structured/configs");
      setStructuredConfigs(data.configs);

      if (data.configs.length > 0) {
        const resultsData = await api.get<{ results: StructuredResult[] }>(
          `/api/v1/structured/results?configId=${data.configs[data.configs.length - 1].id}`
        );
        if (resultsData.results.length > 0) {
          setCurrentResult(resultsData.results[resultsData.results.length - 1]);
        }
      }
    } catch (e) {
      console.warn("fetch structured configs error", e);
    } finally {
      setStructuredConfigsLoaded(true);
    }
  }, []);

  // 新用户首次进入结构化Tab：根据当前用户角色自动用大模型生成一版默认页面
  const autoGenerateForRole = useCallback(async () => {
    if (hasTriedAutoGenerate.current) return;
    hasTriedAutoGenerate.current = true;
    setIsAutoGenerating(true);
    setAutoGenerateError(null);
    try {
      const resp = await api.post<{
        success: boolean;
        config: StructuredConfig;
        result: StructuredResult;
        role?: string;
      }>("/api/v1/structured/auto-generate-for-role", {});
      if (resp?.success && resp.config && resp.result) {
        setStructuredConfigs((prev) => [...prev, resp.config]);
        setCurrentResult(resp.result);
        if (resp.role) setAutoGenerateRole(resp.role);
      } else {
        setAutoGenerateError("自动生成失败，请稍后重试");
      }
    } catch (e) {
      console.warn("auto generate for role error", e);
      setAutoGenerateError("自动生成失败，请稍后重试");
    } finally {
      setIsAutoGenerating(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchArticles();
      fetchStructuredConfigs();
    }, [fetchArticles, fetchStructuredConfigs])
  );

  useEffect(() => {
    if (
      feedTab === "structured" &&
      structuredConfigsLoaded &&
      structuredConfigs.length === 0 &&
      !isAutoGenerating &&
      !hasTriedAutoGenerate.current
    ) {
      autoGenerateForRole();
    }
  }, [feedTab, structuredConfigsLoaded, structuredConfigs.length, isAutoGenerating, autoGenerateForRole]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchArticles();
    setRefreshing(false);
  }, [fetchArticles]);

  const handleAddKeyword = () => {
    const trimmed = newKeyword.trim();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setNewKeyword("");
    }
  };

  const handleRemoveKeyword = (index: number) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  const handleAddSource = () => {
    const name = newSourceName.trim();
    const url = newSourceUrl.trim();
    if (name && url) {
      setSources([...sources, { name, url }]);
      setNewSourceName("");
      setNewSourceUrl("");
    }
  };

  const handleRemoveSource = (index: number) => {
    setSources(sources.filter((_, i) => i !== index));
  };

  const handleImportSources = () => {
    router.push("/import-sources");
  };

  const formatRelativeTime = useCallback((iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + "分钟前";
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + "小时前";
    const days = Math.floor(hours / 24);
    return days + "天前";
  }, []);

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={["top"]}>
      <View style={{ paddingTop: 12, paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Text style={{ fontSize: 28, fontWeight: "700", color: COLORS.textPrimary }}>个人信息空间</Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginTop: 4 }}>专注高质量信息获取</Text>
          </View>
          <TouchableOpacity
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: COLORS.surface,
              justifyContent: "center",
              alignItems: "center",
            }}
            onPress={() => router.push("/onboarding")}
          >
            <Feather name="settings" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary }}>关注关键词</Text>
            <TouchableOpacity onPress={() => setShowKeywordModal(true)}>
              <Feather name="plus" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {keywords.map((keyword, index) => (
                <View
                  key={index}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                    borderRadius: 20,
                    backgroundColor: COLORS.primary + "15",
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, color: COLORS.primary, fontWeight: "500" }}>{keyword}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary }}>我的信源</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity onPress={handleImportSources} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Feather name="upload" size={14} color={COLORS.primary} />
                <Text style={{ fontSize: 14, color: COLORS.primary }}>导入</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSourceModal(true)}>
                <Feather name="plus" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {sources.map((source, index) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                    backgroundColor: COLORS.surface,
                    marginRight: 8,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    gap: 6,
                  }}
                  onPress={() => handleRemoveSource(index)}
                >
                  <Feather name="rss" size={14} color={COLORS.primary} />
                  <Text style={{ fontSize: 13, color: COLORS.textPrimary }}>{source.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>最新推荐</Text>
            {feedTab === 'structured' && (
              <TouchableOpacity
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  backgroundColor: COLORS.primary + "15",
                  borderRadius: 16,
                }}
                onPress={() => router.push("/structured-settings")}
              >
                <Feather name="settings" size={14} color={COLORS.primary} />
                <Text style={{ fontSize: 13, color: COLORS.primary, fontWeight: "500" }}>设置</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Tab 切换 */}
          <View style={{ flexDirection: "row", marginTop: 12, gap: 8 }}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                feedTab === 'stream' && styles.tabButtonActive,
              ]}
              onPress={() => setFeedTab('stream')}
            >
              <Text style={[
                styles.tabButtonText,
                feedTab === 'stream' && styles.tabButtonTextActive,
              ]}>
                信息流
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                feedTab === 'structured' && styles.tabButtonActive,
              ]}
              onPress={() => setFeedTab('structured')}
            >
              <Text style={[
                styles.tabButtonText,
                feedTab === 'structured' && styles.tabButtonTextActive,
              ]}>
                结构化
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 信息流内容 */}
        {feedTab === 'stream' && (
          <View style={{ paddingHorizontal: 20 }}>
            <Text style={{ fontSize: 13, color: COLORS.textSecondary, marginBottom: 12 }}>{articles.length} 条聚合信息</Text>
            {articles.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 60 }}>
                <Feather name="inbox" size={48} color={COLORS.textPlaceholder} />
                <Text style={{ fontSize: 15, color: COLORS.textSecondary, marginTop: 12, textAlign: "center" }}>
                  暂无信息，请先添加关注关键词和信源
                </Text>
              </View>
            ) : (
              articles.map((article) => (
                <TouchableOpacity
                  key={article.id}
                  style={{
                    backgroundColor: COLORS.surface,
                    borderRadius: 16,
                    marginBottom: 12,
                    padding: 16,
                    flexDirection: "row",
                    ...Platform.select({
                      ios: {
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.06,
                        shadowRadius: 12,
                      },
                      android: {
                        elevation: 3,
                      },
                    }),
                  }}
                  activeOpacity={0.9}
                  onPress={() => router.push("/feed-detail", { id: article.id })}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: COLORS.textPrimary,
                        lineHeight: 22,
                      }}
                      numberOfLines={2}
                    >
                      {article.title}
                    </Text>

                    <Text
                      style={{
                        fontSize: 13,
                        color: COLORS.textSecondary,
                        lineHeight: 18,
                        marginTop: 8,
                      }}
                      numberOfLines={2}
                    >
                      {article.summary}
                    </Text>

                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                      <Text style={{ fontSize: 12, color: COLORS.textPlaceholder }}>
                        {formatRelativeTime(article.publishedAt)}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Feather name="trending-up" size={13} color={COLORS.secondary} />
                        <Text style={{ fontSize: 12, color: COLORS.secondary }}>
                          {article.heat >= 10000
                            ? (article.heat / 10000).toFixed(1) + "w"
                            : article.heat}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* 来源重叠显示在右下角 */}
                  {article.sources.length > 0 && (
                    <View style={{ justifyContent: "flex-end", paddingLeft: 8 }}>
                      <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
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
              ))
            )}
          </View>
        )}

        {/* 结构化内容 */}
        {feedTab === 'structured' && (
          <View style={{ paddingHorizontal: 20 }}>
            {isAutoGenerating ? (
              <View
                style={{
                  backgroundColor: COLORS.surface,
                  borderRadius: 16,
                  padding: 24,
                  alignItems: "center",
                  ...Platform.select({
                    ios: {
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.06,
                      shadowRadius: 12,
                    },
                    android: { elevation: 3 },
                  }),
                }}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: COLORS.primary + "15",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 12,
                }}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 4 }}>
                  正在为您定制结构化页面
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20 }}>
                  AI 正在根据您的角色{'\n'}自动整理今日信息
                </Text>
              </View>
            ) : structuredConfigs.length === 0 ? (
              <View
                style={{
                  backgroundColor: COLORS.surface,
                  borderRadius: 16,
                  padding: 24,
                  alignItems: "center",
                  ...Platform.select({
                    ios: {
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.06,
                      shadowRadius: 12,
                    },
                    android: { elevation: 3 },
                  }),
                }}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: COLORS.primary + "15",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 12,
                }}>
                  <Feather name={autoGenerateError ? "alert-circle" : "plus"} size={28} color={COLORS.primary} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 4 }}>
                  {autoGenerateError ? "自动生成失败" : "创建输出结构"}
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: "center", marginBottom: 16 }}>
                  {autoGenerateError ? autoGenerateError : "导入文档或自定义结构\nAI 将按结构整理信息"}
                </Text>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  {autoGenerateError ? (
                    <TouchableOpacity
                      style={{
                        paddingHorizontal: 16,
                        paddingVertical: 10,
                        borderRadius: 10,
                        backgroundColor: COLORS.primary,
                      }}
                      onPress={() => {
                        hasTriedAutoGenerate.current = false;
                        autoGenerateForRole();
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>重新生成</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 10,
                      backgroundColor: autoGenerateError ? COLORS.inset : COLORS.primary,
                    }}
                    onPress={() => router.push("/structured-settings")}
                  >
                    <Text style={{
                      color: autoGenerateError ? COLORS.textPrimary : "#fff",
                      fontSize: 14,
                      fontWeight: "600",
                    }}>
                      自定义结构
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : currentResult ? (
              <View>
                {autoGenerateRole ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      backgroundColor: COLORS.primary + "15",
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      marginBottom: 12,
                    }}
                  >
                    <Feather name="cpu" size={16} color={COLORS.primary} />
                    <Text style={{ flex: 1, fontSize: 13, color: COLORS.primary, lineHeight: 18 }}>
                      已为「{autoGenerateRole}」自动生成默认结构化页面，可在右上角设置中调整
                    </Text>
                  </View>
                ) : null}
                <View style={{
                  backgroundColor: COLORS.surface,
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 12,
                  ...Platform.select({
                    ios: {
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.06,
                      shadowRadius: 12,
                    },
                    android: {
                      elevation: 3,
                    },
                  }),
                }}>
                  <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 }}>
                    引用 {currentResult.sourceArticles.length} 篇来源
                  </Text>
                  <ScrollView style={{ maxHeight: 400 }}>
                    <Text style={{ fontSize: 15, color: COLORS.textPrimary, lineHeight: 24 }}>
                      {currentResult.htmlContent}
                    </Text>
                  </ScrollView>
                </View>
                <TouchableOpacity
                  style={{
                    backgroundColor: COLORS.primary,
                    borderRadius: 12,
                    paddingVertical: 14,
                    alignItems: "center",
                  }}
                  onPress={() => router.push("/structured-preview", { resultId: currentResult.id })}
                >
                  <Text style={{ fontSize: 16, fontWeight: "600", color: "#fff" }}>全屏预览</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={{
                  backgroundColor: COLORS.surface,
                  borderRadius: 16,
                  padding: 24,
                  alignItems: "center",
                  ...Platform.select({
                    ios: {
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.06,
                      shadowRadius: 12,
                    },
                    android: {
                      elevation: 3,
                    },
                  }),
                }}
                onPress={() => router.push("/structured-settings")}
              >
                <View style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: COLORS.primary + "15",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 12,
                }}>
                  <Feather name="cpu" size={28} color={COLORS.primary} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 4 }}>
                  生成结构化内容
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, textAlign: "center" }}>
                  点击使用 AI 按结构{'\n'}整理当前信息流
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* 关键词管理弹窗 */}
      <Modal visible={showKeywordModal} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}
          activeOpacity={1}
          onPress={() => setShowKeywordModal(false)}
        >
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 20,
              paddingHorizontal: 20,
              paddingBottom: 40,
              maxHeight: "70%",
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>管理关键词</Text>
              <TouchableOpacity onPress={() => setShowKeywordModal(false)}>
                <Feather name="x" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}>
              <TextInput
                style={{
                  flex: 1,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: COLORS.inset,
                  borderRadius: 12,
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
                placeholder="输入新关键词"
                placeholderTextColor={COLORS.textPlaceholder}
                value={newKeyword}
                onChangeText={setNewKeyword}
              />
              <TouchableOpacity
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: COLORS.primary,
                  borderRadius: 12,
                  justifyContent: "center",
                  alignItems: "center",
                }}
                onPress={handleAddKeyword}
              >
                <Feather name="plus" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 300 }}>
              {keywords.map((keyword, index) => (
                <View
                  key={index}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    backgroundColor: COLORS.inset,
                    borderRadius: 12,
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 15, color: COLORS.textPrimary }}>{keyword}</Text>
                  <TouchableOpacity onPress={() => handleRemoveKeyword(index)}>
                    <Feather name="x" size={18} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 信源管理弹窗 */}
      <Modal visible={showSourceModal} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}
          activeOpacity={1}
          onPress={() => setShowSourceModal(false)}
        >
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 20,
              paddingHorizontal: 20,
              paddingBottom: 40,
              maxHeight: "70%",
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>添加信源</Text>
              <TouchableOpacity onPress={() => setShowSourceModal(false)}>
                <Feather name="x" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 6 }}>名称</Text>
              <TextInput
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: COLORS.inset,
                  borderRadius: 12,
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
                placeholder="如:财新网"
                placeholderTextColor={COLORS.textPlaceholder}
                value={newSourceName}
                onChangeText={setNewSourceName}
              />
            </View>

            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 6 }}>RSS 地址</Text>
              <TextInput
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: COLORS.inset,
                  borderRadius: 12,
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
                placeholder="https://example.com/rss"
                placeholderTextColor={COLORS.textPlaceholder}
                value={newSourceUrl}
                onChangeText={setNewSourceUrl}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <TouchableOpacity
              style={{
                paddingVertical: 14,
                backgroundColor: COLORS.primary,
                borderRadius: 12,
                alignItems: "center",
                marginBottom: 20,
              }}
              onPress={handleAddSource}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: "#fff" }}>添加信源</Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 14, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 12 }}>
              已有信源
            </Text>
            <ScrollView style={{ maxHeight: 200 }}>
              {sources.map((source, index) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    backgroundColor: COLORS.inset,
                    borderRadius: 12,
                    marginBottom: 8,
                  }}
                  onPress={() => handleRemoveSource(index)}
                >
                  <View>
                    <Text style={{ fontSize: 15, color: COLORS.textPrimary }}>{source.name}</Text>
                    <Text style={{ fontSize: 12, color: COLORS.textPlaceholder, marginTop: 2 }}>{source.url}</Text>
                  </View>
                  <Feather name="x" size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.inset,
    alignItems: "center",
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  tabButtonTextActive: {
    color: "#fff",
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
});
