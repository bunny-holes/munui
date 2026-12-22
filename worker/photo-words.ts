// 한국어·일본어 검색어를 영어로 옮긴다. 자료실 대부분이 영어로만 찾기 때문이다. 발표에 자주 쓰는 낱말만 담은 작은 사전이라
// 번역 서비스를 부르지 않는다. 낱말을 더하려면 `영어|한국어,…|일본어,…` 한 줄을 쓴다. 같은 낱말을 두 줄에 쓰지 않는다.
const table = `
business|비즈니스,사업,경영|ビジネス,経営
meeting|회의,미팅,회의실,회의하기|会議,打ち合わせ,ミーティング,会議室
office|사무실,오피스,회사|オフィス,事務所,会社
teamwork|팀워크,협업,협력,협동|チームワーク,協力,協業
team|팀,부서,조직|チーム,組織
handshake|악수,계약,제휴,파트너십|握手,契約,提携
people|사람,사람들,인물,국민,시민|人,人々,人物
asian people|동양인,아시아인,아시안|アジア人,東洋人
korean people|한국인|韓国人
japanese people|일본인|日本人
chinese people|중국인|中国人
caucasian people|서양인,백인|白人,西洋人
black people|흑인|黒人
office worker|직장인,회사원|会社員,サラリーマン
man|남자,남성|男性,男
woman|여자,여성|女性,女
child|아이,어린이,아동,아이들|子供,子ども,児童
baby|아기,유아|赤ちゃん
elderly|노인,어르신,고령자,시니어|高齢者,老人
family|가족,가정|家族
friends|친구,친구들,우정|友達,友人
student|학생,학생들|学生,生徒
teacher|선생님,교사,강사|先生,教師
doctor|의사|医者,医師
nurse|간호사|看護師
crowd|군중,관객,청중|群衆,観客
hand|손|手
face|얼굴,표정|顔
eye|눈동자,시력,안과|目,瞳
heart|심장,하트,마음|心臓,ハート,心
brain|뇌,두뇌,생각|脳,頭脳
smile|미소,웃음,행복|笑顔,幸せ
love|사랑|愛,恋
success|성공,달성,성취|成功,達成
growth|성장,발전|成長,発展
strategy|전략,기획,계획|戦略,企画,計画
goal|목표,목적|目標,目的
idea|아이디어,발상,창의|アイデア,発想
innovation|혁신,창의력|革新,イノベーション
leadership|리더십,리더|リーダーシップ,リーダー
presentation|발표,프레젠테이션,강연,세미나|発表,プレゼン,プレゼンテーション,講演,セミナー
conference|컨퍼런스,학회,행사|会議場,学会,カンファレンス
interview|면접,인터뷰|面接,インタビュー
job|직업,일자리,취업,채용|仕事,職業,就職,採用
work|일,업무,근무,작업|作業,業務,勤務
training|훈련,연수,트레이닝|訓練,研修
education|교육,학습|教育,学習
school|학교|学校
university|대학교,대학|大学
classroom|교실,수업|教室,授業
study|공부,연구|勉強
library|도서관|図書館
book|책,도서,독서|本,読書
newspaper|신문,뉴스|新聞,ニュース
pencil|연필,필기|鉛筆
pen|펜,볼펜|ペン
notebook|노트,공책,수첩|ノート,手帳
document|문서,서류,보고서|書類,文書,報告書
calendar|달력,일정|カレンダー,予定
clock|시계,시간|時計,時間
money|돈,현금,화폐,자금|お金,現金,資金
coin|동전,코인|硬貨,コイン
finance|금융,재무,재정|金融,財務
investment|투자|投資
stock market|주식,증권|株式,株
bank|은행|銀行
economy|경제|経済
tax|세금|税金
insurance|보험|保険
shopping|쇼핑,구매,장보기|買い物,ショッピング
store|가게,매장,상점|店,店舗
market|시장|市場
marketing|마케팅,광고,홍보|マーケティング,広告,広報
customer|고객,손님,소비자|顧客,客,消費者
gift|선물|プレゼント,贈り物
chart|차트,그래프,통계|グラフ,チャート,統計
data|데이터,자료|データ,資料
technology|기술,테크놀로지,테크|技術,テクノロジー
computer|컴퓨터,PC|コンピューター,パソコン
laptop|노트북,랩탑|ノートパソコン
smartphone|스마트폰,휴대폰,핸드폰,휴대전화|スマートフォン,スマホ,携帯電話
keyboard|키보드|キーボード
screen|화면,모니터|画面,モニター
internet|인터넷,온라인|インターネット,オンライン
network|네트워크,연결,통신|ネットワーク,接続,通信
server|서버,데이터센터|サーバー,データセンター
code|코드,코딩,프로그래밍,개발|コード,プログラミング,開発
security|보안,안전|安全,セキュリティ
lock|자물쇠,잠금|鍵,錠
key|열쇠|キー
robot|로봇|ロボット
artificial intelligence|인공지능,에이아이|人工知能
machine|기계,장비|機械
gear|톱니바퀴,기어|歯車
tools|도구,공구|道具,工具
factory|공장,제조,생산|工場,製造,生産
industry|산업,공업|産業,工業
construction|건설,공사,건축,시공|建設,工事
building|건물,빌딩|建物,ビル
architecture|건축물,건축가|建築
bridge|다리,교량|橋
road|길,도로,거리|道,道路
railway|철도,철길|鉄道,線路
train|기차,열차,지하철|電車,列車,地下鉄
station|역,정류장|駅
bus|버스|バス
car|자동차,차,승용차|車,自動車
electric car|전기차|電気自動車
truck|트럭,화물차|トラック
bicycle|자전거|自転車
motorcycle|오토바이|バイク,オートバイ
airplane|비행기,항공기,항공|飛行機,航空
airport|공항|空港
ship|배,선박,해운|船,船舶
harbor|항구,항만|港
logistics|물류,유통|物流,流通
delivery|배송,배달,택배|配送,配達,宅配
warehouse|창고|倉庫
box|상자,박스|箱
travel|여행,관광|旅行,観光
map|지도|地図
compass|나침반,방향|羅針盤
hotel|호텔,숙박|ホテル
camping|캠핑,야영|キャンプ
city|도시,시내|都市,街
skyline|스카이라인,야경|夜景
village|마을,시골,농촌|村,田舎
house|집,주택,부동산|家,住宅,不動産
apartment|아파트|アパート,マンション
room|방|部屋
kitchen|주방,부엌|台所,キッチン
door|문|ドア,扉
window|창문,창|窓
stairs|계단|階段
chair|의자|椅子
desk|책상|机
table|식탁,탁자|テーブル
lamp|조명,램프,전등|照明,ランプ
light bulb|전구|電球
candle|촛불,양초|ろうそく
light|빛|光
health|건강,보건|健康,保健
hospital|병원|病院
medicine|의료,의학,약,의약품|医療,医学,薬
vaccine|백신,예방접종|ワクチン
virus|바이러스|ウイルス
science|과학|科学
laboratory|실험실,연구소,실험|実験室,研究所,実験,研究
chemistry|화학|化学
biology|생물,생물학|生物
microscope|현미경|顕微鏡
sports|스포츠,운동,체육|スポーツ,運動
exercise|헬스,피트니스|フィットネス
running|달리기,마라톤,러닝|ランニング,マラソン
soccer|축구|サッカー
baseball|야구|野球
basketball|농구|バスケットボール
swimming|수영|水泳
yoga|요가,명상|ヨガ,瞑想
mountain climbing|등산|登山
trophy|트로피,우승,상|トロフィー,優勝
music|음악|音楽
guitar|기타|ギター
piano|피아노|ピアノ
art|예술,미술|芸術,美術
painting|그림,회화|絵,絵画
camera|카메라,사진|カメラ,写真
movie|영화|映画
theater|극장,연극|劇場,演劇
dance|춤,무용,댄스|ダンス,踊り
festival|축제|祭り
party|파티|パーティー
birthday|생일|誕生日
wedding|결혼,결혼식|結婚,結婚式
christmas|크리스마스,성탄절|クリスマス
new year|새해,신년,설날|正月,新年
fireworks|불꽃놀이,폭죽|花火
balloon|풍선|風船
hot air balloon|열기구|熱気球
flag|깃발,국기|旗,国旗
food|음식,요리,식품|食べ物,料理,食品
restaurant|식당,레스토랑,음식점|レストラン,食堂
coffee|커피|コーヒー
cafe|카페|カフェ
tea|녹차,홍차|お茶,紅茶,緑茶
bread|빵|パン
cake|케이크|ケーキ
rice|쌀,밥|米,ご飯
rice field|논,벼|田んぼ
fruit|과일|果物,フルーツ
apple|사과|りんご,リンゴ
orange|오렌지,귤|オレンジ,みかん
strawberry|딸기|いちご,イチゴ
lemon|레몬|レモン
grape|포도|ぶどう,ブドウ
vegetables|채소,야채|野菜
tomato|토마토|トマト
meat|고기,육류|肉
fish|물고기,생선|魚
egg|달걀,계란|卵
milk|우유|牛乳
wine|와인|ワイン
beer|맥주|ビール
farm|농장,농업,농사|農場,農業
farmer|농부,농민|農家,農民
wheat|밀|小麦
nature|자연|自然
environment|환경|環境
ecology|생태,친환경|生態,エコ
recycling|재활용,분리수거|リサイクル
climate|기후,기후변화|気候,気候変動
energy|에너지|エネルギー
solar panel|태양광,태양전지|太陽光,ソーラーパネル
wind turbine|풍력,풍차|風力,風車
electricity|전기,전력|電気,電力
oil|석유,기름|石油,油
tree|나무|木,樹木
forest|숲,산림|森,森林
leaf|잎,나뭇잎,새싹|葉,新芽
grass|풀,잔디|草,芝生
flower|꽃|花
flowers|꽃밭,꽃다발|花束,花畑
cherry blossom|벚꽃|桜
rose|장미|バラ,薔薇
sunflower|해바라기|ひまわり
tulip|튤립|チューリップ
lotus|연꽃|蓮
autumn leaves|단풍,낙엽|紅葉,落ち葉
garden|정원,화원|庭,庭園
park|공원|公園
plant|식물,화분|植物
mountain|산|山
river|강,하천|川,河
lake|호수|湖
waterfall|폭포|滝
sea|바다,해양|海
ocean|대양|海洋
beach|해변,해수욕장,바닷가|海辺,砂浜,ビーチ
wave|파도,물결|波
island|섬|島
desert|사막|砂漠
valley|계곡|谷
cave|동굴|洞窟
rock|바위,돌|岩,石
sky|하늘|空
cloud|구름|雲
sun|태양,해|太陽
sunrise|일출,해돋이|日の出
sunset|일몰,노을,석양|夕日,夕焼け
moon|달|月
star|별|星
night|밤|夜
rain|비|雨
rainbow|무지개|虹
snow|눈|雪
ice|얼음|氷
storm|폭풍,태풍|嵐,台風
lightning|번개|雷,稲妻
wind|바람|風
fog|안개|霧
fire|불,화재|火,火事
water|물|水
water drop|물방울|水滴
spring|봄|春
summer|여름|夏
autumn|가을|秋
winter|겨울|冬
space|우주|宇宙
galaxy|은하,은하수|銀河
earth|지구,세계,글로벌|地球,世界
planet|행성|惑星
mars|화성|火星
jupiter|목성|木星
saturn|토성|土星
rocket|로켓|ロケット
satellite|위성,인공위성|衛星,人工衛星
astronaut|우주비행사,우주인|宇宙飛行士
telescope|망원경|望遠鏡
animal|동물|動物
dog|개,강아지|犬
cat|고양이|猫
bird|새|鳥
horse|말|馬
cow|소,젖소|牛
pig|돼지|豚
chicken|닭,병아리|鶏
sheep|양|羊
rabbit|토끼|うさぎ,ウサギ
mouse|쥐|ネズミ
tiger|호랑이|虎
lion|사자|ライオン
bear|곰|熊
elephant|코끼리|象
monkey|원숭이|猿
fox|여우|狐,キツネ
wolf|늑대|狼
deer|사슴|鹿
whale|고래|鯨,クジラ
dolphin|돌고래|イルカ
shark|상어|サメ
turtle|거북이,거북|亀
frog|개구리|カエル
snake|뱀|蛇
butterfly|나비|蝶
bee|벌,꿀벌|蜂,ミツバチ
ant|개미|アリ
spider|거미|クモ
owl|부엉이,올빼미|フクロウ
eagle|독수리|鷲
penguin|펭귄|ペンギン
duck|오리|アヒル,鴨
dinosaur|공룡|恐竜
insect|곤충,벌레|昆虫,虫
background|배경,바탕|背景
texture|질감,텍스처,무늬|質感,テクスチャ
pattern|패턴,문양|模様,パターン,柄
abstract|추상,추상적|抽象
paper|종이|紙
wood|목재,원목,나무판|木材,木目
marble|대리석|大理石
stone|석재|石材
concrete|콘크리트,시멘트|コンクリート
brick|벽돌|レンガ
tiles|타일|タイル
wall|벽|壁
floor|바닥|床
metal|금속,철,쇠|金属,鉄
gold|금,황금|金,黄金
steel|강철,철강|鋼
glass|유리|ガラス
fabric|천,직물,원단,섬유|布,生地
leather|가죽|革
sand|모래|砂
ground|흙,땅|土,地面
plastic|플라스틱|プラスチック
red|빨강,빨간색|赤,赤色
blue|파랑,파란색|青,青色
green|초록,녹색|緑,緑色
yellow|노랑,노란색|黄色
black|검정,검은색|黒,黒色
white|하양,흰색|白,白色
war|전쟁|戦争
army|군대,군인|軍隊,軍人
police|경찰|警察
law|법,법률,법원|法律,裁判所
justice|정의|正義
government|정부,공공기관|政府
election|선거,투표|選挙,投票
prison|교도소,감옥|刑務所
church|교회,성당|教会
temple|절,사찰|寺
palace|궁,궁궐,궁전|宮殿
castle|성|城
history|역사|歴史
king|왕|王
portrait|초상화,인물화|肖像画
landscape|풍경,경치|風景,景色
still life|정물,정물화|静物,静物画
korea|한국,대한민국|韓国
seoul|서울|ソウル
japan|일본|日本
tokyo|도쿄|東京
china|중국|中国
america|미국|アメリカ
europe|유럽|ヨーロッパ
peace|평화|平和
freedom|자유|自由
communication|소통,대화,의사소통|コミュニケーション,会話
welfare|복지,봉사|福祉
volunteer|자원봉사|ボランティア
safety helmet|안전모|ヘルメット
fire engine|소방차,소방|消防車,消防
accident|사고|事故
disaster|재난,재해|災害
puzzle|퍼즐|パズル
chess|체스|チェス
target|과녁,타깃|的,ターゲット
rope|밧줄|ロープ
umbrella|우산|傘
clothes|옷,의류,패션|服,衣服,ファッション
shoes|신발,구두|靴
bag|가방|鞄,バッグ
jewelry|보석,반지|宝石,指輪
toy|장난감|おもちゃ
silhouette|실루엣|シルエット
future|미래|未来
old|옛날,고전|昔,古い
modern|현대,현대적|現代
minimal|미니멀,심플|ミニマル,シンプル
`;

