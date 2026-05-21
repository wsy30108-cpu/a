import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { Screen } from '@/components/Screen';
import * as api from '@/utils/api';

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
};

// 身份选项
const IDENTITIES = [
  {
    id: 'researcher',
    name: '证券研究员',
    description: '专注行业研究、股票分析',
    icon: 'bar-chart-2',
    keywords: ['宏观经济', '行业分析', '上市公司', '财报解读', '政策动向'],
    sources: ['Wind资讯', '同花顺', '东方财富', '财新网'],
  },
  {
    id: 'tech-investor',
    name: '前沿科技投资人',
    description: '关注科技前沿、风险投资',
    icon: 'trending-up',
    keywords: ['人工智能', '半导体', '量子计算', '生物医药', '新能源'],
    sources: ['36氪', '虎嗅', '机器之心', '量子位'],
  },
  {
    id: 'fund-manager',
    name: '基金经理',
    description: '资产配置、组合管理',
    icon: 'briefcase',
    keywords: ['大类资产', '配置策略', '风险控制', '业绩归因', '市场展望'],
    sources: ['基金业协会', '晨星中国', '私募排排网', '中国基金报'],
  },
  {
    id: 'enterprise-boss',
    name: '企业决策者',
    description: '战略规划、商业决策',
    icon: 'target',
    keywords: ['商业模式', '竞争格局', '行业趋势', '政策红利', '技术变革'],
    sources: ['哈佛商业评论', '中欧商业评论', '经济观察报', '第一财经'],
  },
  {
    id: 'individual-investor',
    name: '个人投资者',
    description: '投资理财、财富增值',
    icon: 'dollar-sign',
    keywords: ['投资策略', '风险提示', '理财知识', '市场行情', '投资品种'],
    sources: ['雪球', '天天基金', '支付宝理财', '证券日报'],
  },
  {
    id: 'media-analyst',
    name: '媒体分析师',
    description: '新闻采编、内容创作',
    icon: 'edit-3',
    keywords: ['新闻热点', '舆论风向', '深度报道', '数据新闻', '行业观察'],
    sources: ['财新网', '界面新闻', '澎湃新闻', '钛媒体'],
  },
];

const ICON_MAP: Record<string, string> = {
  'bar-chart-2': 'bar-chart-2',
  'trending-up': 'trending-up',
  'briefcase': 'briefcase',
  'target': 'target',
  'dollar-sign': 'dollar-sign',
  'edit-3': 'edit-3',
};

interface OnboardingData {
  identity: typeof IDENTITIES[0] | null;
  keywords: string[];
  sources: { name: string; url: string }[];
}

