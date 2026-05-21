import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import { Screen } from '@/components/Screen';
import { formatDate } from '@/utils/date';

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

// 模拟文章详情
const mockArticle = {
  id: '1',
  title: '人工智能在金融领域的应用前景分析',
  subtitle: '从技术验证到规模化部署的完整路径',
  source: '机器之心',
  sourceUrl: 'https://www.jiqizhixin.com',
  author: '李明',
  publishedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  readTime: 8,
  imageUrl: 'https://picsum.photos/800/400?random=301',
  heat: 15632,
  content: `
    人工智能技术正在深刻改变金融行业的运作方式。从风险管理到客户服务，从交易执行到合规监控，AI的应用场景日益丰富。

    ## 技术应用现状

    当前，金融机构在AI应用方面主要集中在以下几个领域：

    **1. 智能风控**
    通过机器学习模型对借款人的信用风险进行评估，可以更加精准地预测违约概率。相比传统评分卡模型，深度学习模型能够处理更多维度的数据，包括非结构化数据如社交媒体信息、地理位置数据等。

    **2. 智能投顾**
    基于AI的投资顾问服务可以根据用户的风险偏好、投资目标和市场状况，自动生成个性化的投资组合建议。这些系统能够实时监控市场变化，及时调整持仓结构。

    **3. 客户服务**
    智能客服机器人可以7×24小时响应客户咨询，处理常见问题解答、账户查询、交易引导等业务。部分机构已经开始使用语音助手提供更加自然的人机交互体验。

    ## 发展趋势

    展望未来，AI在金融领域的应用将呈现以下趋势：

    **1. 联邦学习普及**
    联邦学习技术可以在保护数据隐私的前提下，实现跨机构协作建模。这将有助于解决金融数据分散、难以整合的问题。

    **2. 可解释AI兴起**
    随着监管要求的提高，可解释AI将成为重要方向。金融机构需要向监管机构和客户解释AI决策的依据，增强透明度和可信度。

    **3. 边缘计算应用**
    在交易执行、欺诈检测等对时延敏感的场景，边缘计算可以实现本地化AI推理，降低网络延迟带来的风险。

    ## 挑战与建议

    尽管前景广阔，AI在金融领域的应用仍面临诸多挑战：

    - **数据质量问题**：金融数据的准确性和完整性直接影响AI模型的可靠性
    - **模型风险管理**：需要建立完善的模型验证和监控机制
    - **人才短缺**：复合型AI人才的培养需要时间
    - **监管合规**：不同地区对AI应用的监管要求存在差异

    建议金融机构在推进AI应用时，采取渐进式策略，先在特定场景进行试点，积累经验后再逐步推广。同时，应重视AI治理体系建设，确保技术应用的合规性和伦理性。
  `,
};

