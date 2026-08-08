import type { StoryChoice, StoryScene } from './types'

/**
 * 本地故事引擎：内置随机历史时代卡池 + 上下文续写模板。
 * 作为大模型引擎不可用时的离线后备，保证游戏随时可玩。
 */

interface EraDef {
  era: string
  places: string[]
  npcs: string[]
  items: string[]
  threats: string[]
  openings: string[]
}

const ERAS: EraDef[] = [
  {
    era: '唐 · 天宝年间',
    places: ['长安城西市的胡商酒肆', '曲江池畔的画舫', '终南山脚下的驿亭'],
    npcs: ['一个自称来自撒马尔罕的胡商', '一位蒙着面纱的贵妇', '一个醉醺醺的金吾卫老兵'],
    items: ['半枚鱼形铜符', '一卷写满粟特文的羊皮', '一只鎏金香囊'],
    threats: ['巡夜的武侯铺兵丁', '杨国忠府上的私牙'],
    openings: [
      '你跌坐在{place}的阴影里，胸腔里还回荡着穿越的轰鸣。{npc}正死死盯着你奇装异服的打扮，而他手边放着{item}——那东西你莫名觉得眼熟。远处忽然响起{threat}的呼喝，火把正朝这边围拢。',
      '暴雨夜，你浑身湿透地闯进{place}。满屋的目光瞬间钉在你身上。角落里，{npc}缓缓站起身，将{item}收入袖中，低声道：「你来得比我算到的时辰，早了三天。」门外传来{threat}的砸门声。',
    ],
  },
  {
    era: '罗马共和国末期 · 凯撒遇刺当日',
    places: ['庞培剧场外的元老院门廊', '罗马广场的神庙台阶下', '台伯河畔的贫民巷'],
    npcs: ['一个裹着黑斗篷的年轻刺客', '凯撒府上逃出来的老奴隶', '一名百夫长'],
    items: ['一柄象牙柄匕首', '一封蜡封未拆的警告信', '一枚刻着布鲁图名字的戒指'],
    threats: ['搜捕同党的骑兵队', '群情激愤的平民暴民'],
    openings: [
      '你跌落在{place}冰凉的大理石地面上，鼻腔里充斥着铁锈般的血腥气。议员们正仓皇奔逃，{npc}就站在十步之外，脚边是{item}。他沙哑地开口：「你看到了，异乡人。」而{threat}已经从街角包抄过来。',
      '你在{place}的喧嚣中醒来，手里竟攥着{item}。{npc}一把揪住你的衣领：「这东西怎么会在你手里？！」周围人群开始骚动，{threat}正拨开人群逼近。',
    ],
  },
  {
    era: '文艺复兴 · 佛罗伦萨',
    places: ['美第奇府邸后巷的画室', '圣母百花大教堂的脚手架顶端', '阿诺河边的染坊'],
    npcs: ['一个自称莱昂纳多的年轻画师', '美第奇家的账房先生', '一位神情倨傲的修士'],
    items: ['一张画满奇异机械的草稿', '一小瓶磨成粉的群青颜料', '半页被撕下的账簿'],
    threats: ['萨沃纳罗拉的支持者', '美第奇家的护卫'],
    openings: [
      '你从一堆颜料桶之间爬起来，{place}里松节油的气味呛得你咳嗽。{npc}挑眉看着你这个不速之客，你脚边散落着{item}。窗外，{threat}正沿街盘查，火把的光晃过窗纸。',
      '黄昏的{place}，你扶着墙壁站稳，掌心多了一样东西——{item}。{npc}缓步走近，用意大利语飞快地说了一串，见你茫然，改用生硬的拉丁语：「帮我把这样东西送出城，报酬随你开。」{threat}已在桥头设卡。',
    ],
  },
  {
    era: '大航海时代 · 印度洋航线',
    places: ['葡萄牙卡拉维尔帆船的底舱', '果阿港的香料货栈', '莫桑比克海峡的无人沙洲'],
    npcs: ['独眼的大副', '被掳上船的阿拉伯领航员', '藏着秘密的年轻船医'],
    items: ['一张标注着未知海岸的海图', '一小袋丁香与肉豆蔻', '船长室的黄铜钥匙'],
    threats: ['正在逼近的风暴墙', '怀疑船上藏有私货的船长亲信'],
    openings: [
      '咸腥的海水劈头浇下，你在{place}里呛咳着醒来。{npc}用匕首挑起你的下巴打量，而你怀里死死揣着{item}。瞭望手忽然嘶吼——{threat}出现在天际线上。',
      '你蜷缩在{place}的阴影里，听着木板吱呀作响。{npc}蹲下身，压低声音：「今夜子时，船要变天了。你手里的{item}，恰好是关键。」舱外传来{threat}的动静。',
    ],
  },
  {
    era: '江户时代 · 元禄年间',
    places: ['江户浅草的戏棚后台', '两国桥下的船宿', '吉原游廓的巷口'],
    npcs: ['一个卸了妆的歌舞伎演员', '浪人打扮的独臂剑客', '当铺的老板娘'],
    items: ['一把短刀与半张绘有人像的纸', '一枚永乐通宝金币', '一封盖着陌生家纹的信'],
    threats: ['町奉行的捕吏', '浅草一带的旗本奴帮派'],
    openings: [
      '你跪在{place}的木地板上，满堂寂静。{npc}慢慢踱到你面前，指尖挑起你衣角异样的布料，目光落在你手边的{item}上。拉门忽然被拍响——是{threat}。',
      '夜雨。你躲进{place}，撞见了正在擦拭{item}的{npc}。他不动声色地把东西收起：「外来者，你的运气很坏，也可能很好。」巷口传来{threat}的锣声。',
    ],
  },
  {
    era: '工业革命 · 维多利亚时代的伦敦',
    places: ['白教堂区雾蒙蒙的窄巷', '水晶宫博览会的机器展厅', '泰晤士河码头的货仓'],
    npcs: ['叼着烟斗的报社记者', '眼神锐利的苏格兰场警探', '衣着体面的工厂主'],
    items: ['一台改良蒸汽阀的微缩模型', '一叠写着死者名单的剪报', '一枚从机器里拆下的异常齿轮'],
    threats: ['雾中尾随你的黑影', '工厂主雇来的打手'],
    openings: [
      '煤烟味的浓雾里，你在{place}的石板路上睁开眼。{npc}提着煤气灯凑近你的脸：「这个时间出现在这里的人，不是亡命徒，就是密探。」你摸到大衣口袋里的{item}。{threat}的脚步声由远及近。',
      '你在{place}的轰鸣声中惊醒，周围的机器喷吐着白汽。{npc}把你拽到立柱后面：「别出声！」你低头发现手里攥着{item}，而{threat}正在一排排机器间搜查。',
    ],
  },
  {
    era: '民国 · 1927年的上海',
    places: ['百乐门舞厅的后台', '十六铺码头的仓库', '法租界弄堂深处的印刷所'],
    npcs: ['旗袍开衩别着枪的舞女', '戴圆框眼镜的报馆编辑', '一口宁波腔的黄包车夫'],
    items: ['一卷未冲洗的胶卷', '半张被烧过的名单', '一把勃朗宁手枪'],
    threats: ['租界巡捕房的暗探', '青帮的打手'],
    openings: [
      '留声机的爵士乐戛然而止，你从{place}的杂物堆里坐起来，头痛欲裂。{npc}居高临下地看着你：「侬是啥人？为啥身上有{item}？」楼下传来{threat}的皮靴声。',
      '霓虹灯在雨里晕开，你扶着{place}的墙站稳，掌心里躺着{item}。{npc}闪身把你拉进暗处：「这东西沾着三条人命，你想清楚再拿。」{threat}正在街口封路盘查。',
    ],
  },
  {
    era: '古埃及 · 图坦卡蒙统治时期',
    places: ['底比斯王陵谷的工地', '尼罗河畔的纸莎草集市', '阿蒙神庙的柱厅阴影里'],
    npcs: ['手臂上刺着圣甲虫的祭司', '会说几句巴比伦话的努比亚奴隶', '年轻的王室书记官'],
    items: ['一块刻着圣书体的陶片', '一小罐没药', '一枚黄金圣甲虫护符'],
    threats: ['法老的陵墓卫队', '追查盗墓贼的监察官'],
    openings: [
      '灼热的风沙糊了满脸，你在{place}的阴影里醒来。{npc}举着油灯照你的脸，惊呼出声——你陌生的相貌和衣着显然超出了他的认知。他脚边放着{item}。{threat}正沿着甬道逼近。',
      '尼罗河的湿气里，你在{place}睁开眼，发现自己紧握着{item}。{npc}缓缓抽出短刀，又缓缓收起：「阿蒙神昨夜给了我一个梦。原来是你。」{threat}的喝问声从河堤上传来。',
    ],
  },
  {
    era: '古希腊 · 伯罗奔尼撒战争',
    places: ['雅典卫城脚下的陶工区', '比雷埃夫斯港的战船船坞', '德尔斐神庙外的橄榄林'],
    npcs: ['一个不断抛出问题挑衅路人的老哲人', '斯巴达装束的沉默武士', '贩卖情报的色雷斯奴隶'],
    items: ['一封送往斯巴达的密信', '半张悲剧剧作家的手稿', '一枚德拉克马银币'],
    threats: ['盘查可疑外乡人的雅典卫兵', '为密信而来的斯巴达密探'],
    openings: [
      '你在{place}的尘土里醒来，周围是用你听不懂的语言争吵的人群。{npc}蹲下来捏了捏你的衣袖料子，目光锐利：「这种织物不属于希腊世界。你是谁？」他手里掂着{item}。{threat}正向这边走来。',
      '橄榄油的香气中，你在{place}睁开眼。{npc}把{item}塞进你手里，急促地说：「拿着它跑，别回头——」话音未落，{threat}已经堵住了路口。',
    ],
  },
  {
    era: '冷战 · 1961年的柏林',
    places: ['腓特烈大街检查站旁的咖啡馆', '东柏林一处阁楼的暗室', '柏林墙工地的探照灯死角'],
    npcs: ['声称自己是语言学家的神秘女子', '缺了半根手指的西德司机', '总在擦拭眼镜的旧书商'],
    items: ['一本藏着微缩胶卷的护照', '半张过境通行证件', '一枚刻着双头鹰的袖扣'],
    threats: ['斯塔西的便衣', '正在封锁街区的边防军'],
    openings: [
      '你在{place}的角落里惊醒，墙上的日历写着1961年8月。{npc}把一份报纸推到你面前，遮住你过于惹眼的衣着，低声道：「墙三天前刚立起来。而你，恰好没有档案。」你口袋里装着{item}。{threat}走进了大门。',
      '探照灯扫过{place}，你贴着墙根屏住呼吸。{npc}拽着你的手腕钻进暗处：「有人出卖了今晚的名单。而你手里的{item}，现在是唯一的副本。」{threat}的犬吠声越来越近。',
    ],
  },
  {
    era: '北宋 · 汴京虹桥',
    places: ['虹桥下的脚店茶肆', '大相国寺的香药铺子', '汴河漕船的船舱里'],
    npcs: ['账房打扮却满身酒气的中年人', '唱诸宫调的女艺人', '腰悬木牌的皇城司亲事官'],
    items: ['一叠崭新的交子', '半幅临摹的《清明上河图》', '一只锁着的螺钿小匣'],
    threats: ['缉拿私铸交子的开封府衙役', '盯梢多日的厢军探子'],
    openings: [
      '你在{place}的人声鼎沸里站稳，满街茶香混着河风。{npc}凑过来低声道：「客官这身打扮，怕不是从画上走下来的？」你袖中滑出{item}。街口忽然一阵骚乱——{threat}正在拿人。',
      '你趴在{place}的矮桌上抬起头，面前放着{item}，旁边坐着似笑非笑的{npc}：「醒了？那咱们谈谈，这东西你是从哪儿得来的。」门外传来{threat}的梆子声。',
    ],
  },
  {
    era: '奥斯曼帝国 · 苏莱曼大帝时代',
    places: ['伊斯坦布尔大巴扎的地毯巷', '金角湾的桨帆船码头', '托普卡帕宫外墙的喷泉边'],
    npcs: ['会说五种语言的威尼斯商人', '深宫里出来的老宦官', '眼神桀骜的马穆鲁克骑兵'],
    items: ['一枚铸着苏莱曼花押的金币', '一卷波斯细密画', '一封写给法国国王的信'],
    threats: ['耶尼切里军团的巡逻队', '追查密信的宫廷密探'],
    openings: [
      '香料与熏香的气味里，你在{place}醒来。{npc}绕着你走了一圈，啧啧称奇：「法兰克人的脸，却穿着从没见过的衣裳。」他忽然压低声音，亮出{item}：「认得这个吗？」{threat}的呼喝声由远及近。',
      '你在{place}的水声里睁开眼，{npc}正用{item}敲着你的额头：「醒醒，麻烦精。全城都在找这东西的主人。」宣礼声之外，{threat}的脚步声踏碎了黄昏。',
    ],
  },
]