export default function OnboardingScreen() {
  const router = useSafeRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    identity: null,
    keywords: [],
    sources: [],
  });
  const [customKeyword, setCustomKeyword] = useState('');
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');

  const steps = ['选择身份', '配置关键词', '添加信源', '完成设置'];

  const handleSelectIdentity = (identity: typeof IDENTITIES[0]) => {
    setData({
      ...data,
      identity,
      keywords: identity.keywords,
      sources: identity.sources.map(name => ({ name, url: '' })),
    });
    setStep(1);
  };

  const handleAddKeyword = () => {
    if (customKeyword.trim() && !data.keywords.includes(customKeyword.trim())) {
      setData({ ...data, keywords: [...data.keywords, customKeyword.trim()] });
      setCustomKeyword('');
    }
  };

  const handleRemoveKeyword = (keyword: string) => {
    setData({
      ...data,
      keywords: data.keywords.filter(k => k !== keyword),
    });
  };

  const handleAddSource = () => {
    if (newSourceName.trim()) {
      setData({
        ...data,
        sources: [...data.sources, { name: newSourceName.trim(), url: newSourceUrl.trim() }],
      });
      setNewSourceName('');
      setNewSourceUrl('');
    }
  };

  const handleRemoveSource = (index: number) => {
    setData({
      ...data,
      sources: data.sources.filter((_, i) => i !== index),
    });
  };

  const handleComplete = async () => {
    try {
      // 保存用户配置
      await api.completeOnboarding({
        identity: data.identity ? {
          id: data.identity.id,
          name: data.identity.name,
          description: data.identity.description,
          icon: data.identity.icon,
          recommendedKeywords: data.identity.keywords,
          recommendedSources: data.identity.sources.map(s => ({ name: s, url: '', category: '', description: '' })),
        } : undefined,
        keywords: data.keywords.map(w => ({ id: '', word: w, source: 'user' })),
        sources: data.sources.map((s, i) => ({ id: String(i), name: s.name, url: s.url, category: '', articleCount: 0 })),
        hasCompletedOnboarding: true,
      });
      router.replace('/');
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      router.replace('/');
    }
  };

  const renderStep0 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>选择你的身份</Text>
      <Text style={styles.stepSubtitle}>我们将根据你的身份推荐最合适的信息源</Text>
      <View style={styles.identityGrid}>
        {IDENTITIES.map((identity) => (
          <TouchableOpacity
            key={identity.id}
            style={[
              styles.identityCard,
              data.identity?.id === identity.id && styles.identityCardActive,
            ]}
            activeOpacity={0.8}
            onPress={() => handleSelectIdentity(identity)}
          >
            <View style={styles.identityIconContainer}>
              <Feather
                name={ICON_MAP[identity.icon] as any}
                size={24}
                color={data.identity?.id === identity.id ? '#fff' : COLORS.primary}
              />
            </View>
            <Text style={[styles.identityName, data.identity?.id === identity.id && styles.identityNameActive]}>
              {identity.name}
            </Text>
            <Text style={styles.identityDesc}>{identity.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep1 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.stepContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>配置关注关键词</Text>
        <Text style={styles.stepSubtitle}>
          基于「{data.identity?.name}」身份，已为你推荐以下关键词
        </Text>

        <View style={styles.keywordsContainer}>
          {data.keywords.map((keyword, index) => (
            <TouchableOpacity
              key={index}
              style={styles.keywordTag}
              onPress={() => handleRemoveKeyword(keyword)}
            >
              <Text style={styles.keywordText}>{keyword}</Text>
              <Feather name="x" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.addKeywordRow}>
          <TextInput
            style={styles.keywordInput}
            placeholder="添加自定义关键词"
            placeholderTextColor={COLORS.textPlaceholder}
            value={customKeyword}
            onChangeText={setCustomKeyword}
          />
          <TouchableOpacity style={styles.addKeywordButton} onPress={handleAddKeyword}>
            <Feather name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.keywordTip}>
          <Feather name="info" size={16} color={COLORS.textSecondary} />
          <Text style={styles.keywordTipText}>
            系统会根据这些关键词为你匹配相关度高、质量可靠的信息源
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.backButton} onPress={() => setStep(0)}>
          <Feather name="arrow-left" size={20} color={COLORS.textPrimary} />
          <Text style={styles.backButtonText}>上一步</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.nextButton} onPress={() => setStep(2)}>
          <Text style={styles.nextButtonText}>下一步</Text>
          <Feather name="arrow-right" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const renderStep2 = () => (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.stepContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>添加信息源</Text>
        <Text style={styles.stepSubtitle}>
          基于你的身份和关键词，为你推荐以下可靠信源
        </Text>

        <View style={styles.sourcesList}>
          {data.sources.map((source, index) => (
            <View key={index} style={styles.sourceItem}>
              <View style={styles.sourceIconContainer}>
                <Feather name="rss" size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.sourceName}>{source.name}</Text>
              <TouchableOpacity onPress={() => handleRemoveSource(index)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={styles.addSourceSection}>
          <Text style={styles.addSourceTitle}>手动添加信源</Text>
          <View style={styles.addSourceRow}>
            <TextInput
              style={[styles.sourceInput, { flex: 1 }]}
              placeholder="信源名称"
              placeholderTextColor={COLORS.textPlaceholder}
              value={newSourceName}
              onChangeText={setNewSourceName}
            />
          </View>
          <View style={styles.addSourceRow}>
            <TextInput
              style={[styles.sourceInput, { flex: 1 }]}
              placeholder="RSS地址（可选）"
              placeholderTextColor={COLORS.textPlaceholder}
              value={newSourceUrl}
              onChangeText={setNewSourceUrl}
              autoCapitalize="none"
              keyboardType="url"
            />
          </View>
          <TouchableOpacity style={styles.addSourceButton} onPress={handleAddSource}>
            <Feather name="plus" size={18} color={COLORS.primary} />
            <Text style={styles.addSourceButtonText}>添加</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.importButton}>
          <Feather name="upload" size={18} color={COLORS.primary} />
          <Text style={styles.importButtonText}>从Excel/Word导入</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
          <Feather name="arrow-left" size={20} color={COLORS.textPrimary} />
          <Text style={styles.backButtonText}>上一步</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.nextButton} onPress={() => setStep(3)}>
          <Text style={styles.nextButtonText}>完成</Text>
          <Feather name="check" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const renderStep3 = () => (
    <View style={styles.completeContent}>
      <View style={styles.completeIconContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.primaryEnd]}
          style={styles.completeIcon}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Feather name="check" size={40} color="#fff" />
        </LinearGradient>
      </View>
      <Text style={styles.completeTitle}>设置完成!</Text>
      <Text style={styles.completeSubtitle}>
        已为你配置{data.identity?.name}专属的信息空间
      </Text>

      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{data.keywords.length}</Text>
          <Text style={styles.summaryLabel}>关注关键词</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNumber}>{data.sources.length}</Text>
          <Text style={styles.summaryLabel}>订阅信源</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.startButton} onPress={handleComplete}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.primaryEnd]}
          style={styles.startButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={styles.startButtonText}>开始使用</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 0:
        return renderStep0();
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      default:
        return null;
    }
  };

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={['top']}>
      {/* Header */}
      {step < 3 && (
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
            <Feather name="x" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.stepsIndicator}>
            {steps.map((_, index) => (
              <View
                key={index}
                style={[styles.stepDot, index <= step && styles.stepDotActive]}
              />
            ))}
          </View>
          <View style={{ width: 40 }} />
        </View>
      )}

      {renderCurrentStep()}
    </Screen>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepsIndicator: {
    flexDirection: 'row',
    gap: 8,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.inset,
  },
  stepDotActive: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  stepTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 24,
  },
  identityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  identityCard: {
    width: (width - 52) / 2,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  identityCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(108, 99, 255, 0.05)',
  },
  identityIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(108, 99, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  identityName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  identityNameActive: {
    color: COLORS.primary,
  },
  identityDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  keywordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  keywordTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(108, 99, 255, 0.12)',
    borderRadius: 9999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  keywordText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  addKeywordRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  keywordInput: {
    flex: 1,
    backgroundColor: COLORS.inset,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  addKeywordButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keywordTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.inset,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  keywordTipText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  sourcesList: {
    gap: 10,
    marginBottom: 20,
  },
  sourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  sourceIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(108, 99, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  addSourceSection: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  addSourceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  addSourceRow: {
    marginBottom: 10,
  },
  sourceInput: {
    backgroundColor: COLORS.inset,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  addSourceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  addSourceButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
  },
  importButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  nextButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  completeContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  completeIconContainer: {
    marginBottom: 24,
  },
  completeIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  completeSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadowDark,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: COLORS.inset,
    marginHorizontal: 16,
  },
  summaryNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primary,
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  startButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  startButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
});