export default function FeedDetailScreen() {
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ id?: string }>();

  const handleShare = async () => {
    try {
      await Share.share({
        title: mockArticle.title,
        message: `${mockArticle.title}\n\n来源：${mockArticle.source}\n链接：${mockArticle.sourceUrl}`,
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  const handleOpenSource = () => {
    Linking.openURL(mockArticle.sourceUrl);
  };

  return (
    <Screen backgroundColor={COLORS.background} safeAreaEdges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Feather name="share" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="bookmark" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: mockArticle.imageUrl }}
            style={styles.heroImage}
            contentFit="cover"
          />
          <View style={styles.heroOverlay}>
            <View style={styles.hotBadge}>
              <Feather name="zap" size={14} color="#fff" />
              <Text style={styles.hotBadgeText}>{mockArticle.heat}</Text>
            </View>
          </View>
        </View>

        {/* Article Content */}
        <View style={styles.articleContainer}>
          <Text style={styles.articleTitle}>{mockArticle.title}</Text>
          {mockArticle.subtitle && (
            <Text style={styles.articleSubtitle}>{mockArticle.subtitle}</Text>
          )}

          {/* Meta Info */}
          <View style={styles.metaContainer}>
            <View style={styles.sourceBadge}>
              <Feather name="rss" size={14} color={COLORS.primary} />
              <Text style={styles.sourceText}>{mockArticle.source}</Text>
            </View>
            <View style={styles.metaDivider} />
            <Text style={styles.metaText}>{mockArticle.author}</Text>
            <View style={styles.metaDivider} />
            <Text style={styles.metaText}>{formatDate(mockArticle.publishedAt)}</Text>
            <View style={styles.metaDivider} />
            <Text style={styles.metaText}>{mockArticle.readTime}分钟阅读</Text>
          </View>

          {/* Content */}
          <View style={styles.contentContainer}>
            {mockArticle.content.split('\n\n').map((paragraph, index) => {
              if (paragraph.startsWith('## ')) {
                return (
                  <Text key={index} style={styles.heading2}>
                    {paragraph.replace('## ', '')}
                  </Text>
                );
              } else if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
                return (
                  <Text key={index} style={styles.boldText}>
                    {paragraph.replace(/\*\*/g, '')}
                  </Text>
                );
              } else if (paragraph.startsWith('**')) {
                // 处理加粗部分
                const parts = paragraph.split('**');
                return (
                  <Text key={index} style={styles.paragraph}>
                    {parts.map((part, i) => (
                      i % 2 === 1 ? <Text key={i} style={styles.boldInline}>{part}</Text> : part
                    ))}
                  </Text>
                );
              } else if (paragraph.startsWith('- ')) {
                const items = paragraph.split('\n');
                return (
                  <View key={index} style={styles.listContainer}>
                    {items.filter(item => item.startsWith('- ')).map((item, i) => (
                      <View key={i} style={styles.listItem}>
                        <View style={styles.bullet} />
                        <Text style={styles.listText}>{item.replace('- ', '')}</Text>
                      </View>
                    ))}
                  </View>
                );
              } else if (/^\d+\./.test(paragraph)) {
                // 数字列表
                const items = paragraph.split('\n');
                return (
                  <View key={index} style={styles.listContainer}>
                    {items.filter(item => /^\d+\./.test(item)).map((item, i) => (
                      <View key={i} style={styles.listItem}>
                        <Text style={styles.listNumber}>{i + 1}.</Text>
                        <Text style={styles.listText}>{item.replace(/^\d+\.\s*/, '')}</Text>
                      </View>
                    ))}
                  </View>
                );
              }
              return (
                <Text key={index} style={styles.paragraph}>
                  {paragraph}
                </Text>
              );
            })}
          </View>

          {/* Source Link */}
          <TouchableOpacity style={styles.sourceLink} onPress={handleOpenSource}>
            <View style={styles.sourceLinkIcon}>
              <Feather name="external-link" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.sourceLinkInfo}>
              <Text style={styles.sourceLinkTitle}>阅读原文</Text>
              <Text style={styles.sourceLinkUrl} numberOfLines={1}>{mockArticle.sourceUrl}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={COLORS.textPlaceholder} />
          </TouchableOpacity>

          {/* Tags */}
          <View style={styles.tagsContainer}>
            {['人工智能', '金融科技', '机器学习', '智能投顾'].map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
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
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroContainer: {
    height: 240,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  hotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hotBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  articleContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  articleTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 32,
    marginBottom: 8,
  },
  articleSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
    marginBottom: 16,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 24,
    gap: 8,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sourceText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  metaDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.inset,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  contentContainer: {
    marginBottom: 24,
  },
  heading2: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 20,
    marginBottom: 12,
  },
  boldText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  boldInline: {
    fontWeight: '700',
  },
  paragraph: {
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 26,
    marginBottom: 16,
  },
  listContainer: {
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingLeft: 8,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 8,
    marginRight: 10,
  },
  listNumber: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
    marginRight: 8,
  },
  listText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  sourceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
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
  sourceLinkIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sourceLinkInfo: {
    flex: 1,
    marginLeft: 12,
  },
  sourceLinkTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sourceLinkUrl: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
