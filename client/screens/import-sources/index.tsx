import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { Screen } from '@/components/Screen';
import * as DocumentPicker from 'expo-document-picker';

// 柔和卡片风颜色
const COLORS = {
  primary: '#6C63FF',
  primaryEnd: '#896BFF',
  secondary: '#FF6584',
  background: '#F0F0F3',
  surface: '#F0F0F3',
  inset: '#E8E8EB',
  shadowDark: '#D1D9E6',
  shadowLight: '#FFFFFF',
  textPrimary: '#2D3436',
  textSecondary: '#636E72',
  textPlaceholder: '#B2BEC3',
  success: '#00B894',
  warning: '#FDCB6E',
};

export default function ImportSourcesScreen() {
  const router = useSafeRouter();
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedFile(result.assets[0].uri);
        setFileName(result.assets[0].name || '未命名文件');
      }
    } catch (error) {
      console.error('File picker error:', error);
      Alert.alert('错误', '无法选择文件，请重试');
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      Alert.alert('提示', '请先选择要导入的文件');
      return;
    }

    try {
      // 模拟导入过程
      Alert.alert('导入成功', '已成功导入 12 条信源配置', [
        { text: '确定', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('导入失败', '文件格式不正确或文件已损坏，请检查后重试');
    }
  };

  const handleDownloadTemplate = () => {
    Alert.alert(
      '下载模板',
      '系统将发送模板文件到您的设备',
      [
        { text: '取消', style: 'cancel' },
        { text: '下载', onPress: () => { /* handle download */ } }
      ]
    );
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setFileName(null);
  };

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>导入信源</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* 说明区域 */}
        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Feather name="info" size={20} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>支持的文件格式</Text>
            <Text style={styles.infoText}>
              {'\u2022'} Excel (.xlsx) - 推荐使用{'\n'}
              {'\u2022'} Word (.docx){'\n'}
              {'\u2022'} 文件需包含&quot;名称&quot;和&quot;地址&quot;两列
            </Text>
          </View>
        </View>

        {/* 模板下载 */}
        <TouchableOpacity style={styles.templateButton} onPress={handleDownloadTemplate}>
          <Feather name="download" size={20} color={COLORS.primary} />
          <Text style={styles.templateButtonText}>下载导入模板</Text>
        </TouchableOpacity>

        {/* 文件选择区域 */}
        <TouchableOpacity style={styles.uploadArea} onPress={handleSelectFile}>
          {selectedFile ? (
            <View style={styles.selectedFile}>
              <View style={styles.fileIconContainer}>
                <Feather name="file-text" size={32} color={COLORS.primary} />
              </View>
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>{fileName}</Text>
                <Text style={styles.fileStatus}>已选择</Text>
              </View>
              <TouchableOpacity onPress={handleClearFile}>
                <Feather name="x-circle" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.uploadPlaceholder}>
              <View style={styles.uploadIconContainer}>
                <Feather name="upload-cloud" size={40} color={COLORS.primary} />
              </View>
              <Text style={styles.uploadTitle}>点击选择文件</Text>
              <Text style={styles.uploadSubtitle}>或拖拽文件到此处</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* 格式说明 */}
        <View style={styles.formatInfo}>
          <Text style={styles.formatTitle}>Excel/Word 文件格式要求</Text>
          <View style={styles.formatTable}>
            <View style={styles.formatHeader}>
              <Text style={[styles.formatCell, { flex: 1 }]}>列名</Text>
              <Text style={[styles.formatCell, { flex: 2 }]}>说明</Text>
            </View>
            <View style={styles.formatRow}>
              <Text style={[styles.formatCell, { flex: 1 }]}>名称</Text>
              <Text style={[styles.formatCell, { flex: 2 }]}>信源名称，如&quot;财经网&quot;</Text>
            </View>
            <View style={styles.formatRow}>
              <Text style={[styles.formatCell, { flex: 1 }]}>地址</Text>
              <Text style={[styles.formatCell, { flex: 2 }]}>RSS地址或网页URL</Text>
            </View>
          </View>
        </View>

        {/* 导入按钮 */}
        <TouchableOpacity
          style={[styles.importButton, !selectedFile && styles.importButtonDisabled]}
          onPress={handleImport}
          disabled={!selectedFile}
        >
          <Text style={styles.importButtonText}>开始导入</Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

import { Platform } from 'react-native';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.background,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(108, 99, 255, 0.08)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(108, 99, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  templateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 20,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadowDark,
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  templateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  uploadArea: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.inset,
    minHeight: 160,
    marginBottom: 20,
    overflow: 'hidden',
  },
  uploadPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  uploadIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  uploadSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  selectedFile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  fileIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  fileStatus: {
    fontSize: 13,
    color: COLORS.success,
  },
  formatInfo: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  formatTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  formatTable: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  formatHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.inset,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  formatRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inset,
  },
  formatCell: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  importButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 20,
  },
  importButtonDisabled: {
    backgroundColor: COLORS.inset,
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
