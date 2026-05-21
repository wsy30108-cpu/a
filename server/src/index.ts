import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import multer from "multer";

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

// ===================== Types =====================

interface Identity {
  id: string;
  name: string;
  description: string;
  icon: string;
  recommendedKeywords: string[];
  recommendedSources: { name: string; url: string; category: string; description: string }[];
}

interface Source {
  id: string;
  name: string;
  url: string;
  category: string;
  description?: string;
  favicon?: string;
  lastFetched?: string;
  articleCount: number;
}

interface Keyword {
  id: string;
  word: string;
  source: 'user' | 'system';
}

interface UserConfig {
  identity?: Identity;
  keywords: Keyword[];
  sources: Source[];
  hasCompletedOnboarding: boolean;
}

// ===================== 去重聚合文章模型 =====================
// 一条聚合文章 = 同一主题/事件，多条来源报道去重聚合
interface AggregatedArticle {
  id: string;
  title: string;
  summary: string;           // 要点摘要（综合多条来源）
  sources: SourceEntry[];    // 报道该事件的所有来源（已去重，按时间排序）
  publishedAt: string;       // 最新报道的时间
  heat: number;              // 综合热度
  category?: string;         // 分类
  imageUrl?: string;         // 配图
}

interface SourceEntry {
  name: string;
  url: string;
  time: string;              // 该来源报道的时间
}

// In-memory storage
let userConfig: UserConfig = {
  keywords: [],
  sources: [],
  hasCompletedOnboarding: false,
};

// ===================== Seed Data =====================

const identities: Identity[] = [
  {
    id: 'researcher',
    name: '证券研究员',
    description: '专注行业研究、股票分析',
    icon: 'bar-chart-2',
    recommendedKeywords: ['宏观经济', '行业分析', '上市公司', '财报解读', '政策动向'],
    recommendedSources: [
      { name: 'Wind资讯', url: 'https://www.wind.com.cn', category: '金融', description: '' },
      { name: '同花顺', url: 'https://www.10jqka.com.cn', category: '金融', description: '' },
      { name: '东方财富', url: 'https://www.eastmoney.com', category: '金融', description: '' },
      { name: '财新网', url: 'https://www.caixin.com', category: '财经', description: '' },
    ],
  },
  {
    id: 'tech-investor',
    name: '前沿科技投资人',
    description: '关注科技前沿、风险投资',
    icon: 'trending-up',
    recommendedKeywords: ['人工智能', '半导体', '量子计算', '生物医药', '新能源'],
    recommendedSources: [
      { name: '36氪', url: 'https://36kr.com', category: '科技', description: '' },
      { name: '虎嗅', url: 'https://www.huxiu.com', category: '科技', description: '' },
      { name: '机器之心', url: 'https://www.jiqizhixin.com', category: 'AI', description: '' },
      { name: '量子位', url: 'https://www.qbitai.com', category: 'AI', description: '' },
    ],
  },
  {
    id: 'fund-manager',
    name: '基金经理',
    description: '资产配置、组合管理',
    icon: 'briefcase',
    recommendedKeywords: ['大类资产', '配置策略', '风险控制', '业绩归因', '市场展望'],
    recommendedSources: [
      { name: '基金业协会', url: 'https://www.amac.org.cn', category: '基金', description: '' },
      { name: '晨星中国', url: 'https://www.morningstar.com.cn', category: '基金', description: '' },
      { name: '私募排排网', url: 'https://www.simuwang.com', category: '私募', description: '' },
      { name: '中国基金报', url: 'https://www.chnfund.com', category: '媒体', description: '' },
    ],
  },
  {
    id: 'enterprise-boss',
    name: '企业决策者',
    description: '战略规划、商业决策',
    icon: 'target',
    recommendedKeywords: ['商业模式', '竞争格局', '行业趋势', '政策红利', '技术变革'],
    recommendedSources: [
      { name: '哈佛商业评论', url: 'https://hbr.org', category: '管理', description: '' },
      { name: '中欧商业评论', url: 'https://www.cebrmagazine.com', category: '管理', description: '' },
      { name: '经济观察报', url: 'https://www.eeo.com.cn', category: '财经', description: '' },
      { name: '第一财经', url: 'https://www.yicai.com', category: '财经', description: '' },
    ],
  },
  {
    id: 'individual-investor',
    name: '个人投资者',
    description: '投资理财、财富增值',
    icon: 'dollar-sign',
    recommendedKeywords: ['投资策略', '风险提示', '理财知识', '市场行情', '投资品种'],
    recommendedSources: [
      { name: '雪球', url: 'https://xueqiu.com', category: '社区', description: '' },
      { name: '天天基金', url: 'https://fund.eastmoney.com', category: '基金', description: '' },
      { name: '支付宝理财', url: 'https://finance.alipay.com', category: '理财', description: '' },
      { name: '证券日报', url: 'http://www.zqrb.cn', category: '媒体', description: '' },
    ],
  },
  {
    id: 'media-analyst',
    name: '媒体分析师',
    description: '新闻采编、内容创作',
    icon: 'edit-3',
    recommendedKeywords: ['新闻热点', '舆论风向', '深度报道', '数据新闻', '行业观察'],
    recommendedSources: [
      { name: '财新网', url: 'https://www.caixin.com', category: '财经', description: '' },
      { name: '界面新闻', url: 'https://www.jiemian.com', category: '新闻', description: '' },
      { name: '澎湃新闻', url: 'https://www.thepaper.cn', category: '新闻', description: '' },
      { name: '钛媒体', url: 'https://www.tmtpost.com', category: '科技', description: '' },
    ],
  },
];