interface ContinuationDef {
  text: string
}

const CONTINUATIONS: ContinuationDef[] = [
  { text: '你选择{choice}。这个决定像投入深潭的石子，涟漪迅速扩散——{npc}盯着你的眼神变了，似乎重新估量你的斤两。当天夜里，{item}突然成了各方追逐的焦点，而{threat}比你预想中更早一步找上了门。' },
  { text: '你选择{choice}。起初一切顺利，可就在你以为脱身时，一个你从未见过的人拦住了去路，准确叫出了{item}的名目。原来{npc}早就把你卷进了一盘更大的棋局，而你刚刚亲手落下了关键一子。' },
  { text: '你选择{choice}。局势没有立刻变好，但你注意到了别人忽略的细节——{npc}言谈间反复回避的一个名字。顺着这条线，你发现{item}背后藏着足以颠覆{place}安宁的秘密，而{threat}已经嗅到了风声。' },
  { text: '你选择{choice}。代价来得比想象快：你被迫离开{place}，跟着{npc}钻进了这座城市更幽暗的褶皱里。途中他交底——{item}牵涉一桩陈年旧案，知情人这些年一个接一个地消失了。' },
  { text: '你选择{choice}。刀光擦着耳际掠过，你侥幸捡回半条命，却彻底暴露在了明处。{npc}替你挡下致命一击，手臂挂了彩：「现在你我是一根绳上的蚂蚱了。」{item}的秘密，再没有退路可查。' },
  { text: '你选择{choice}。出乎意料，对方竟真的接下了你的条件。交易达成的那一刻，{npc}却悄悄塞给你一句警告：「事成之后，立刻离开{place}，别相信任何人——包括我。」' },
  { text: '你选择{choice}。漫长的周旋中你拼凑出真相的一角：{item}本是{npc}亡故至交的遗物，而{threat}正是当年灭口的元凶。旧账未清，新局已开，所有人都在等你表态。' },
  { text: '你选择{choice}。事情急转直下——{npc}失踪了，只在{place}留下一串仓促的血脚印和{item}。{threat}封锁了所有出路，现在，弄清楚他去了哪里的线索，只剩你脑子里那些没拼完的碎片。' },
  { text: '你选择{choice}。破晓时分，你潜回{place}，终于撞破了那场秘密会面——{npc}与{threat}竟是一伙的。但怪异的是，他们争吵的核心不是除掉你，而是「该不该把真相告诉他」。' },
  { text: '你选择{choice}。你被逼进了绝路，却又在绝路里发现了一道暗门。门后的密室堆满了与{item}同源的物件——你这才明白，卷入这场漩涡的异乡人，远不止你一个。' },
]

