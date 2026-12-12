/* public/ 下的静态资源一律用 BASE_URL 拼，子路径部署（vite build --base=/xxx/）
   时才会自动带上前缀，而不是跑到域名根。 */
const asset = (path) => `${import.meta.env.BASE_URL}${path}`;



/* 六首电子音乐的曲目数据 + 文案 */
export const TRACKS = [
  {
    id: "nevada",
    title: "Nevada",
    artist: "Vicetone & Cozi Zuehlsdorff",
    album: "收录于 EP《Nevada》",
    year: "2016",
    style: "Melodic Trap",
    tag: "MELODIC TRAP · 2016",
    accent: "#7fd4ff",
    cover: asset("covers/nevada.jpg"),
    src: asset("music/nevada.mp3"),
    lrc: asset("lyrics/nevada.lrc"),
    /* 由音频能量分析得到：50.0s 贝斯与鼓组同时进场，第一段 Drop 落下 */
    climax: 50.0,
    climaxNote: "贝斯与鼓组同时进场，第一段 Drop 落下",
    desc: "一段写给远方的温柔告白。Vicetone 用木吉他的清澈拨弦铺底，再把 Cozi 的嗓音托到合成器之上——副歌落下时，像车灯扫过荒漠公路的那一瞬。",
    longDesc: "《Nevada》最初只是 Vicetone 在巡演途中留下的一段旋律草稿。木吉他负责“远”，合成器负责“亮”，Cozi 的声线则被刻意留在比较干、比较近的位置——于是同一首歌里既有公路的空旷，也有在耳边说话的亲密。\n\n50 秒处贝斯与鼓组一起进场，前面所有的克制都在那一刻被换成了速度。它没有把情绪写成大起大落，而是让温柔本身成为一种推力。",
    note: "同名 EP 的主打，也是 Vicetone 从俱乐部硬派转向旋律化的分水岭。"
  },
  {
    id: "monody",
    title: "Monody",
    artist: "TheFatRat & Laura Brehm",
    album: "收录于专辑《Monody》",
    year: "2016",
    style: "Glitch Hop",
    tag: "GLITCH HOP · 2016",
    accent: "#b98cff",
    cover: asset("covers/monody.jpg"),
    src: asset("music/monody.mp3"),
    lrc: asset("lyrics/monody.lrc"),
    /* 52.6s 失真贝斯第一次砸下，是全曲最有辨识度的 Drop */
    climax: 52.6,
    climaxNote: "失真贝斯第一次砸下，招牌 Drop 登场",
    desc: "TheFatRat 最出名的一次爆发：钢琴与合唱先把门推开，重型失真贝斯随即砸下。前两分半没有人声，直到 2:48，Laura Brehm 才像从山雾里走出来一样开口。",
    longDesc: "TheFatRat 先用人声合唱与钢琴把场景铺到足够大，再让失真贝斯从低频里撞出来。真正难的是反差：前面越像电影配乐，Drop 越显得不讲道理。\n\n2 分 48 秒 Laura Brehm 的声音进来时，曲子已经从“远征”变成了“回望”。它常被拿去给游戏混剪当万能 BGM，原因也在这里——既有一往无前，也留了一点回头看的余地。",
    note: "常被拿去给游戏混剪当万能 BGM——副歌一响，就是「出征」两个字。"
  },
  {
    id: "endoftime",
    title: "End of Time",
    artist: "Alan Walker · K-391 · Ahrix",
    album: "收录于单曲《End of Time》",
    year: "2020",
    style: "Electro Pop",
    tag: "ELECTRO POP · 2020",
    accent: "#8ec5ff",
    cover: asset("covers/endoftime.jpg"),
    src: asset("music/endoftime.mp3"),
    lrc: asset("lyrics/endoftime.lrc"),
    /* 50.9s 副歌整体抬升，低频与主音一起推满 */
    climax: 50.9,
    climaxNote: "副歌整体抬升，锯齿波主音推满",
    desc: "三位北欧制作人的一次合流。Ahrix 的旧曲骨架被重新点亮，锯齿波主音像跑马灯一样推进，整首曲子都罩着 Alan Walker 标志性的冷色调。",
    longDesc: "《End of Time》的骨架来自 Ahrix 2013 年的《Nova》，Alan Walker 与 K-391 把它重新做成了更冷、更亮的一版。锯齿波主音像一条不断加速的传送带，副歌每抬一次，鼓组就更硬一分。\n\n它不追求复杂的和声，也不急着讲一个故事，而是把“向前”这件事重复到让人相信。三位制作人的痕迹都能听见，却谁也没有盖过谁。",
    note: "采样自 Ahrix 2013 年的《Nova》，算是一场跨越七年的接力。"
  },
  {
    id: "higher",
    title: "Higher",
    artist: "Tobu",
    album: "收录于单曲《Higher》",
    year: "2014",
    style: "Melodic House",
    tag: "MELODIC HOUSE · 2014",
    accent: "#7fe3d0",
    cover: asset("covers/higher.jpg"),
    src: asset("music/higher.mp3"),
    lrc: "",
    instrumental: true,
    /* 59.5s 第一段 Drop，钢琴动机被鼓组托起 */
    climax: 59.5,
    climaxNote: "第一段 Drop，钢琴动机被鼓组托起",
    desc: "干净的旋律、毫不掩饰的快乐。Tobu 把一段上扬的钢琴动机反复抬高，Drop 之后，整个世界都被调到更亮的色温。",
    longDesc: "《Higher》是 Tobu 最典型的“明亮配方”：钢琴先给出一个上扬的动机，鼓组随后把每一拍都垫高，Drop 并不炸，而是把空间整个打开。\n\n它没有隐藏的情绪，也没有需要解读的隐喻。这样的曲子很难被称作深刻，但它在一个需要确定的好心情的时刻，几乎从不出错。",
    note: "NCS 时代最常被引用的名字之一，也是很多人第一次接触电子乐的入口。"
  },
  {
    id: "fractures",
    title: "Fractures",
    artist: "ILLENIUM & Nevve",
    album: "收录于单曲《Fractures》",
    year: "2017",
    style: "Future Bass",
    tag: "FUTURE BASS · 2017",
    accent: "#ff9bc7",
    cover: asset("covers/fractures.jpg"),
    src: asset("music/fractures.mp3"),
    lrc: asset("lyrics/fractures.lrc"),
    /* 96.4s 全曲低频最饱满的一段，Future Bass 的副歌炸开 */
    climax: 96.4,
    climaxNote: "全曲低频最饱满的一段，副歌炸开",
    desc: "把心碎做成音色。ILLENIUM 的鼓组柔软得近乎坠落，Nevve 的声线在合成器的缝隙里裂开——副歌是向下的，却让人想再听一遍。",
    longDesc: "《Fractures》把 Future Bass 的“甜”和“痛”放在同一条旋律里。ILLENIUM 的鼓组刻意做得柔软，像每一次下坠都被接住；Nevve 的声线则留在合成器的缝隙里，不完全是哭腔，更像是在把一句话说完。\n\n96 秒附近低频铺满，整首歌的重量才真正落下来。它不劝人振作，只是承认裂痕存在，然后陪你在裂痕旁边坐一会儿。",
    note: "《Awake》时期的手笔，Future Bass 最擅长的那种「甜里带痛」。"
  },
  {
    id: "chinax",
    title: "China-X",
    artist: "徐梦圆",
    album: "收录于专辑《Change》",
    year: "2016",
    style: "Chinese Future Bass",
    tag: "CHINESE FUTURE BASS · 2016",
    accent: "#ff8a6b",
    cover: asset("covers/chinax.jpg"),
    src: asset("music/chinax.mp3"),
    lrc: "",
    instrumental: true,
    instrumentalText: "这首没有人声，把注意力交给古筝与低频。",
    /* 61.6s 古筝引子收束，第一段 Drop 把民族旋律托进电子鼓组 */
    climax: 61.6,
    climaxNote: "古筝引子收束，第一段 Drop 把民族旋律托进电子鼓组",
    desc: "古筝一拨，水墨就散开了。徐梦圆把五声音阶写进 Future Bass 的骨架：竹笛与琵琶在留白里起落，合成器铺出远山一样的低频，直到 Drop 落下，民族打击乐和电子鼓组撞在一起——东方旋律第一次被推得这么亮。",
    longDesc: "《China-X》的引子几乎是一幅水墨：古筝拨弦、竹笛留白，先把听者放进一个很安静的空间。徐梦圆没有把民乐当成采样装饰，而是让五声音阶承担主旋律，再用 Future Bass 的鼓组与低频把它托起来。\n\n1 分 01 秒，古筝的句子刚刚收住，Drop 就从下面顶上来。东方旋律没有变得“西化”，它只是第一次被推到了这么亮的地方——既有山水的留白，也有舞池的推力。",
    note: "《China-X》是徐梦圆「国风电子」系列里最出圈的一首，也让很多人第一次意识到：民乐不必被供在博物馆里，它可以在低音里跳舞。"
  }
];