export const words = new Map(
  table
    .trim()
    .split("\n")
    .flatMap((line) => {
      const [english, ...others] = line.split("|");
      return others.flatMap((list) => list.split(",").map((word) => [word, english] as const));
    }),
);

/** 영어 낱말마다 첫 한국어. */
const koreanOf = new Map(
  [...words]
    .filter(([word]) => /\p{Script=Hangul}/u.test(word))
    .reverse()
    .map(([word, english]) => [english, word]),
);

const longest = Math.max(...[...words.keys()].map((word) => word.length));
/** 낱말 뒤에 붙는 말. 한 글자 낱말("산에서")은 이것을 떼어야 찾는다. */
const ending =
  /(에서|으로|하는|에게|까지|부터|의|을|를|이|가|은|는|와|과|에|로|도|の|を|が|は|に|で|と)$/;

/** 붙여 쓴 말에서 아는 낱말을 앞에서부터 긴 것으로 찾는다. 한글 한 글자는 다른 낱말의 조각이기 쉬워 뺀다. */
function inside(text: string): string[] {
  const found: string[] = [];
  for (let at = 0; at < text.length;) {
    let size = Math.min(longest, text.length - at);
    while (size > 0 && !words.has(text.slice(at, at + size))) size--;
    if (size > 1 || (size === 1 && /\p{Script=Han}/u.test(text[at])))
      found.push(words.get(text.slice(at, at + size))!);
    at += Math.max(size, 1);
  }
  return found;
}