const industries = [
  { id: '1', name: '科技', icon: 'cpu', sourceCount: 128 },
  { id: '2', name: '金融', icon: 'trending-up', sourceCount: 89 },
  { id: '3', name: '医疗健康', icon: 'heart', sourceCount: 76 },
  { id: '4', name: '新能源', icon: 'sun', sourceCount: 65 },
  { id: '5', name: '消费', icon: 'shopping-bag', sourceCount: 54 },
  { id: '6', name: '教育', icon: 'book-open', sourceCount: 43 },
  { id: '7', name: '地产', icon: 'home', sourceCount: 38 },
  { id: '8', name: '制造', icon: 'tool', sourceCount: 35 },
];

// ===================== 去重聚合文章数据 =====================
// 模拟原始多源报道（同一主题有多家媒体报道）
const rawStories: {
  title: string;
  summary: string;
  sources: { name: string; url: string }[];
  baseTime: number;     // 基准时间偏移（分钟前）
  timeSpreads: number[]; // 各来源的时间偏移（分钟），相对于 baseTime
  heat: number;
  category?: string;
}[] = [
  {
    title: '央行发布最新货币政策报告，强调精准有力',
    summary: '报告提出稳健货币政策要保持流动性合理充裕，加大对实体经济的支持力度，同时防范化解金融风险。市场预期降准降息空间打开。',
    sources: [
      { name: '财经网', url: 'https://finance.caijing.com.cn' },
      { name: '证券时报', url: 'http://www.stcn.com' },
      { name: '财新网', url: 'https://www.caixin.com' },
    ],
    baseTime: 30,
    timeSpreads: [0, 15, 45],
    heat: 85620,
    category: '金融',
  },
  {
    title: 'AI芯片需求爆发，半导体行业迎来新一轮增长周期',
    summary: '英伟达、AMD等巨头发布新一代AI芯片，算力提升2倍以上。国内半导体设备国产化替代加速，产业链上下游企业订单饱满。',
    sources: [
      { name: '36氪', url: 'https://36kr.com' },
      { name: '机器之心', url: 'https://www.jiqizhixin.com' },
      { name: '半导体行业观察', url: 'https://www.semiinsights.com' },
    ],
    baseTime: 120,
    timeSpreads: [0, 30, 60],
    heat: 124530,
    category: '科技',
  },
  {
    title: '碳中和目标下清洁能源投资机遇凸显',
    summary: '光伏、风电装机量持续超预期，固态电池量产时间表明确，储能市场迎来爆发式增长。机构看好新能源板块长期投资价值。',
    sources: [
      { name: '虎嗅', url: 'https://www.huxiu.com' },
      { name: '钛媒体', url: 'https://www.tmtpost.com' },
      { name: '新能源汽车观察', url: 'https://www.nevobserver.com' },
    ],
    baseTime: 180,
    timeSpreads: [0, 25, 55],
    heat: 65320,
    category: '新能源',
  },
  {
    title: '量子计算商业化应用加速落地，金融医疗率先突破',
    summary: '量子计算在金融风控、药物分子模拟等场景取得实质性进展。多家科技巨头宣布量子计算云服务上线，产业进入加速期。',
    sources: [
      { name: '量子位', url: 'https://www.qbitai.com' },
      { name: 'InfoQ', url: 'https://www.infoq.cn' },
    ],
    baseTime: 240,
    timeSpreads: [0, 40],
    heat: 98710,
    category: '科技',
  },
  {
    title: '全球新能源汽车市场竞争格局生变，中国品牌出海加速',
    summary: '比亚迪、蔚来等中国品牌在欧洲、东南亚市场销量翻倍增长。欧盟对中国电动车加征关税影响有限，本地化建厂持续推进。',
    sources: [
      { name: '钛媒体', url: 'https://www.tmtpost.com' },
      { name: '汽车之家', url: 'https://www.autohome.com.cn' },
      { name: '第一电动', url: 'https://www.d1ev.com' },
    ],
    baseTime: 300,
    timeSpreads: [0, 20, 50],
    heat: 72340,
    category: '新能源',
  },
  {
    title: '数字人民币试点范围持续扩大，跨境支付场景取得新进展',
    summary: '数字人民币已覆盖26个试点地区，跨境贸易结算试点启动。香港与内地数字货币互联互通取得技术突破。',
    sources: [
      { name: '证券时报', url: 'http://www.stcn.com' },
      { name: '财经网', url: 'https://finance.caijing.com.cn' },
      { name: '21世纪经济报道', url: 'https://www.21jingji.com' },
    ],
    baseTime: 360,
    timeSpreads: [0, 10, 35],
    heat: 112340,
    category: '金融',
  },
  {
    title: '人工智能大模型监管框架逐步完善，安全可控成为发展关键词',
    summary: '相关部门正在制定AI大模型安全评估标准，对训练数据、算法透明度、内容安全提出明确要求。大型科技企业积极配合监管。',
    sources: [
      { name: '机器之心', url: 'https://www.jiqizhixin.com' },
      { name: '科技日报', url: 'https://www.stdaily.com' },
      { name: '虎嗅', url: 'https://www.huxiu.com' },
    ],
    baseTime: 420,
    timeSpreads: [0, 45, 90],
    heat: 156320,
    category: '政策',
  },
  {
    title: '生物医药创新药械审评加速，临床价值导向推动行业升级',
    summary: 'CDE发布多项指导原则，创新药上市审评时间大幅缩短。细胞治疗、基因编辑等前沿领域迎来政策红利。',
    sources: [
      { name: '医药观察', url: 'https://www.yyguancha.com' },
      { name: '生辉', url: 'https://www.shengahui.com' },
    ],
    baseTime: 480,
    timeSpreads: [0, 30],
    heat: 67890,
    category: '医疗',
  },
  {
    title: 'A股市场成交额突破2万亿，市场情绪持续回暖',
    summary: '两市成交额创年内新高，北向资金大幅流入。券商板块领涨，多家机构看好后续行情。',
    sources: [
      { name: '财经网', url: 'https://finance.caijing.com.cn' },
      { name: '东方财富', url: 'https://www.eastmoney.com' },
      { name: '同花顺', url: 'https://www.10jqka.com.cn' },
      { name: '证券日报', url: 'http://www.zqrb.cn' },
    ],
    baseTime: 10,
    timeSpreads: [0, 5, 12, 20],
    heat: 1568320,
    category: '股市',
  },
  {
    title: '多地取消住房限购政策，楼市调控松绑信号明显',
    summary: '继核心一二线城市放宽限购后，更多城市跟进。市场观望情绪浓厚，成交量有待观察。',
    sources: [
      { name: '房地产观察', url: 'https://www.realestatewatch.com' },
      { name: '财经网', url: 'https://finance.caijing.com.cn' },
    ],
    baseTime: 180,
    timeSpreads: [0, 15],
    heat: 768320,
    category: '地产',
  },
  {
    title: '医保谈判结果公布，多款创新药纳入医保目录',
    summary: '此次谈判价格降幅超预期，但以价换量空间打开。涉及肿瘤、罕见病等多个治疗领域。',
    sources: [
      { name: '医药时报', url: 'https://www.medtimes.com' },
      { name: '财新网', url: 'https://www.caixin.com' },
    ],
    baseTime: 240,
    timeSpreads: [0, 20],
    heat: 654320,
    category: '医疗',
  },
  {
    title: '人民币汇率波动引发关注，央行发声维稳',
    summary: '人民币对美元汇率短期承压，央行表示有充足工具应对汇率波动。外汇跨境资金流动总体平稳。',
    sources: [
      { name: '外汇市场', url: 'https://www.forexmarket.com' },
      { name: '证券时报', url: 'http://www.stcn.com' },
      { name: '21世纪经济报道', url: 'https://www.21jingji.com' },
    ],
    baseTime: 300,
    timeSpreads: [0, 25, 50],
    heat: 543210,
    category: '金融',
  },
  {
    title: '直播电商行业税收监管趋严，头部主播频被查税',
    summary: '税务部门加大对网红主播税务稽查力度，规范直播带货行业纳税行为。行业协会呼吁合规经营。',
    sources: [
      { name: '财经频道', url: 'https://finance.cctv.com' },
      { name: '界面新闻', url: 'https://www.jiemian.com' },
    ],
    baseTime: 360,
    timeSpreads: [0, 30],
    heat: 432100,
    category: '消费',
  },
  {
    title: '英伟达发布新一代AI芯片Blackwell，算力提升2.5倍',
    summary: '新架构针对大模型训练优化，能耗降低50%。微软、谷歌、Meta已下单，数据中心升级周期启动。',
    sources: [
      { name: '半导体行业观察', url: 'https://www.semiinsights.com' },
      { name: '36氪', url: 'https://36kr.com' },
      { name: '量子位', url: 'https://www.qbitai.com' },
    ],
    baseTime: 60,
    timeSpreads: [0, 20, 50],
    heat: 256320,
    category: '科技',
  },
  {
    title: 'OpenAI推出GPT-5预览版，多模态能力大幅增强',
    summary: '新模型支持视频理解、代码执行、实时推理等能力。API价格下调，开发者生态加速扩张。',
    sources: [
      { name: 'AI科技媒体', url: 'https://www.aitechmedia.com' },
      { name: '机器之心', url: 'https://www.jiqizhixin.com' },
    ],
    baseTime: 120,
    timeSpreads: [0, 15],
    heat: 189230,
    category: '科技',
  },
  {
    title: '固态电池量产时间表明确，续航1000公里成为可能',
    summary: '多家车企和电池厂商公布固态电池量产计划，能量密度提升50%以上。充电速度大幅提升。',
    sources: [
      { name: '新能源汽车观察', url: 'https://www.nevobserver.com' },
      { name: '汽车之家', url: 'https://www.autohome.com.cn' },
      { name: '钛媒体', url: 'https://www.tmtpost.com' },
    ],
    baseTime: 300,
    timeSpreads: [0, 30, 60],
    heat: 112340,
    category: '新能源',
  },
  {
    title: '合成生物学市场规模突破千亿，生物制造成新增长极',
    summary: '合成生物学在材料、医药、农业等领域应用加速。多家初创公司获得大额融资，产业资本加速布局。',
    sources: [
      { name: '生辉', url: 'https://www.shengahui.com' },
      { name: '医药观察', url: 'https://www.yyguancha.com' },
    ],
    baseTime: 360,
    timeSpreads: [0, 20],
    heat: 89340,
    category: '医疗',
  },
  {
    title: '脑机接口技术获FDA突破性认定，Neuralink开启临床试验',
    summary: '脑机接口在治疗瘫痪、帕金森等疾病方面取得进展。国内多个团队在非侵入式脑机接口领域实现突破。',
    sources: [
      { name: '医疗科技前沿', url: 'https://www.medtechfrontier.com' },
      { name: '量子位', url: 'https://www.qbitai.com' },
    ],
    baseTime: 240,
    timeSpreads: [0, 25],
    heat: 156320,
    category: '医疗',
  },
  {
    title: '室温超导研究再现突破，有望改写能源传输格局',
    summary: '中科院团队在新型氢化物材料中观测到室温超导现象。业内专家呼吁保持谨慎乐观，距离商业化仍有距离。',
    sources: [
      { name: '物理学报', url: 'https://wulixb.iphy.ac.cn' },
      { name: '量子位', url: 'https://www.qbitai.com' },
    ],
    baseTime: 480,
    timeSpreads: [0, 35],
    heat: 234560,
    category: '科技',
  },
  {
    title: '公募基金规模突破28万亿，权益类基金迎来发展机遇',
    summary: 'ETF规模持续增长，被动投资趋势明显。养老金第三支柱推动长期资金入市。',
    sources: [
      { name: '基金时报', url: 'https://www.fundtimes.com.cn' },
      { name: '晨星中国', url: 'https://www.morningstar.com.cn' },
      { name: '东方财富', url: 'https://www.eastmoney.com' },
    ],
    baseTime: 120,
    timeSpreads: [0, 10, 30],
    heat: 89340,
    category: '金融',
  },
];