const ENDINGS: { text: string; tone: string }[] = [
  { text: '尘埃落定。你把{item}永远留在了这个时代——有些力量不该被任何人掌握，包括你自己。当{threat}的阴谋在你手中土崩瓦解，{place}的天空第一次显出真正的清明。{npc}在送别时欲言又止，最终只是郑重一揖，那个动作里盛着太多无法言说的东西。你没有留下名字，也没有带走任何凭证。时空的裂缝在你身后缓缓合拢前，你回头望了最后一眼{place}的万家灯火——它们会照常亮起、熄灭，再亮起，仿佛什么都不曾发生。可你清楚，这条时间线的走向，已经因为一个不该出现的人，悄悄拐进了另一条河道。史书不会记载你，但风会记得，雨会记得，那个曾在阴影里为你挡过一箭的人，会用余生记得。【结局：无名之辈】', tone: 'triumph' },
  { text: '真相大白的那一夜，{threat}的阴谋在你手中瓦解，可代价是{npc}永远倒在了{place}的晨光里。你跪在他身旁，怀里那件染血的{item}变得滚烫，又一点点冷下去。他想说的最后一句话被风吞没，只留下一个没能完成的口型。你抱着{item}站在时空裂缝前，第一次认真地犹豫要不要回去——回到那个安全、平淡、却没有他的世界。最终你把这段记忆连同遗物一起带走，不是因为释怀，而是因为这是你唯一能为他做的事。晨雾漫上来，遮住了{place}的轮廓，也遮住了你脸上来不及擦去的痕迹。从此你的时间里多了一道裂缝，别人看不见，却每逢雨夜都在隐隐作痛。【结局：带不走的故友】', tone: 'bitter' },
  { text: '你机关算尽，却在最后一步棋看错了人心。{npc}笑着收起{item}，向你揭穿了这场从头到尾的骗局——原来你所以为的每一次死里逃生，都不过是他精心安排的桥段。愤怒、屈辱、不甘一齐涌上喉头，可你连质问的机会都没有。就在他转身离去的那一瞬，时空裂缝毫无征兆地开启，像一只不耐烦的手，把你连人带满腹的憋屈一起抛回了原来的世界。你重重跌回熟悉的房间，{item}、{place}、{npc}那个意味深长的微笑，统统消失得无影无踪。第二天你翻开史书，字里行间工笔如常，没有一行提到你。只有你自己知道，那段历史背后藏着一个你至今没想通的真相——而它，或许永远没有答案了。【结局：棋差一着】', tone: 'ironic' },
  { text: '当回到自己时代的机会终于出现，那道熟悉的裂缝就在眼前静静张开，你却松开了手。这里有未了的事、放不下的人，还有一段已经真真切切开始的人生，比任何"回去"都更像是活着。{npc}惊诧地看着你收起{item}、转身走回{place}的烟火深处，半天只挤出一句话："你想清楚了？"你没有回头，只是点了点头。从此，史书的字缝间多了一个查无来处的传说：有人说见过一个装束古怪的异乡人，有人说他握着能改天换地的宝物，却谁也说不清他究竟从哪来、往哪去。你把自己活成了{place}最深的一个秘密，与这个时代一起老去。偶尔夜深，你会摸出那件{item}摩挲片刻，然后笑着把它收回怀里——此心安处，便是故乡。【结局：此心安处】', tone: 'stay' },
]

