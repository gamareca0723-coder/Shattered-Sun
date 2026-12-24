// 剧本和简历数据：改台词、种族、专业，只需要改这个文件
window.SCRIPT = {
  // 学长：title 是名字下面的小字；faces 是三种立绘（头像框里显示）
  senior: {
    name: '“学长”', title: '户籍局第九连 · 宝剑',
    faces: { normal: 'img/senior/senior-normal.png', laugh: 'img/senior/senior-laugh.png', closed: 'img/senior/senior-closed.png' }
  },
  player: { name: '“你”' },

  // 世界观介绍：横幅展开后，每点击一次出现一段。空字符串 '' 表示空一行（不占点击）
  intro: [
    '玛鲁玛里矿人帝国。顾名思义，是一个由“矿人”种族统治的帝国。一千年前，卡尔娅皇帝不愿再看到旧时代的统治者“法老”把矿人当作可消耗的生命，于是带着二十三位永生者镇压了法老，将他们封印在黄金宫之下。',
    '登基后，祂将部分权力分给了这些永生者，守护矿人的生活。',
    '如今，其中的二十二位被称为：大阿尔卡纳。',
    '',
    // 以下是主角这边的介绍
    '这些东西当然不是你需要在意的——毕竟你不想和你的一部分学长一样去考公加入阿尔卡纳们管理的局单位。对你来说最安稳的日子不过是在帝国的繁华城市伊留尔斯找一份工作，再买车买房。',
    '今天就是你从综合大学毕业的日子。户籍局的人会派术士来整合你们的简历，再投放到各个城市的人力资源部。',
    '你听说已经加入户籍局的一位学长将要负责你们大学伊留尔斯路线的简历投递。只要把握住这次机会，就能离梦想更进一步。'
  ],

  // 学长开场前的过场，每点击一次出一条：
  //   { say: 'senior', face: 'normal', text: '…' } 是学长说话（face 见上面 faces）
  //   { narr: '…' } 是居中的旁白
  scene: [
    { narr: '你深吸了一口气，向学长打招呼。ta正坐在座位上，将手里的简历封进袋子，还不忘抬眼看你。' },
    { say: 'senior', face: 'normal', text: '哦，是你啊。我们上一次见面已经过了很久了。' }
  ],

  opening: '真是不容易，能在八个学期内毕业辛苦你了。说起来你有什么目标公司吗？',

  // 三个选项：text 是选项，note 是选完后的旁白，expr 是决定的基础表情，reply 是学长的回答，face 是学长回答时的立绘
  options: [
    {
      text: '这年头好的公司不好找，在基础工资上有保险就行。',
      note: '你在比对了上几年毕业生的就业情况后决定还是现实一点，这是你的一贯作风。',
      expr: '面无表情',
      face: 'closed',
      reply: '别太灰心嘛，以你的实力绝对能被大厂录取的。来，这是简历表，几天后这一批就会被送到伊留尔斯去，看仔细填了！'
    },
    {
      text: '学长，看在三年的同学情面上我想找您求个内推！您认识xxx公司的HR对吧！（眨眼）',
      note: '对你来说大胆一点才是在这个世界正确的生存方法。',
      expr: '外向',
      face: 'laugh',
      reply: '你小子！虽然我不认识ta本人，但是我确实可以找人帮你一把。来，先填简历表，几天后这一批就会被送到伊留尔斯去，看仔细填了！'
    },
    {
      text: '我……我还没想好。',
      note: '当你需要做出重大决定时，你的本能会驱使你停止思考。',
      expr: '内向',
      face: 'closed',
      reply: '没关系，至少你可以在空窗期好好想想自己的选择，公司招人也需要时间。来，这是简历表，几天后这一批就会被送到伊留尔斯去，看仔细填了！'
    }
  ],
  noteSmall: '（该决定将影响人物立绘）',

  // 种族：points 是可自由分配的点数
  races: [
    { id: 'iron', name: '铁', type: '金属种 · 亲和金', points: 5, desc: '凭意识改变铁矿形态，可以临时造出武器或盾牌。',
      // 证件照立绘：键是序章选项决定的表情。其他种族画好后照这个格式加上 portraits 即可
      portraits: { '面无表情': 'img/portrait/iron-neutral.png', '外向': 'img/portrait/iron-outgoing.png', '内向': 'img/portrait/iron-introvert.png' } },
    { id: 'opal', name: '蛋白石', type: '宝石种 · 亲和水', points: 5, desc: '通过消耗自身精力对特定目标扭转伤势。',
      portraits: { '面无表情': 'img/portrait/opal-neutral.png', '外向': 'img/portrait/opal-outgoing.png', '内向': 'img/portrait/opal-introvert.png' } },
    { id: 'calcite', name: '方解石', type: '岩石种 · 亲和岩', points: 5, desc: '能扭曲外皮并伪装成别的种族。',
      portraits: { '面无表情': 'img/portrait/calcite-neutral.png', '外向': 'img/portrait/calcite-outgoing.png', '内向': 'img/portrait/calcite-introvert.png' } },
    { id: 'copper', name: '铜', type: '金属种 · 亲和金', points: 7, desc: '无专属能力，可分配点数+2。',
      portraits: { '面无表情': 'img/portrait/copper-neutral.png', '外向': 'img/portrait/copper-outgoing.png', '内向': 'img/portrait/copper-introvert.png' } }
  ],

  certs: ['金', '木', '水', '火', '岩'].map(x => ({ id: x, name: x + '属性', desc: `持有${x}属性的二级法术凭证，开局获得一个${x}属性技能。` })),

  // robe：这个专业的毕业服（叠在证件照立绘上）
  majors: [
    { id: 'pe', name: '体育与实战', stat: '体魄', robe: 'img/portrait/robe-gold.png' },
    { id: 'arc', name: '奥术工程', stat: '奥术', robe: 'img/portrait/robe-blue.png' },
    { id: 'law', name: '犯罪学与法学', stat: '洞察', robe: 'img/portrait/robe-green.png' },
    { id: 'soc', name: '社会学与咨询心理学', stat: '交涉', robe: 'img/portrait/robe-pink.png' },
    { id: 'phi', name: '哲学与占卜学', stat: '意志', robe: 'img/portrait/robe-red.png' }
  ],

  stats: [
    { id: '体魄', desc: '战斗、耐力和光泽上限。' },
    { id: '奥术', desc: '属性技能的强度和裂痕阈值。' },
    { id: '洞察', desc: '通过检定进行调查行动，以及察觉突袭。' },
    { id: '交涉', desc: '通过检定进行表演、游说、恐吓等行动。' },
    { id: '意志', desc: '通过判定抵抗污染与精神检定。' }
  ],
  statStart: 1, // 每项起始点数
  statMax: 5,   // 开局上限（不含专业加成）
  majorBonus: 2
};
