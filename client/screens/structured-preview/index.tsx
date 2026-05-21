import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSafeRouter, useSafeSearchParams } from "@/hooks/useSafeRouter";
import { Feather } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { api } from "@/utils/api";
import { WebView } from "react-native-webview";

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

interface StructuredResult {
  id: string;
  configId: string;
  htmlContent: string;
  sourceArticles: string[];
  createdAt: string;
}

export default function StructuredPreviewScreen() {
  const router = useSafeRouter();
  const { resultId } = useSafeSearchParams<{ resultId?: string }>();
  const insets = useSafeAreaInsets();

  const [result, setResult] = useState<StructuredResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [htmlContent, setHtmlContent] = useState("");

  const fetchResult = useCallback(async () => {
    if (!resultId) return;
    
    try {
      const data = await api.get<StructuredResult>(`/api/v1/structured/results/${resultId}`);
      setResult(data);
      setHtmlContent(data.htmlContent);
    } catch (e) {
      console.warn("fetch result error", e);
    } finally {
      setLoading(false);
    }
  }, [resultId]);

  useFocusEffect(
    useCallback(() => {
      fetchResult();
    }, [fetchResult])
  );

  // 生成 HTML 内容
  const generateHtmlContent = () => {
    if (!result) return "";

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      padding: 20px;
      background-color: #F0F0F3;
      color: #2D3436;
      line-height: 1.8;
      font-size: 16px;
    }
    .container {
      max-width: 100%;
    }
    h1 {
      font-size: 22px;
      font-weight: 700;
      color: #2D3436;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid #6C63FF;
    }
    h2 {
      font-size: 18px;
      font-weight: 600;
      color: #6C63FF;
      margin-top: 24px;
      margin-bottom: 12px;
      padding-left: 12px;
      border-left: 4px solid #6C63FF;
    }
    h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2D3436;
      margin-top: 16px;
      margin-bottom: 8px;
    }
    p {
      margin-bottom: 12px;
      color: #636E72;
    }
    ul, ol {
      margin-left: 20px;
      margin-bottom: 16px;
    }
    li {
      margin-bottom: 8px;
      color: #636E72;
    }
    .highlight {
      background-color: #6C63FF15;
      padding: 12px 16px;
      border-radius: 8px;
      margin: 12px 0;
    }
    .source-tag {
      display: inline-block;
      background-color: #6C63FF;
      color: white;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 12px;
      margin-right: 8px;
      margin-bottom: 8px;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #E5E7EB;
      font-size: 13px;
      color: #B2BEC3;
      text-align: center;
    }
    blockquote {
      border-left: 4px solid #6C63FF;
      padding-left: 16px;
      margin: 16px 0;
      color: #636E72;
      font-style: italic;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
    }
    th, td {
      border: 1px solid #E5E7EB;
      padding: 10px 12px;
      text-align: left;
    }
    th {
      background-color: #6C63FF15;
      font-weight: 600;
      color: #6C63FF;
    }
  </style>
</head>
<body>
  <div class="container">
    ${result.htmlContent}
    <div class="footer">
      <p>信息来源：${result.sourceArticles.slice(0, 3).join("、")}${result.sourceArticles.length > 3 ? " 等" : ""}</p>
      <p>共引用 ${result.sourceArticles.length} 篇来源</p>
    </div>
  </div>
</body>
</html>
    `;
  };

  if (loading) {
    return (
      <Screen backgroundColor={COLORS.background} safeAreaEdges={["top"]}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 16, fontSize: 15, color: COLORS.textSecondary }}>
            加载中...
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={["top"]}>
      <View style={{ paddingTop: 12, paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: "700", color: COLORS.textPrimary }}>
            结构化内容
          </Text>
          <View style={{ width: 40 }} />
        </View>
      </View>

      {result && (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: insets.bottom }}>
          <View style={{ flex: 1, borderRadius: 16, overflow: "hidden", backgroundColor: COLORS.surface }}>
            <WebView
              source={{ html: generateHtmlContent() }}
              style={{ flex: 1 }}
              scrollEnabled={true}
              showsVerticalScrollIndicator={true}
              originWhitelist={["*"]}
            />
          </View>

          {/* 来源标签 */}
          {result.sourceArticles.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 }}>
                引用来源
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {result.sourceArticles.slice(0, 5).map((title, index) => (
                  <View
                    key={index}
                    style={{
                      backgroundColor: COLORS.surface,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                      marginRight: 8,
                      marginBottom: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary }} numberOfLines={1}>
                      {title.length > 20 ? title.slice(0, 20) + "..." : title}
                    </Text>
                  </View>
                ))}
                {result.sourceArticles.length > 5 && (
                  <View
                    style={{
                      backgroundColor: COLORS.primary + "15",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: COLORS.primary }}>
                      +{result.sourceArticles.length - 5} 更多
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({});