const CHOICE_POOL: { label: (s: LocalState) => string; hint: string }[] = [
  { label: (s) => `正面质问${s.npcShort}`, hint: '当面摊牌或能逼出真相，但对方的底牌无人知晓' },
  { label: (s) => `暗中调查${s.itemShort}的来历`, hint: '顺藤摸瓜也许触及核心，幕后之人或已察觉你的动静' },
  { label: (s) => `先离开${s.placeShort}避避风头`, hint: '暂避锋芒换得喘息，退路上是否有人等候尚未可知' },
  { label: (s) => `设法与${s.npcShort}做一笔交易`, hint: '各取所需看似双赢，对方真正想要的却藏在话外' },
  { label: (s) => `把${s.itemShort}献给${s.threatShort}邀功`, hint: '一张投名状换来靠山，背叛的代价却在暗中悄然累积' },
  { label: (s) => `毁掉${s.itemShort}以绝后患`, hint: '斩断祸根或能脱身，被毁之物背后还牵连着谁仍是谜' },
  { label: () => `假意顺从，暗中记下一切`, hint: '隐忍蛰伏伺机而动，真假难辨间你或许已被反向试探' },
  { label: (s) => `声东击西，引开${s.threatShort}`, hint: '诱敌深入制造破绽，被引开的目标可能比想象更难缠' },
]

