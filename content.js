// 简历内容：在对应栏目更新文字、图片路径和链接。
const resumeContent = (() => {
  'use strict';

  const CDN_HOST = 'https://testingcf.jsdelivr.net';
  const GITHUB_COVER_BASE = CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/网站封面/';
  const GITHUB_HORIZONS_BASE = CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/Tech & Horizons/';
  
  const galleryCardsData = [
    {
      id: 1,
      title: "Highlights & Awards",
      coverImage: GITHUB_COVER_BASE + "cover1.jpg",
      link: "#highlights"
    },
    {
      id: 2,
      title: "Aircraft Fight AI",
      coverImage: GITHUB_COVER_BASE + "cover2.jpg",
      link: "https://aircraftfight.netlify.app/"
    },
    {
      id: 3,
      title: "One click triple connection",
      coverImage: GITHUB_COVER_BASE + "cover3.jpg",
      link: "#projects"
    },
    {
      id: 4,
      title: "Epic Tank Combat",
      coverImage: GITHUB_COVER_BASE + "cover4.jpg",
      link: "https://epictankcombat.netlify.app/"
    },
    {
      id: 5,
      title: "Robotics & Simulation",
      coverImage: GITHUB_COVER_BASE + "cover5.jpg",
      link: "#experience"
    },
    {
      id: 6,
      title: "Tech & Horizons",
      coverImage: "", // 按要求留空，后续补充封面图只需填入 GITHUB_COVER_BASE + "xxx.jpg"
      link: "#horizons"
    },
    {
      id: 7,
      title: "Skill Matrix",
      coverImage: GITHUB_COVER_BASE + "cover6.jpg",
      link: "#skills"
    },
    {
      id: 8,
      title: "AI Certifications",
      coverImage: GITHUB_COVER_BASE + "cover7.jpg",
      link: "#education"
    }
  ];

  const competitionImagesData = [
    { id: 1, tagClass: 'fail', tagText: '💥 撞墙超时试错 (24.89s)', title: '撞墙复盘图', subTitle: '撞墙超时试错 (24.89s)' },
    { id: 2, tagClass: 'success', tagText: '✨ 稳定通关 (17.31s)', title: '高光通关截图', subTitle: '稳定通关 (17.31s)' },
    { id: 3, tagClass: 'success', tagText: '✨ 稳定通关 (17.48s)', title: '高光通关截图', subTitle: '稳定通关 (17.48s)' },
    { id: 4, tagClass: 'success', tagText: '✨ 稳定通关 (17.53s)', title: '高光通关截图', subTitle: '稳定通关 (17.53s)' },
    { id: 5, tagClass: 'success', tagText: '✨ 稳定通关 (17.58s)', title: '高光通关截图', subTitle: '稳定通关 (17.58s)' },
    { id: 6, tagClass: 'success', tagText: '✨ position map', title: 'position map', subTitle: 'position map' },
    { id: 7, tagClass: 'success', tagText: '✨ 稳定通关 (17.96s)', title: '高光通关截图', subTitle: '稳定通关 (17.96s)' }
  ];

  // 10 张 AI 证书的元数据
  const aiCertsMeta = [
    { title: '人工智能训练师（高级）', org: '阿里达摩院 · 机器智能技术事业部', date: '2026.08.05', note: '证书编号 AIT260805183723000131 · 有效期至 2027.08.05', tag: 'AI 训练', tone: 'sunset' },
    { title: '人工智能训练师（初级）', org: '阿里达摩院 · 机器智能技术事业部', date: '2026.08.04', note: '证书编号 AIT260804161627000170 · 有效期至 2027.08.04', tag: 'AI 训练', tone: 'royal' },
    { title: 'AI+编程能力认证', org: 'Datawhale × 豆包 MarsCode', date: '2026.10.04', note: '证书编号 AICODING09208', tag: 'AI 编程' },
    { title: '智能体工程师', org: 'Datawhale × 科大讯飞', date: '2026.10', note: 'Datawhale Certification · 智能体方向', tag: 'Prompt' },
    { title: '大模型开发工程师', org: 'Datawhale × 浪潮信息', date: '2026.10', note: 'LLM Development Engineer · 源大模型', tag: '大模型' },
    { title: 'Prompt 工程师认证', org: '科大讯飞 · AI 大学堂', date: '2026.09.30', note: '证书编号 XFPROMPT721483', tag: 'Prompt' },
    { title: 'RAG 工程师认证', org: '科大讯飞 · AI 大学堂', date: '2026.10.01', note: '证书编号 XFRAG460056', tag: 'RAG' },
    { title: '人工智能初识微认证', org: '华为 · Huawei Certification', date: '2026.10.02', note: 'Certificate No. 03170501015620261003028840', tag: 'AI 基础' },
    { title: '微调工程师认证', org: '科大讯飞 · AI 大学堂', date: '2026.09.30', note: '证书编号 XFTUNING331231', tag: '微调' },
    { title: '智能体工程师认证', org: '科大讯飞 · AI 大学堂', date: '2026.09.30', note: '证书编号 XFAGENT999293', tag: 'Agent' }
  ];

  const generatedAiCertificates = aiCertsMeta.map((meta, index) => ({
    ...meta,
    certIndex: index + 1
  }));

  const resume = {
    highlights: [
      {
        value: '省奖 · 国赛入围',
        label: '第十九届先进机器人及仿真技术大赛',
        desc: '水中机器鱼仿真组 · 成绩稳定 17s · 2026.10 斩获国赛资格'
      },
      {
        value: '高级认证',
        label: '阿里达摩院人工智能训练师（高级）',
        desc: '2026.08.05 获证 · 证书编号 AIT260805183723000131'
      },
      {
        value: '2 款上线',
        label: 'Python 小游戏独立开发并部署',
        desc: '《飞机大战》《坦克大战》· trae + 强化学习思想'
      },
      {
        value: 'AI × 设计',
        label: '工业设计 · 智能产品方向',
        desc: '以材料认知与 AI 能力为底，聚焦 AI 驱动的智能硬件设计'
      },
      {
        value: '2 次完整',
        label: '校内科创实验全流程',
        desc: '热导率对比 · 电导率探究 · 误差分析与重复验证'
      },
      {
        value: '3 战全胜',
        label: '班级篮球队学生教练',
        desc: '赛前部署 + 临场调度 · 淘汰赛落后 12 分追至 2 分'
      }
    ],
    experience: [
      {
        id: 'research',
        label: '竞赛与科研',
        items: [
          {
            role: '省奖 · 国赛入围（水中机器鱼仿真组）',
            org: '第十九届先进机器人及仿真技术大赛',
            time: '2026.10',
            tags: ['动力学仿真', 'PID 参数整定', '工程试错闭环'],
            points: [
              '参与水中机器鱼仿真组别，针对复杂水下阻力环境与碰撞物理引擎进行受力模型复盘。',
              '经历无数次“撞墙”失败（仿真超时24s+），通过重新整定 PID 游动参数与位姿规划，最终将成绩稳定在 17s 级别。',
              '成功斩获省级奖项，并作为武汉理工大学代表队伍之一入围全国总决赛。'
            ],
            media: 'competition'
          },
          {
            role: '项目负责人 · 基于深度学习的建筑外墙损伤识别与交互原型设计（已立项）',
            org: '2026级本科生“大学第一课”创新创业训练项目 · 武汉理工大学',
            time: '2026.10',
            tags: ['大创项目', '项目负责人', '深度学习', '工业设计', '交互原型'],
            points: [
              '作为大一学生担任项目负责人，主导《基于深度学习的建筑外墙损伤识别与交互原型设计》创业项目，依托学校“大学第一课”创新创业训练项目平台完成申报并获批立项。',
              '负责技术调研与交互原型定义，围绕深度学习计算机视觉在建筑表观病害（外墙裂缝/脱落）识别中的应用，完成前期用户场景调研与系统交互方案设计。',
              '后续计划推进识别算法训练与手持/移动端交互原型开发，将深度学习与工业设计能力迁移至建筑工程安全巡检真实场景中。'
            ],
            media: 'startup'
          },
          {
            role: '实验小组成员',
            org: '华中师大一附中 · 校内科创',
            time: '【待补：时间】',
            tags: ['对比实验', '误差分析', '数据验证'],
            points: [
              '参与不同材料热导率对比实验方案设计，测量多种材料热导率并分析误差来源。',
              '四人小组分工协作，历时三周完成数据采集与校准，产出相对稳定的实验结果与误差分析结论。',
              '主导溶液浓度对电导率影响的探究实验，设计浓度梯度方案并记录电导率变化。',
              '中途因温度控制不严导致数据漂移，团队反复重做六组实验，最终找到浓度与电导率的变化规律。',
              '形成变量控制、重复验证与误差意识，理解“失败数据”同样能推动科研判断。'
            ]
          },
          {
            role: '观摩与趋势研究',
            org: '华中师大一附中 · 科技节',
            time: '高二',
            tags: ['工程直觉', '产业观察', '家国情怀'],
            points: [
              '亲历四旋翼无人机绕标飞行与水火箭气压释放升空，观察飞行响应速度与工程实现细节。',
              '持续关注中美贸易摩擦芯片断供、长鑫存储、长飞光纤等产业动态。',
              '将科技节“向上冲”的力量与国产技术攻坚“卡脖子”的韧劲建立关联，形成对工科科研的责任感共鸣。'
            ]
          }
        ]
      },
      {
        id: 'campus',
        label: '校园实践',
        items: [
          {
            role: '学生教练',
            org: '华中师大一附中 · 班级篮球队',
            time: '2024.04 – 2024.05',
            tags: ['团队协作', '临场决策', '领导力'],
            points: [
              '负责赛前对位策略与轮换方案设计，根据对手特点布置防守重点，临场调整轮换节奏。',
              '在淘汰赛最后十秒设计边线球战术，全队从落后 12 分追至只差 2 分，最终憾负冠军班。',
              '小组赛三战全胜；赛后全队凝聚力显著增强，形成“明年再来”的团队文化。',
              '在高压场景中兼顾倾听队友建议与关键时刻拿主意，积累可迁移至科研小组的协作与领导经验。'
            ]
          }
        ]
      }
    ],
    projects: [
      {
        name: '水下机器鱼仿真控制 (Fish427)',
        meta: '省级奖项 · 国赛入围 · 2026.10',
        stack: ['运动学建模', '路径规划', '参数调优', '仿真验证'],
        points: [
          '利用仿真平台进行机器鱼竞速测试，通过对水池三维坐标系的解析，合理规划折线与圆弧交错的运动轨迹。',
          '经历了数十次“撞墙”与仿真重启，每次失败都逆向推导机器鱼在水下的受力模型，验证控制算法在极端边界的表现。',
          '不断压榨机器鱼的性能极限，通过高频次微调控制参数，将单圈耗时从初期的 25s+ 压榨至 17s 级别，最终获得国赛入场券。'
        ],
        links: []
      },
      {
        name: '《飞机大战》独立开发',
        meta: '个人项目 · 2026.08',
        stack: ['Python', 'trae', '强化学习思想', '碰撞检测', '粒子动效'],
        points: [
          '为将 Python 与 AI 入门知识转化为“看得见、跑得起来”的完整作品，独立启动游戏开发。',
          '反复调试碰撞检测精度与敌机生成逻辑平衡性数十次，并添加背景音乐与粒子动效，提升可玩性。',
          '完成从设计、编码到部署的完整闭环，游戏已上线。'
        ],
        links: [{ label: '在线试玩', url: 'https://aircraftfight.netlify.app/' }]
      },
      {
        name: '《坦克大战》独立开发',
        meta: '个人项目 · 2026.08',
        stack: ['Python', 'trae', '敌方 AI 逻辑', '关卡节奏', '上线部署'],
        points: [
          '在《飞机大战》基础上挑战更复杂的敌方逻辑、碰撞判定与游戏节奏控制。',
          '独立完成核心玩法设计、代码编写与功能联调，持续优化敌机生成与平衡性参数。',
          '两款作品均实现从设计、编码到部署的完整闭环，游戏已上线。'
        ],
        links: [{ label: '在线试玩', url: 'https://epictankcombat.netlify.app/' }]
      },
      {
        name: '学科自学与知识库建设',
        meta: '个人 · 持续进行',
        stack: ['Python', 'NumPy', 'pandas', 'Obsidian', 'PPT'],
        points: [
          '系统自学 Python 基础语法及 NumPy、pandas、pyautogui 等常用库，完成 AI 入门在线课程。',
          '物理、数学采用推导式学习：从洛伦兹力微观机理推演电磁感应，导数压轴题尝试多种构造路径。',
          '用 PPT 整理思路、用 Obsidian 搭建个人知识库，形成“先扎根后生长”的学习路径。'
        ],
        links: []
      }
    ],
    // 新增：科技视野 (Tech & Horizons) 数据，直接对接 CDN_HOST 加速与 GitHub 仓库图片
    horizons: [
      {
        title: 'ACCON 2026 高端芯片产业创新发展大会',
        meta: '前沿技术交流 · 2026.10 · 中国光谷',
        badge: '✨ 前沿技术交流 (九宫格纪实)',
        tone: 'blue',
        img: GITHUB_HORIZONS_BASE + '前沿技术交流.jpg',
        tags: ['AI+半导体', '智能工艺与良率', '微服务四层架构', '光互联趋势'],
        points: [
          '参加 ACCON 2026 高端芯片产业创新发展大会，围绕“智启未来 创芯生态”深入观摩 AI 驱动半导体设计与制造研讨会及联合实验室揭牌仪式。',
          '现场学习 XMC 智能工艺与良率 AI 全局规划、分层解耦微服务四层架构，以及 AI Sense / AI Sight / AI Mind / AI APC 一站式智能平台。',
          '体悟“不为智能化而智能化，一切以解决真实业务问题为起点”的工程方法论，拓宽 AI 赋能硬件制造的产业视野。'
        ]
      },
      {
        title: '星城中心（AICC）· 校友企业实地参访',
        meta: '名企实地参访 · 2026 · 洪山城市会客厅',
        badge: '🏢 参观校友企业 (精选宫格)',
        tone: 'purple',
        img: GITHUB_HORIZONS_BASE + '参观校友企业.jpg',
        tags: ['人工智能研究中心', '智能建造平台', '空间与工业美学', '智能硬件材质'],
        points: [
          '实地参访星城中心（AICC）产业集聚区与洪山城市会客厅，考察头部科技企业、人工智能研究中心与创投孵化生态。',
          '深入云端路演厅、高空商务洽谈区以及现代智能家居/硬件材质展厅，直观感受数字孪生视觉与现代办公空间的人机工学设计。',
          '近距离观察智能厨电设备矩阵与工业材质样板展示，将课堂工业设计认知与真实商业空间、智能硬件落地建立连接。'
        ]
      }
    ],
    skills: [
      {
        group: '编程与人工智能',
        items: [
          { name: 'Python 基础与常用库（NumPy / pandas / pyautogui）', level: 85 },
          { name: 'trae + 强化学习思想 · 小游戏开发', level: 78 },
          { name: '碰撞检测 / 生成逻辑 / 粒子动效', level: 75 }
        ]
      },
      {
        group: '实验与科研',
        items: [
          { name: '对比实验设计与误差来源分析', level: 80 },
          { name: '变量控制与重复验证', level: 78 },
          { name: '小组分工协作与实验报告整理', level: 82 }
        ]
      },
      {
        group: '工具与知识管理',
        items: [
          { name: 'Obsidian 个人知识库', level: 88 },
          { name: 'PPT 思路整理与汇报', level: 85 },
          { name: '资料检索与在线课程自学', level: 86 }
        ]
      },
      {
        group: '学科基础',
        items: [
          { name: '物理 · 电磁感应 / 推导式学习', level: 85 },
          { name: '数学 · 导数与函数构造多路径分析', level: 82 },
          { name: '英语 · 【待补：高考 / 四六级 / 托福 / 雅思成绩】', level: 70 }
        ]
      }
    ],
    education: [
      {
        school: '武汉理工大学',
        degree: '本科',
        time: '2026 – 2030',
        lines: [
          '专业：工业设计【待补：学院 / 具体方向】',
          '核心课程：高等数学、英语、编程等核心课程深耕【待补：具体课程 / 成绩 / 年级排名】',
          '知识管理：用 PPT 整理思路，用 Obsidian 搭建个人知识库，持续沉淀课程笔记与项目文档',
          '发展规划：大一筑牢数理与编程基础并加入竞赛项目组；大二锚定专业方向，进入课题组承担子任务；长期继续读研深造，聚焦 AI 驱动的智能硬件设计，打通「材料—结构—交互」的完整链路'
        ]
      },
      {
        school: '华中师大一附中',
        degree: '高中',
        time: '2022 – 2025',
        lines: [
          '物理、数学投入较多，基础相对扎实；偏好“推导式”学习，面对陌生题型时更具迁移与拆解能力',
          '理解拔尖创新人才需“地基深、手脚勤”：数理基础与工程原理过硬，遇到瓶颈能追溯物理本质；同时亲手搭建实验、调试代码、分析失效数据，从实干中获得直觉'
        ]
      }
    ],
    // 其他文字类荣誉
    certificates: generatedAiCertificates.concat([
      {
        title: '作品上线',
        org: '个人项目 · 均已部署可访问',
        date: '2026.08',
        note: '《飞机大战》《坦克大战》两款独立开发小游戏',
        img: '',
        tag: '项目'
      },
      {
        title: '校内篮球联赛',
        org: '班级篮球队学生教练',
        date: '2024',
        note: '小组赛三战全胜；淘汰赛落后 12 分追至 2 分，并设计最后十秒边线球战术',
        img: '',
        tag: '体育'
      }
    ])
  };

  return { CDN_HOST, galleryCardsData, competitionImagesData, resume };
})();
