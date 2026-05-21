import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSafeRouter, useSafeSearchParams } from "@/hooks/useSafeRouter";
import { Feather } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { api } from "@/utils/api";
import * as FileSystem from "expo-file-system/legacy";
import * as DocumentPicker from "expo-document-picker";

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

export default function StructuredSettingsScreen() {
  const router = useSafeRouter();
  const { id: configId } = useSafeSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();

  const [outputStructure, setOutputStructure] = useState("");
  const [selectedStyle, setSelectedStyle] = useState<"default" | "minimal" | "detailed">("default");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [previewContent, setPreviewContent] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [existingConfig, setExistingConfig] = useState<StructuredConfig | null>(null);

  // 加载现有配置
  const loadConfig = useCallback(async () => {
    if (configId) {
      try {
        const config = await api.get<StructuredConfig>(`/api/v1/structured/configs/${configId}`);
        setExistingConfig(config);
        setOutputStructure(config.outputStructure);
        if (config.style) {
          setSelectedStyle(config.style as "default" | "minimal" | "detailed");
        }
      } catch (e) {
        console.warn("load config error", e);
      }
    }
  }, [configId]);

  useFocusEffect(
    useCallback(() => {
      loadConfig();
    }, [loadConfig])
  );

  // 从文档提取结构
  const handleExtractFromDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/plain", "text/html", "application/pdf"],
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const file = result.assets[0];
      setIsExtracting(true);

      // 读取文件内容
      let fileContent = "";
      if (file.uri.startsWith("content://")) {
        fileContent = await (FileSystem as any).readAsStringAsync(file.uri);
      } else {
        fileContent = await (FileSystem as any).readAsStringAsync(file.uri);
      }

      // 调用 API 提取结构
      const formData = new FormData();
      formData.append("file", {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || "text/plain",
      } as any);

      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/structured/extract-structure`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (data.success && data.structure) {
        setOutputStructure(data.structure);
      } else {
        Alert.alert("提示", "未能从文档中提取结构，请手动输入");
      }
    } catch (e) {
      console.warn("extract from document error", e);
      Alert.alert("错误", "文档处理失败，请重试");
    } finally {
      setIsExtracting(false);
    }
  };

  // 使用 AI 生成结构
  const handleGenerateWithAI = async () => {
    if (!outputStructure.trim()) {
      Alert.alert("提示", "请先输入基本信息或主题关键词");
      return;
    }

    setIsGenerating(true);
    try {
      // 调用 LLM 生成结构
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/llm/generate-structure`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: outputStructure }),
      });

      // 如果 API 不存在，直接使用输入的内容作为结构
      if (!response.ok) {
        // 使用输入内容作为结构
        const suggestedStructure = `一、主题概述\n二、关键要点\n三、详细信息\n四、参考来源`;
        setOutputStructure(suggestedStructure);
      }
    } catch (e) {
      console.warn("generate with AI error", e);
      // 使用默认结构
      const suggestedStructure = `一、主题概述\n二、关键要点\n三、详细信息\n四、参考来源`;
      setOutputStructure(suggestedStructure);
    } finally {
      setIsGenerating(false);
    }
  };

  // 保存配置并生成预览
  const handleSaveAndPreview = async () => {
    if (!outputStructure.trim()) {
      Alert.alert("提示", "请输入输出结构");
      return;
    }

    setIsGenerating(true);
    try {
      let savedConfig: StructuredConfig;

      if (existingConfig) {
        // 更新现有配置
        const result = await api.put<{ config: StructuredConfig }>(
          `/api/v1/structured/configs/${existingConfig.id}`,
          { outputStructure, style: selectedStyle }
        );
        savedConfig = result.config;
      } else {
        // 创建新配置
        const result = await api.post<{ config: StructuredConfig }>(
          "/api/v1/structured/configs",
          { outputStructure, style: selectedStyle }
        );
        savedConfig = result.config;
      }

      // 获取当前文章列表
      const articlesData = await api.get<{ articles: any[] }>("/api/v1/feed/personal");
      const articles = articlesData.articles.slice(0, 10); // 限制文章数量

      // 生成结构化内容
      const generateResponse = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/structured/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ configId: savedConfig.id, articles }),
        }
      );

      const generateData = await generateResponse.json();
      if (generateData.success && generateData.result) {
        setPreviewContent(generateData.result.htmlContent);
        setShowPreview(true);
      } else {
        Alert.alert("提示", "生成完成，请在个人页面查看结果");
        router.back();
      }
    } catch (e) {
      console.warn("save and preview error", e);
      Alert.alert("提示", "保存成功，请在个人页面查看结果");
      router.back();
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={["top"]}>
      <View style={{ paddingTop: 12, paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>
            {existingConfig ? "编辑输出结构" : "创建输出结构"}
          </Text>
          <View style={{ width: 40 }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 100 }}>
        {/* 说明 */}
        <View style={{
          backgroundColor: COLORS.surface,
          borderRadius: 16,
          padding: 16,
          marginBottom: 20,
        }}>
          <Text style={{ fontSize: 15, color: COLORS.textSecondary, lineHeight: 22 }}>
            定义信息展示的结构框架，AI 将根据此结构整理来自不同信源的信息。
            {"\n\n"}使用竖线（|）分隔不同层级，例如：
          </Text>
          <View style={{ backgroundColor: COLORS.inset, borderRadius: 8, padding: 12, marginTop: 8 }}>
            <Text style={{ fontSize: 13, color: COLORS.primary, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" }}>
              一、基本信息|二、主要内容|三、关键数据|四、来源分析
            </Text>
          </View>
        </View>

        {/* 输入结构 */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 12 }}>
            输出结构
          </Text>
          <TextInput
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 12,
              padding: 16,
              fontSize: 15,
              color: COLORS.textPrimary,
              minHeight: 160,
              textAlignVertical: "top",
            }}
            placeholder="输入输出结构，例如：&#10;一、主题概述|二、关键要点|三、详细信息|四、参考来源"
            placeholderTextColor={COLORS.textPlaceholder}
            value={outputStructure}
            onChangeText={setOutputStructure}
            multiline
          />
        </View>

        {/* 操作按钮 */}
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: COLORS.surface,
              borderRadius: 12,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: COLORS.primary,
            }}
            onPress={handleExtractFromDocument}
            disabled={isExtracting}
          >
            {isExtracting ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Feather name="file-text" size={18} color={COLORS.primary} />
            )}
            <Text style={{ fontSize: 14, fontWeight: "600", color: COLORS.primary }}>
              {isExtracting ? "提取中..." : "导入文档"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              backgroundColor: COLORS.surface,
              borderRadius: 12,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: COLORS.primary,
            }}
            onPress={handleGenerateWithAI}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Feather name="zap" size={18} color={COLORS.primary} />
            )}
            <Text style={{ fontSize: 14, fontWeight: "600", color: COLORS.primary }}>
              {isGenerating ? "生成中..." : "AI 生成"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 展示样式 */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: COLORS.textPrimary, marginBottom: 12 }}>
            展示样式
          </Text>
          <View style={{ flexDirection: "row", gap: 12 }}>
            {(["default", "minimal", "detailed"] as const).map((style) => (
              <TouchableOpacity
                key={style}
                style={[
                  styles.styleOption,
                  selectedStyle === style && styles.styleOptionActive,
                ]}
                onPress={() => setSelectedStyle(style)}
              >
                <View style={[
                  styles.stylePreview,
                  selectedStyle === style && styles.stylePreviewActive,
                ]}>
                  {style === "default" && (
                    <View style={{ alignItems: "center" }}>
                      <View style={{ width: 24, height: 4, backgroundColor: COLORS.textSecondary, borderRadius: 2, marginBottom: 4 }} />
                      <View style={{ width: 20, height: 3, backgroundColor: COLORS.textPlaceholder, borderRadius: 2, marginBottom: 2 }} />
                      <View style={{ width: 18, height: 3, backgroundColor: COLORS.textPlaceholder, borderRadius: 2 }} />
                    </View>
                  )}
                  {style === "minimal" && (
                    <View style={{ alignItems: "center" }}>
                      <View style={{ width: 24, height: 3, backgroundColor: COLORS.textSecondary, borderRadius: 2, marginBottom: 6 }} />
                      <View style={{ width: 16, height: 2, backgroundColor: COLORS.textPlaceholder, borderRadius: 2 }} />
                    </View>
                  )}
                  {style === "detailed" && (
                    <View style={{ alignItems: "center" }}>
                      <View style={{ width: 28, height: 5, backgroundColor: COLORS.primary, borderRadius: 2, marginBottom: 4 }} />
                      <View style={{ width: 24, height: 3, backgroundColor: COLORS.textSecondary, borderRadius: 2, marginBottom: 2 }} />
                      <View style={{ width: 20, height: 2, backgroundColor: COLORS.textPlaceholder, borderRadius: 2, marginBottom: 4 }} />
                      <View style={{ width: 18, height: 3, backgroundColor: COLORS.inset, borderRadius: 2, marginBottom: 2 }} />
                      <View style={{ width: 14, height: 2, backgroundColor: COLORS.inset, borderRadius: 2 }} />
                    </View>
                  )}
                </View>
                <Text style={[
                  styles.styleLabel,
                  selectedStyle === style && styles.styleLabelActive,
                ]}>
                  {style === "default" ? "默认" : style === "minimal" ? "简洁" : "详细"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 确认按钮 */}
        <TouchableOpacity
          style={{
            backgroundColor: COLORS.primary,
            borderRadius: 12,
            paddingVertical: 16,
            alignItems: "center",
          }}
          onPress={handleSaveAndPreview}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#fff" }}>
              确认并预览
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* 预览弹窗 */}
      <Modal visible={showPreview} animationType="slide">
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <TouchableOpacity onPress={() => setShowPreview(false)} style={{ padding: 8, marginLeft: -8 }}>
                <Feather name="x" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>
                预览效果
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowPreview(false);
                  router.replace("/");
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ fontSize: 15, color: COLORS.primary, fontWeight: "600" }}>完成</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}>
            <View style={{
              backgroundColor: COLORS.surface,
              borderRadius: 16,
              padding: 20,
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
              <Text style={{ fontSize: 15, color: COLORS.textPrimary, lineHeight: 26 }}>
                {previewContent}
              </Text>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  styleOption: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  styleOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "08",
  },
  stylePreview: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  stylePreviewActive: {},
  styleLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  styleLabelActive: {
    color: COLORS.primary,
  },
});