// ===================== 构建聚合文章列表 =====================
function buildAggregatedArticles(stories: typeof rawStories): AggregatedArticle[] {
  return stories.map((story, index) => {
    const now = Date.now();

    // 构建多来源信息（按各来源的报道时间排序）
    const sources: SourceEntry[] = story.sources.map((s, i) => ({
      name: s.name,
      url: s.url,
      time: new Date(now - (story.baseTime + (story.timeSpreads[i] || 0)) * 60 * 1000).toISOString(),
    }));

    // 按时间排序，最新的在前
    sources.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

    return {
      id: `article-${index + 1}`,
      title: story.title,
      summary: story.summary,
      sources,
      publishedAt: sources[0].time, // 最新报道时间
      heat: story.heat,
      category: story.category,
      imageUrl: `https://picsum.photos/800/600?random=art${index + 1}`,
    };
  });
}

const aggregatedArticles = buildAggregatedArticles(rawStories);

// ===================== 行业文章（按行业分类的聚合文章） =====================
function getIndustryArticles(industryId: string): AggregatedArticle[] {
  const industryNames: Record<string, string[]> = {
    '1': ['科技', 'AI', '半导体'],
    '2': ['金融', '股市'],
    '3': ['医疗'],
    '4': ['新能源'],
    '5': ['消费'],
    '6': ['教育'],
    '7': ['地产'],
    '8': ['制造'],
  };
  const keywords = industryNames[industryId] || [];
  return aggregatedArticles.filter(a =>
    keywords.some(k => a.category?.includes(k) || a.title.includes(k))
  ).slice(0, 8);
}