/** 细节句池：为每段剧情追加一处神态、感官或心理描写，增强故事感，亦用于补足字数 */
const DETAILS: string[] = [
  '你注意到{npc}说这话时，指尖一直在无意识地摩挲着衣角——那是强作镇定的人才有的小动作。这让你隐约确信：他知道得远比说出口的多。',
  '远处更声隐隐传来，你忽然意识到，自己对这个时代的了解全都来自书本，而书本从没告诉过你，置身其中是这种滋味——连空气都沉甸甸地压在皮肤上。',
  '风从{place}的缝隙里灌进来，你攥了攥拳。不管接下来要面对什么，你已经没有置身事外的余地了；退路，早在你落地的那一刻就已断绝。',
  '{npc}的眼神在你和{item}之间来回扫了两遍，像是在重新掂量你的分量，也像是在下一个很大的决心。那种目光让你后背发凉。',
  '你的心跳得厉害。历史的洪流就在耳边轰隆作响，而你——一个本不该存在的异乡人——正站在漩涡的正中央，稍有不慎就会被吞得骨头都不剩。',
  '这一刻你忽然想起，史书里只记载了结局，却从未写过这些人此刻脸上的表情。而你正在看着，看着一段尚未被书写的历史在眼前发抖。',
  '汗水顺着你的脊背滑下。{threat}的阴影仍在不远处游荡，任何一步走错，都可能让你永远留在这个时代，变成一具无人认领的尸首。',
  '你不动声色地把{item}往怀里又掖了掖。直觉告诉你，接下来的每一步，都比刚才更危险；而你能完全信任的人，或许一个都没有。',
  '灯火摇曳，把{npc}的影子拉得忽长忽短，像一头蛰伏的兽。你忽然分不清，眼前这个人究竟是引你出渊的绳，还是推你入坑的手。',
  '{place}的喧嚣隔着层层墙壁传来，恍如隔世。你深吸一口气，把恐惧压回心底——在这里，犹豫一瞬，代价可能就是再也回不去。',
]