/** 영어 검색어. 로마자로 쓴 말은 그대로 두고, 아는 낱말이 하나도 없으면 null이다. */
export function toEnglish(q: string): string | null {
  const latin = /^[\p{Script=Latin}\p{Script=Common}]*$/u;
  if (latin.test(q)) return q;
  const whole = words.get(q);
  if (whole) return whole;
  const found = q.split(" ").flatMap((word) => {
    if (latin.test(word)) return word;
    const known = words.get(word) ?? words.get(word.replace(ending, ""));
    return known ? [known] : inside(word);
  });
  const english = [...new Set(found)].join(" ");
  // "동양인 여성"은 "asian woman"이다. 사람을 이르는 말이 겹치면 찾는 것이 줄어든다.
  const named = /\b(man|woman|child|baby|student|worker|teacher|doctor|nurse|family)\b/.test(
    english,
  );
  return (named ? english.replace(/ people\b/, "") : english) || null;
}

/** 어느 나라 사람인지를 찾는 말. 한국어로 물으면 Pixabay가 "동양인"에 등불을 준다. */
export const asksOrigin = (q: string): boolean =>
  /(동양|아시아|한국|일본|중국|서양)인|아시안|백인|흑인|(アジア|東洋|韓国|日本|中国|西洋)人|白人|黒人/.test(
    q,
  );

/** 한국어 검색어. 한글이 있으면 그대로 두고, 아니면 사전에 통째로 있는 말만 옮긴다. */
export function toKorean(q: string): string | null {
  if (!q || /\p{Script=Hangul}/u.test(q)) return q;
  const english = toEnglish(q);
  return (english && koreanOf.get(english)) ?? null;
}