// ===================== Routes =====================

// Health check
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all identities
app.get('/api/v1/identities', (req: Request, res: Response) => {
  res.json(identities);
});

// Get all industries
app.get('/api/v1/industries', (req: Request, res: Response) => {
  res.json(industries);
});

// Get industry sources
app.get('/api/v1/industries/:id/sources', (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const industrySources: Source[] = [
    { id: `${id}-1`, name: `${industries.find(i => i.id === id)?.name || '行业'}网`, url: 'https://example.com', category: industries.find(i => i.id === id)?.name || '', articleCount: Math.floor(Math.random() * 100) },
    { id: `${id}-2`, name: `${industries.find(i => i.id === id)?.name || '行业'}资讯`, url: 'https://example.com', category: industries.find(i => i.id === id)?.name || '', articleCount: Math.floor(Math.random() * 100) },
  ];
  res.json(industrySources);
});

// Get personal feed (聚合文章列表)
app.get('/api/v1/feed/personal', (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const start = (page - 1) * limit;
  const articles = aggregatedArticles.slice(start, start + limit);
  res.json({ articles, total: aggregatedArticles.length, page, limit });
});

// Get industry feed (聚合文章列表，按行业过滤)
app.get('/api/v1/feed/industry/:industryId', (req: Request, res: Response) => {
  const { industryId } = req.params as { industryId: string };
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const start = (page - 1) * limit;
  const articles = getIndustryArticles(industryId);
  const paged = articles.slice(start, start + limit);
  res.json({ articles: paged, total: articles.length, page, limit });
});