/** 发展段池：为每回追加一段含对话与冲突升级的正文，确保达到字数与小说感 */
const DEVELOPMENTS: string[] = [
  '{npc}忽然按住你的肩膀，压低声音：「别出声，跟我来。」你还没反应过来，{threat}的呼喝声已在街角炸响。他猛地把你拽进阴影，指节发白地扣住你的手腕，眼神里没有半点玩笑：「你手里那{item}，今晚之前必须有个去处，否则明天的太阳你见不到。」',
  '「你究竟从哪来的？」{npc}盯着你古怪的衣着，语气骤然凌厉，手已悄悄摸向腰间。你张口想编个借口，喉咙却像被什么堵住。与此同时，{threat}整齐的脚步声正从长街另一头包抄过来，火把的光一跳一跳地舔近。',
  '{npc}将{item}塞进你怀里，语速飞快：「听着，这东西绝不能落在{threat}手里，否则你我都没命。」他的手在发抖，分不清是恐惧还是压抑的愤怒。你触到{item}的瞬间，掌心传来一阵不属于这个时代的冰凉——它似乎认得你。',
  '四周陡然安静得可怕，连风都屏住了呼吸。{npc}贴近你耳畔，气息灼热：「他们已经知道你在这里。要么跟我走，要么——」话音未落，一截断箭钉在你脚边的木板上，尾羽还在嗡嗡颤动，离你的靴尖不过一寸。',
  '「成交？」{npc}伸出手，脸上的笑意却没达眼底。你握住{item}的指尖发凉——这分明是一场赌局，而筹码是你这条本就不属于这里的命。窗外，{threat}的灯火一盏接一盏亮起，像一张正在收紧的网，一寸寸吃掉你们最后的退路。',
  '{npc}退后半步，重新打量你，像在估量一件来路不明的货物：「既然{item}选中了你，那我也只能信命。」他冷笑一声，目光扫过你陌生的装束，「但记住，在这座城里，信错一个人的代价，你这条命付不起第二次。」',
  '你还没喘匀气，{npc}已挡在你身前，冲黑暗低喝：「是我的人。」对方迟疑了一瞬，刀光却没收回。{threat}的包围网迟迟没有合拢——他们在等，等一个你看不见的人发话，而那个人，似乎比你更想要你怀里的{item}。',
  '「来不及解释了。」{npc}一把扯下你身上最惹眼的物件，用一件旧斗篷将你从头裹到脚：「{threat}不会给你第二次机会。从现在起，照我说的做，多一个字都别说。」斗篷上有陈年的血腥气，你不知道它的上一任主人遭遇了什么。',
  '{npc}忽然停下，侧耳听了听，脸色骤变：「不对，人比我想的多。」他回头看你，眼里闪过一丝你读不懂的复杂：「你带来的不只是{item}，还有一整笔旧账。现在想抽身，已经晚了。」远处，{threat}的号角声闷雷般滚过夜空。',
  '你刚想开口，{npc}却先笑了，笑得有些苦：「别问我是敌是友——在这件事里，没有谁能说得清。」他指了指你手里的{item}，又指了指{place}深处的黑暗：「真正的麻烦，还在那儿等着。而我们，只能往前走。」',
]