/* ---------------------------------------------------------------------------
   隐藏曲目。

   它不进入 TRACKS，因此封面上的「六首」、页码、导航点都不会数到它；
   歌名 / 作者 / 专辑 / 封面 / 歌词全部从音频文件的 ID3 标签里读出来，
   这一页只有在尾页被解锁之后才会由 slides.js 创建。
   ------------------------------------------------------------------------- */
export const HIDDEN_TRACK = {
  id: "shiguang",
  title: "拾光",
  subtitle: "司凤版",
  artist: "Wu & Sun",
  album: "拾光(司凤版) · AI 生成",
  year: "2026",
  style: "EDM",
  bpm: "126–132",
  tag: "HIDDEN TRACK · AI 生成",
  accent: "#f0c469",
  cover: asset("covers/shiguang.jpg"),
  src: asset("music/shiguang.mp3"),
  lrc: asset("lyrics/shiguang.lrc"),
  /* 1:53.74 第一段副歌落下，四踩底鼓 + 合成铜管一起抬起来 */
  climax: 113.4,
  climaxNote: "第一段副歌落下，四踩底鼓把整首歌托起来",
  desc: "这一页不在节目单里。它是 AI 按一段 prompt 长出来的 EDM：砂纸一样的男中音、明亮的合成器拨弦、侧链推起的低频，126–132 BPM 的四踩底鼓。",
  longDesc: "人声是这段 prompt 里写得最细的部分：烟熏过、带粗砾边缘的男中音主唱，叠录成双轨的人声，胸声喊出来的 ad-lib、假声短啸，以及一串接一串的 scat。它要的不是「唱得准」，而是「唱得糙」。\n\n编曲同样被规定得很死：明亮的合成器拨弦与合成铜管压在侧链泵动的贝斯上，鼓点干脆；开头只留三句 scat，靠上扬的扫频与 impact 直接砸进副歌 drop。旋律、断句与曲式沿用上传的原始歌曲，AI 只负责换成电子的骨架——歌名、作者、封面与歌词原本就在音频标签里，这一页只是把它们读了出来。",
  note: "隐藏环节 · 想再看一遍：回到尾页敲下 shiguang，或连点三下「谢谢大家」。"
};

/* 生成这首曲子时用的 prompt，原样展示在隐藏页里 */
export const HIDDEN_PROMPT =
  "EDM; gruff smoky male baritone lead with stacked vocal doubles; bright synth-pluck arpeggios and synth brass over sidechained bass, punchy snare and crisp hi-hats; sidechain-pumped mix at a driving 126–132 BPM four-on-the-floor groove; short instrumental intro driven by rhythmic scat syllables and raw shout ad-libs, rising synth sweeps and impact-drop transitions into a big chorus drop; gritty raspy timbre, coarse gravelly edge, raw chest-voice ad-libs, falsetto yelps and rapid-fire scat runs. Short scat intro, three lines maximum. Single male lead only. Preserve the uploaded melody, phrasing and song structure.";