// Get public sentiments (按热度排序的聚合舆情)
app.get('/api/v1/sentiments', (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const start = (page - 1) * limit;
  // 按热度排序
  const sorted = [...aggregatedArticles].sort((a, b) => b.heat - a.heat);
  const sentiments = sorted.slice(start, start + limit);
  res.json({ articles: sentiments, total: sorted.length, page, limit });
});

// Get user config
app.get('/api/v1/user/config', (req: Request, res: Response) => {
  res.json(userConfig);
});

// Update user config
app.put('/api/v1/user/config', (req: Request, res: Response) => {
  const { identity, keywords, sources } = req.body;
  if (identity) userConfig.identity = identity;
  if (keywords) userConfig.keywords = keywords;
  if (sources) userConfig.sources = sources;
  res.json({ success: true, userConfig });
});

// Complete onboarding
app.post('/api/v1/user/onboarding', (req: Request, res: Response) => {
  const { identity, keywords, sources } = req.body;
  userConfig = {
    identity,
    keywords: keywords || [],
    sources: sources || [],
    hasCompletedOnboarding: true,
  };
  res.json({ success: true, userConfig });
});

// Import sources from file (Excel/Word)
app.post('/api/v1/sources/import', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传文件' });
      return;
    }

    // 模拟解析结果：从文件中提取信源
    const importedSources: Source[] = [
      { id: `import-${Date.now()}-1`, name: '导入信源1', url: '', category: '自定义', articleCount: 0 },
      { id: `import-${Date.now()}-2`, name: '导入信源2', url: '', category: '自定义', articleCount: 0 },
    ];

    userConfig.sources = [...userConfig.sources, ...importedSources];
    res.json({ success: true, sources: importedSources, message: '成功导入2个信源' });
  } catch (error) {
    res.status(500).json({ error: '导入失败' });
  }
});