/** 结局收束段池：终章追加一段余韵收尾，凑足字数与情感落点 */
const CLOSINGS: string[] = [
  '尘埃落定后，你独自站在{place}的废墟间，风里还残留着{item}的气息。这段日子里的每一张面孔——{npc}的笑、{threat}的狠——都将在你记忆里盘桓很久很久。',
  '你回头望了最后一眼{place}。{npc}没有来送行，只在远处驻足，朝你微微颔首。有些告别无需言语，而{item}的重量，你将用余生去掂量。',
  '{place}的喧嚣渐渐远去，像一场终于醒来的长梦。你攥紧{item}，指尖触到的不是冰冷，而是无数个被改写的命运留下的余温。',
]

export interface LocalState {  era: EraDef
  place: string
  npc: string
  item: string
  threat: string
  npcShort: string
  itemShort: string
  placeShort: string
  threatShort: string
  turn: number
  usedContinuations: number[]
}

function randInt(n: number): number {
  return Math.floor(Math.random() * n)
}

function pick<T>(arr: T[]): T {
  return arr[randInt(arr.length)]
}

function fill(template: string, s: LocalStateInternal): string {
  return template
    .replaceAll('{place}', s.place)
    .replaceAll('{npc}', s.npc)
    .replaceAll('{item}', s.item)
    .replaceAll('{threat}', s.threat)
    .replaceAll('{choice}', s.lastChoice || '静观其变')
}

/** 提取短称谓用于选项按钮（避免按钮文字过长） */
function shorten(text: string, max: number): string {
  const t = text.replace(/^(一个|一位|一名|一个自称[^的]*的)/, '')
  return t.length > max ? t.slice(0, max) : t
}

interface LocalStateInternal extends LocalState {
  lastChoice?: string
}

function buildChoices(s: LocalStateInternal, count: number): StoryChoice[] {
  const pool = [...CHOICE_POOL]
  const picked: StoryChoice[] = []
  const ids = ['A', 'B', 'C', 'D']
  while (picked.length < count && pool.length > 0) {
    const idx = randInt(pool.length)
    const def = pool.splice(idx, 1)[0]
    picked.push({ id: ids[picked.length], label: def.label(s), hint: def.hint })
  }
  return picked
}

/** 从数组中不重复地抽取 count 项；传入 used 可跨次调用继续去重 */
function pickDistinct<T>(arr: T[], count: number, used?: Set<number>): T[] {
  const indices = arr.map((_, i) => i).filter((i) => !used?.has(i))
  const out: T[] = []
  while (out.length < count && indices.length > 0) {
    const p = randInt(indices.length)
    const idx = indices.splice(p, 1)[0]
    used?.add(idx)
    out.push(arr[idx])
  }
  return out
}

/** 统计非空白字符数，用作正文字数门槛 */
function charCount(text: string): number {
  return text.replace(/\s+/g, '').length
}

/**
 * 组装一回正文：以 lead 段落开场，拼入 developments 段发展段，
 * 再用细节段循环补足至 500 字以上，段落之间以空行（\n\n）分隔。
 */
function buildSceneText(state: LocalStateInternal, lead: string[], developments: number): string {
  const paragraphs = [...lead]
  for (const t of pickDistinct(DEVELOPMENTS, developments)) {
    paragraphs.push(fill(t, state))
  }
  const usedDetail = new Set<number>()
  let guard = 0
  while (charCount(paragraphs.join('')) < 500 && guard++ < 60) {
    const picks = pickDistinct(DETAILS, 1, usedDetail)
    if (picks.length === 0) break
    paragraphs.push(fill(picks[0], state))
  }
  return paragraphs.join('\n\n')
}

export function createOpening(excludeEra?: string): { scene: StoryScene; state: LocalStateInternal } {
  let era = pick(ERAS)
  let guard = 0
  while (excludeEra && era.era === excludeEra && guard++ < 20) era = pick(ERAS)

  const state: LocalStateInternal = {
    era,
    place: pick(era.places),
    npc: pick(era.npcs),
    item: pick(era.items),
    threat: pick(era.threats),
    npcShort: '',
    itemShort: '',
    placeShort: '',
    threatShort: '',
    turn: 1,
    usedContinuations: [],
  }
  state.npcShort = shorten(state.npc, 6)
  state.itemShort = shorten(state.item, 7)
  state.placeShort = shorten(state.place, 6)
  state.threatShort = shorten(state.threat, 6)

  const scene: StoryScene = {
    era: era.era,
    location: state.place,
    scene: buildSceneText(state, [fill(pick(era.openings), state)], 3),
    summary: `你坠入${era.era}，身揣一件来历不明的要紧物件，被卷入一场追杀。`,
    choices: buildChoices(state, 3 + randInt(2)),
    turn: 1,
    ending: false,
  }
  return { scene, state }
}

export function continueStory(
  state: LocalStateInternal,
  choiceLabel: string,
  excludeEra?: string,
): { scene: StoryScene; state: LocalStateInternal } {
  state.lastChoice = choiceLabel
  state.turn += 1

  // 结局判定：第 6 回合起 35% 概率收束，第 9 回合强制结局
  const isEnding = state.turn >= 9 || (state.turn >= 6 && Math.random() < 0.35)

  if (isEnding) {
    const ending = pick(ENDINGS)
    const scene: StoryScene = {
      era: state.era.era,
      location: state.place,
      scene: buildSceneText(state, [fill(ending.text, state), fill(pick(CLOSINGS), state)], 0),
      summary: '旅程终结，你的选择为这段历史画上句点。',
      choices: [],
      turn: state.turn,
      ending: true,
    }
    return { scene, state }
  }

  let idx = randInt(CONTINUATIONS.length)
  let guard = 0
  while (state.usedContinuations.includes(idx) && guard++ < 30) idx = randInt(CONTINUATIONS.length)
  state.usedContinuations.push(idx)

  const scene: StoryScene = {
    era: state.era.era,
    location: state.place,
    scene: buildSceneText(state, [fill(CONTINUATIONS[idx].text, state)], 3),
    summary: `你选择「${choiceLabel}」后局势骤变，那件物件的秘密牵出更大危机。`,
    choices: buildChoices(state, 3 + randInt(2)),
    turn: state.turn,
    ending: false,
  }
  void excludeEra
  return { scene, state }
}