// Import LLM SDK for structured processing
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

// ===================== 结构化配置存储 =====================
interface StructuredConfig {
  id: string;
  outputStructure: string;     // 输出结构（文字版本，可编辑）
  style?: string;              // 展示样式：default, minimal, detailed
  createdAt: string;
  updatedAt: string;
}

interface StructuredResult {
  id: string;
  configId: string;
  htmlContent: string;          // 生成的HTML内容
  sourceArticles: string[];    // 引用的文章标题
  createdAt: string;
}

let structuredConfigs: StructuredConfig[] = [];
let structuredResults: StructuredResult[] = [];

// ===================== 结构化处理 API =====================

// 获取结构化配置列表
app.get('/api/v1/structured/configs', (req: Request, res: Response) => {
  res.json({ configs: structuredConfigs });
});

// 获取单个结构化配置
app.get('/api/v1/structured/configs/:id', (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const config = structuredConfigs.find(c => c.id === id);
  if (!config) {
    res.status(404).json({ error: '配置不存在' });
    return;
  }
  res.json(config);
});

// 创建新的结构化配置
app.post('/api/v1/structured/configs', (req: Request, res: Response) => {
  const { outputStructure, style } = req.body;
  
  if (!outputStructure) {
    res.status(400).json({ error: '请提供输出结构' });
    return;
  }

  const newConfig: StructuredConfig = {
    id: `config-${Date.now()}`,
    outputStructure,
    style: style || 'default',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  structuredConfigs.push(newConfig);
  res.json({ success: true, config: newConfig });
});

// 更新结构化配置
app.put('/api/v1/structured/configs/:id', (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const index = structuredConfigs.findIndex(c => c.id === id);
  
  if (index === -1) {
    res.status(404).json({ error: '配置不存在' });
    return;
  }

  const { outputStructure, style } = req.body;
  
  structuredConfigs[index] = {
    ...structuredConfigs[index],
    outputStructure: outputStructure ?? structuredConfigs[index].outputStructure,
    style: style ?? structuredConfigs[index].style,
    updatedAt: new Date().toISOString(),
  };
  
  res.json({ success: true, config: structuredConfigs[index] });
});

// 删除结构化配置
app.delete('/api/v1/structured/configs/:id', (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const index = structuredConfigs.findIndex(c => c.id === id);
  
  if (index === -1) {
    res.status(404).json({ error: '配置不存在' });
    return;
  }

  structuredConfigs.splice(index, 1);
  res.json({ success: true });
});

// 从文档提取输出结构（使用 LLM）
app.post('/api/v1/structured/extract-structure', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传文档' });
      return;
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 将文件内容转为文本（这里简化处理，实际应根据文件类型解析）
    const fileContent = req.file.buffer.toString('utf-8');
    const truncatedContent = fileContent.slice(0, 10000); // 限制内容长度

    const systemPrompt = `你是一个专业的文档结构分析专家。你的任务是从用户提供的内容中提取核心结构和要点。

请按照以下JSON格式输出（仅输出JSON，不要其他内容）：
{
  "structure": "输出结构描述，使用中文，用竖线分隔各层级，例如：'一、基本信息|二、主要内容|三、关键要点|四、参考来源'"
}

分析要求：
1. 识别文档的主要章节和层级关系
2. 提取每个章节的核心内容
3. 保留关键的数据、名词、术语
4. 输出结构应该清晰、简洁，适合作为信息聚合的展示框架`;

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: `请分析以下文档内容，提取其输出结构：\n\n${truncatedContent}` },
    ];

    const response = await client.invoke(messages, { 
      model: "doubao-seed-2-0-pro-260215",
      temperature: 0.3 
    });

    // 解析 JSON 响应
    let extractedStructure = '';
    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        extractedStructure = parsed.structure || '';
      }
    } catch {
      extractedStructure = response.content;
    }

    res.json({ 
      success: true, 
      structure: extractedStructure || response.content 
    });
  } catch (error) {
    console.error('Extract structure error:', error);
    res.status(500).json({ error: '提取结构失败' });
  }
});

// 生成结构化内容（使用 LLM 根据配置的结构生成 HTML）
app.post('/api/v1/structured/generate', async (req: Request, res: Response) => {
  try {
    const { configId, articles } = req.body;

    const structuredConfig = structuredConfigs.find(c => c.id === configId);
    if (!structuredConfig) {
      res.status(404).json({ error: '配置不存在' });
      return;
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    const articlesContent = articles.map((a: AggregatedArticle, i: number) => 
      `[文章${i + 1}]\n标题: ${a.title}\n来源: ${a.sources.map(s => s.name).join(', ')}\n要点: ${a.summary}\n发布时间: ${a.publishedAt}`
    ).join('\n\n');

    const systemPrompt = `你是一个专业的信息结构化专家。请根据用户指定的输出结构，将多篇相关信息整理成结构化的HTML格式输出。

输出要求：
1. 使用语义化的HTML标签（h2, h3, p, ul, li, table 等）
2. 每个结构层级用清晰的标题标识
3. 内容要精炼，突出关键信息
4. 适当使用CSS样式内联（style属性），保持美观
5. 颜色使用柔和的薰衣草紫色系（主色 #6C63FF）
6. 只输出HTML内容，不要包含\`\`\`html等代码块标记

输出结构：${structuredConfig.outputStructure}`;

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: `请根据以上结构，将以下文章内容整理成结构化的HTML输出：\n\n${articlesContent}` },
    ];

    const response = await client.invoke(messages, { 
      model: "doubao-seed-2-0-pro-260215",
      temperature: 0.5 
    });

    // 创建结构化结果
    const result: StructuredResult = {
      id: `result-${Date.now()}`,
      configId,
      htmlContent: response.content.replace(/```html\n?|```\n?/g, ''), // 移除代码块标记
      sourceArticles: articles.map((a: AggregatedArticle) => a.title),
      createdAt: new Date().toISOString(),
    };
    
    structuredResults.push(result);

    res.json({ 
      success: true, 
      result 
    });
  } catch (error) {
    console.error('Generate structured content error:', error);
    res.status(500).json({ error: '生成结构化内容失败' });
  }
});

// 根据当前用户角色（identity）自动生成一版结构化页面
// 用于新用户首次进入"结构化"Tab 时的默认展示
app.post('/api/v1/structured/auto-generate-for-role', async (req: Request, res: Response) => {
  try {
    // 1. 取当前用户身份；如果还没完成 onboarding 则用一个通用角色兜底
    const identity = userConfig.identity;
    const roleName = identity?.name || '通用信息分析师';
    const roleDescription = identity?.description || '关注综合信息整理与分析';
    const roleKeywords = identity?.recommendedKeywords || userConfig.keywords.map(k => k.word);

    // 2. 取当前可用文章作为生成素材（按热度排序的若干篇）
    const sourceArticles = [...aggregatedArticles]
      .sort((a, b) => b.heat - a.heat)
      .slice(0, 10);

    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const llmConfig = new Config();
    const client = new LLMClient(llmConfig, customHeaders);

    // 3. 第一步：让 LLM 根据角色推断一个合适的输出结构
    const structurePrompt = `你是一个专业的信息架构师。请根据用户的职业角色和关注方向，设计一份**适合该角色阅读的结构化信息整理框架**。

输出要求：
1. 仅返回JSON，不要任何额外文字
2. JSON 格式如下：
{
  "structure": "一级标题1|一级标题2|一级标题3|一级标题4|一级标题5"
}
3. 使用竖线"|"分隔不同章节
4. 章节数量建议 4-6 个
5. 章节命名要符合该角色的专业语境，能体现其工作关注点
6. 使用中文`;

    const structureUserPrompt = `用户角色：${roleName}
角色说明：${roleDescription}
关注关键词：${roleKeywords.join('、') || '无'}

请为该角色设计一份用于每日信息整理的结构化框架。`;

    const structureResponse = await client.invoke([
      { role: 'system', content: structurePrompt },
      { role: 'user', content: structureUserPrompt },
    ], { model: 'doubao-seed-2-0-pro-260215', temperature: 0.4 });

    let outputStructure = '';
    try {
      const jsonMatch = structureResponse.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        outputStructure = JSON.parse(jsonMatch[0]).structure || '';
      }
    } catch {
      outputStructure = '';
    }
    if (!outputStructure) {
      outputStructure = '一、今日要闻速览|二、行业核心动态|三、关键数据与指标|四、深度洞察|五、信息来源';
    }

    const newConfig: StructuredConfig = {
      id: `config-${Date.now()}`,
      outputStructure,
      style: 'default',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    structuredConfigs.push(newConfig);

    // 4. 第二步：让 LLM 根据上述结构 + 当前文章生成 HTML
    const articlesContent = sourceArticles.map((a, i) =>
      `[文章${i + 1}]\n标题: ${a.title}\n来源: ${a.sources.map(s => s.name).join(', ')}\n要点: ${a.summary}\n发布时间: ${a.publishedAt}`
    ).join('\n\n');

    const generatePrompt = `你是一个专业的信息结构化专家，正在为一位"${roleName}"整理今日的信息聚合页面。

输出要求：
1. 使用语义化的HTML标签（h2, h3, p, ul, li, table 等）
2. 严格按照给定结构组织内容，每个一级标题对应一个 <h2> 段
3. 内容要贴合该角色的关注点，突出对其决策有价值的信息
4. 适当使用CSS样式内联（style属性），保持美观
5. 颜色使用柔和的薰衣草紫色系（主色 #6C63FF），背景白色
6. 只输出HTML内容，不要包含\`\`\`html等代码块标记
7. 顶部加一个简短的欢迎语，提示这是"为${roleName}定制的结构化信息聚合"

目标输出结构：${outputStructure}`;

    const generateResponse = await client.invoke([
      { role: 'system', content: generatePrompt },
      { role: 'user', content: `请根据以上结构和角色定位，把下面的文章整理成结构化HTML：\n\n${articlesContent}` },
    ], { model: 'doubao-seed-2-0-pro-260215', temperature: 0.5 });

    const result: StructuredResult = {
      id: `result-${Date.now()}`,
      configId: newConfig.id,
      htmlContent: generateResponse.content.replace(/```html\n?|```\n?/g, ''),
      sourceArticles: sourceArticles.map(a => a.title),
      createdAt: new Date().toISOString(),
    };
    structuredResults.push(result);

    res.json({ success: true, config: newConfig, result, role: roleName });
  } catch (error) {
    console.error('Auto generate for role error:', error);
    res.status(500).json({ error: '自动生成结构化页面失败' });
  }
});

// 获取结构化结果列表
app.get('/api/v1/structured/results', (req: Request, res: Response) => {
  const { configId } = req.query;
  let results = structuredResults;
  
  if (configId) {
    results = results.filter(r => r.configId === configId);
  }
  
  res.json({ results });
});

// 获取单个结构化结果
app.get('/api/v1/structured/results/:id', (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const result = structuredResults.find(r => r.id === id);
  
  if (!result) {
    res.status(404).json({ error: '结果不存在' });
    return;
  }
  
  res.json(result);
});

// Start server
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});