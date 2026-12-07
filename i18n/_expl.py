# -*- coding: utf-8 -*-
"""Explanation-page and leftover short UI strings. EN is complete; zh-Hans/zh-Hant/ko included; other langs fall back to EN at runtime."""

def apply(D, LANGS):
    def en_only(ja, en, zhs=None, zht=None, ko=None, html=False):
        key = ('html:' + ja) if html else ja
        rec = {'en': en}
        if zhs: rec['zh-Hans'] = zhs
        if zht: rec['zh-Hant'] = zht
        if ko: rec['ko'] = ko
        D[key] = rec if key not in D else {**D[key], **rec}

    # --- short leftover ---
    en_only('⚠ 記録（ランキング・自己ベスト・ニックネーム・図鑑・設定）はこの端末に保存されています。',
            '⚠ Records (rankings, personal best, nickname, dex, and settings) are saved on this device.',
            '⚠ 记录（排行榜、个人最好、昵称、图鉴和设置）保存在本设备上。',
            '⚠ 紀錄（排行榜、個人最佳、暱稱、圖鑑和設定）儲存在本裝置上。',
            '⚠ 기록(랭킹, 개인 최고, 닉네임, 도감, 설정)은 이 기기에 저장됩니다.')
    en_only('記録が消えることがあります：',
            'Records can disappear when:',
            '记录可能会消失：',
            '紀錄可能會消失：',
            '기록이 사라질 수 있습니다:')
    en_only('ブラウザの履歴やデータを消したとき',
            'You clear the browser history or site data',
            '清除了浏览器的历史记录或数据时',
            '清除了瀏覽器的歷史記錄或資料時',
            '브라우저 방문 기록이나 데이터를 지웠을 때')
    en_only('プライベートモードで遊んだとき',
            'You play in a private/incognito window',
            '使用无痕/私人模式游玩时',
            '使用無痕/私人模式遊玩時',
            '프라이빗 모드에서 플레이했을 때')
    en_only('📱 iPhoneは「ホーム画面に追加」で消えにくくなります',
            '📱 On iPhone, “Add to Home Screen” makes records last longer',
            '📱 iPhone 可通过“添加到主屏幕”让记录更不容易消失',
            '📱 iPhone 可透過「加入主畫面」讓紀錄較不容易消失',
            '📱 iPhone은 “홈 화면에 추가”하면 기록이 잘 안 지워집니다')
    en_only('Safariで遊びたいページを開く',
            'Open the page you want to play in Safari',
            '在 Safari 中打开要玩的页面',
            '在 Safari 中開啟要玩的頁面',
            'Safari에서 플레이할 페이지를 연다')
    en_only('画面下の共有ボタン（四角に上矢印のマーク）を押す',
            'Tap the Share button at the bottom (the square with an up arrow)',
            '点按底部的分享按钮（方框加向上箭头）',
            '點一下底部的分享按鈕（方框加向上箭頭）',
            '화면 아래의 공유 버튼(네모에 위쪽 화살표)을 누른다')
    en_only('「ホーム画面に追加」を選ぶ',
            'Choose “Add to Home Screen”',
            '选择“添加到主屏幕”',
            '選擇「加入主畫面」',
            '“홈 화면에 추가”를 선택한다')
    en_only('ホーム画面のアイコンから遊ぶ',
            'Play from the Home Screen icon',
            '从主屏幕图标进入游玩',
            '從主畫面圖示進入遊玩',
            '홈 화면 아이콘에서 플레이한다')
    en_only('引き継ぎID',
            'Transfer ID', '转移ID', '轉移ID', '이어받기 ID')
    en_only('IDで復元',
            'Restore with ID', '用ID还原', '用ID還原', 'ID로 복원')
    en_only('ベンチマークのしくみ',
            'How the benchmark works', '跑分机制', '跑分機制', '벤치마크 원리')
    en_only('ランキング',
            'Rankings', '排行榜', '排行榜', '랭킹')
    en_only('猫をタップするとこっちに来るよ。近づいたら、かわいいポーズをしてから奥へ戻っていきます。',
            'Tap a cat and it will come toward you. After it gets close, it strikes a cute pose and then swims back into the distance.',
            '点一下猫，它就会游过来。靠近后会摆一个可爱的姿势，再游回远处。',
            '點一下貓，牠就會游過來。靠近後會擺一個可愛的姿勢，再游回遠處。',
            '고양이를 탭하면 이쪽으로 옵니다. 가까이 오면 귀여운 포즈를 취한 뒤 다시 먼 쪽으로 돌아갑니다.')
    en_only('注ぐ速さは端末と20fpsキープのために変わるので、参考の匹/秒は固定ではありません。',
            'Pour speed changes with the device and the 20 fps cap, so the cats/sec figure is only a guide and is not fixed.',
            '注入速度会随设备和“保持 20fps”而变化，所以参考的“只/秒”不是固定值。',
            '注入速度會隨裝置和「保持 20fps」而變化，所以參考的「隻/秒」不是固定值。',
            '붓는 속도는 기기와 20fps 유지 때문에 달라지므로, 참고용 마리/초는 고정이 아닙니다.')
    en_only('描画解像度は画質ごとにピクセル数の上限があります（最高はデバイスの解像度どおり、低はこれまでと同じ。fpsが落ちそうなときはさらに下げます）。',
            'Each quality tier has a pixel-resolution cap (Ultra matches the device resolution; Low is the same as before. If fps is about to drop, it is reduced further).',
            '每种画质都有像素上限（最高与设备分辨率一致，低与以往相同。fps 可能下降时会再降低）。',
            '每種畫質都有像素上限（最高與裝置解析度一致，低與以往相同。fps 可能下降時會再降低）。',
            '화질마다 픽셀 해상도 상한이 있습니다(최고는 기기 해상도 그대로, 낮은 이전과 같습니다. fps가 떨어질 것 같으면 더 낮춥니다).')

    # start / howto plain lis
    en_only('「PC版」か「モバイル版」を選んでスタート。3・2・1・START のあと、ねこが自動で注がれます（自動注ぎは最初からON）。プレイ中やカウントダウン中は、下の「戻る」でタイトルに戻れます（その回の記録は残りません）。',
            'Pick “PC” or “Mobile” and start. After 3-2-1-START, cats pour automatically (auto-pour is on from the beginning). During play or the countdown, “Back” at the bottom returns you to the title (that run is not saved).',
            '选择“电脑版”或“手机版”后开始。3-2-1-START 之后猫会自动注入（自动注入一开始就是开的）。游玩或倒计时期间可按底部的“返回”回到标题（该局记录不会保留）。',
            '選擇「電腦版」或「手機版」後開始。3-2-1-START 之後貓會自動注入（自動注入一開始就是開的）。遊玩或倒數期間可按底部的「返回」回到標題（該局紀錄不會保留）。',
            '“PC판” 또는 “모바일판”을 고르고 시작합니다. 3-2-1-START 이후 고양이가 자동으로 부어집니다(자동 붓기는 처음부터 켜져 있습니다). 플레이나 카운트다운 중에는 아래의 “돌아가기”로 타이틀에 돌아갈 수 있습니다(그 회의 기록은 남지 않습니다).')
    en_only('ねこは全3000種類。本物のねこ柄（キジトラ・サバトラ・三毛・サビ・ハチワレ・シャム系など）が約46%、どうぶつ柄（パンダ・トラ・キリン・ペンギン・クマノミ…）が約30%、水玉・チェック・和柄などのもよう柄が約16%、ロボットやぎんがなどのSF柄が約8%。表情18種（水中用）・体のポーズ30種がランダムに付きます。出会った種類は図鑑（X/3000種）に記録され、タップして呼んだねこには「No.＋柄の名前」が小さく出ます。',
            'There are 3,000 kinds of cats. Real cat coats (brown tabby, mackerel tabby, calico, dilute tortie, hachiware, Siamese-like, and more) are about 46%; animal patterns (panda, tiger, giraffe, penguin, clownfish…) about 30%; graphic patterns such as polka dots, checks, and Japanese motifs about 16%; and sci-fi patterns such as robots and galaxies about 8%. Each cat also gets one of 18 underwater faces and one of 30 body poses at random. Kinds you meet are recorded in the dex (X/3,000), and a tapped cat shows a small “No. + pattern name” label.',
            '猫咪共有 3000 种。真正的猫毛色（茶虎斑、鲭鱼虎斑、三花、霜降、虎斑白、暹罗系等）约占 46%，动物纹（熊猫、虎、长颈鹿、企鹅、小丑鱼…）约占 30%，波点、格子、和纹等图形纹约占 16%，机器人与银河等科幻纹约占 8%。还会随机带上 18 种水中表情和 30 种身体姿势。遇到的种类会记入图鉴（X/3000种），点选召唤的猫会显示小小的“No.+花色名”。',
            '貓咪共有 3000 種。真正的貓毛色（茶虎斑、鯖魚虎斑、三花、霜降、虎斑白、暹羅系等）約佔 46%，動物紋（熊貓、虎、長頸鹿、企鵝、小丑魚…）約佔 30%，波點、格子、和紋等圖形紋約佔 16%，機器人與銀河等科幻紋約佔 8%。還會隨機帶上 18 種水中表情和 30 種身體姿勢。遇到的種類會記入圖鑑（X/3000種），點選召喚的貓會顯示小小的「No.+花色名」。',
            '고양이는 모두 3000종류입니다. 실제 고양이 털색(줄무늬 갈색, 고등어 무늬, 캘리코, 사비, 하치와레, 샴 계열 등)이 약 46%, 동물 무늬(팬더, 호랑이, 기린, 펭귄, 흰동가리…)가 약 30%, 물방울·체크·와가시 등 그래픽 무늬가 약 16%, 로봇이나 은하 등 SF 무늬가 약 8%입니다. 수중용 표정 18종과 몸 포즈 30종이 무작위로 붙습니다. 만난 종류는 도감(X/3000종)에 기록되고, 탭해서 부른 고양이에게는 “No.+무늬 이름”이 작게 표시됩니다.')
    en_only('泳ぎのタイプは14種類で、ねこごとにばらばらに割り当てます: ゆったり漂う / すいすい巡航 / びゅんびゅん突進 / 群れで泳ぐ / くるくる旋回 / ふわふわ上下 / 底をゆっくり / 水面すいー / きまぐれジグザグ / ちょこちょこ小刻み / のんびり大回り / キック＆グライド / ぼんやりホバリング / らせん泳ぎ。速さ・曲がりやすさ・尾の振り方・好きな深さがそれぞれ違います。体のポーズ（30種）は泳ぎながらも保たれます。',
            'There are 14 swim types, assigned per cat: gentle drift / easy cruise / dash / school swim / spinning turn / bobbing up and down / slow along the bottom / surface skim / quirky zigzag / tiny scurries / wide lazy loops / kick & glide / idle hover / spiral. Speed, turning, tail motion, and preferred depth all differ. Body poses (30 kinds) are kept even while swimming.',
            '游泳类型有 14 种，每只猫分别指定：慢悠漂浮 / 轻快巡游 / 猛冲 / 群游 / 打转 / 上下飘 / 沿水底慢游 / 贴着水面滑 / 随性折线 / 碎步游 / 大圈慢游 / 蹬腿滑行 / 发呆悬停 / 螺旋游。速度、转弯、摇尾和喜欢的深度各不相同。身体姿势（30 种）在游泳时也会保持。',
            '游泳類型有 14 種，每隻貓分別指定：慢悠漂浮 / 輕快巡游 / 猛衝 / 群游 / 打轉 / 上下飄 / 沿水底慢游 / 貼著水面滑 / 隨性折線 / 碎步游 / 大圈慢游 / 蹬腿滑行 / 發呆懸停 / 螺旋游。速度、轉彎、搖尾和喜歡的深度各不相同。身體姿勢（30 種）在游泳時也會保持。',
            '수영 타입은 14종류이며 고양이마다 다르게 배정됩니다: 느긋한 표류 / 수월한 순항 / 쌩쌩 돌진 / 무리 수영 / 빙글빙글 / 위아래 둥실 / 바닥을 천천히 / 수면 스침 / 변덕 지그재그 / 쪼르르 짧은 걸음 / 느긋한 큰 선회 / 킥&글라이드 / 멍한 호버링 / 나선 수영. 속도, 회전, 꼬리 흔들기, 좋아하는 깊이가 제각각입니다. 몸 포즈(30종)는 수영 중에도 유지됩니다.')
    en_only('はずせない限界: 端末のGPUとCPUの速さ。GitHub Pages では複数スレッドでメモリを共有する機能（SharedArrayBuffer。サーバー側の COOP/COEP ヘッダーが必要）が使えないため、計算を複数コアに分けることはできません。',
            'Hard limits: the device GPU and CPU speed. On GitHub Pages, shared memory across threads (SharedArrayBuffer, which needs COOP/COEP headers on the server) is not available, so the simulation cannot be split across cores.',
            '无法突破的上限：设备 GPU 和 CPU 的速度。GitHub Pages 无法使用跨线程共享内存（SharedArrayBuffer，需要服务器的 COOP/COEP 头），所以不能把计算分到多个核心。',
            '無法突破的上限：裝置 GPU 和 CPU 的速度。GitHub Pages 無法使用跨執行緒共享記憶體（SharedArrayBuffer，需要伺服器的 COOP/COEP 標頭），所以不能把計算分到多個核心。',
            '넘을 수 없는 한계: 기기의 GPU와 CPU 속도. GitHub Pages에서는 스레드 간 메모리 공유(SharedArrayBuffer. 서버의 COOP/COEP 헤더 필요)를 쓸 수 없어, 계산을 여러 코어로 나눌 수 없습니다.')
    en_only('水まわり（最高）: 雲と太陽がある空、ゆれる水平線と入水のさざ波、ノーマルマップのさざ波の水面（空の映りこみ・屈折・水の中から見たときの全反射と太陽のきらめき）、水の深さで赤から先に消える色と霧、立体の光の筋、水底や猫にゆれるコースティクス（ふちに虹色）、パステルの砂、やわらかいトゥーン調のサンゴ礁（約340個の飾りを奥まで配置し、画質で数が変わります。最高は全部、低は一部）、群れになってゆれる色とりどりの海藻、虹色にきらめく泡、ただようプランクトン、きらきらとハートのつぶ、入水のしぶき・あわ。MSAA、ブルーム、ACES トーンマップ、猫の毛のつやと耳の透け。画像ファイルは使わず、すべてプログラムで作っています。',
            'Water (Ultra): a sky with clouds and a sun, a swaying horizon and entry ripples, a normal-mapped rippled surface (sky reflection, refraction, total internal reflection from below, and sun glitter), color and fog that lose red first with depth, volumetric light rays, caustics that shimmer on the floor and on cats (with a rainbow edge), pastel sand, a soft toon coral reef (about 340 ornaments placed into the distance; the count changes with quality — all of them at Ultra, fewer at Low), schools of colorful swaying seaweed, iridescent bubbles, drifting plankton, sparkles and heart motes, and entry splashes. MSAA, bloom, ACES tone mapping, and glossy fur with translucent ears. No image files — everything is made in code.',
            '水景（最高）：有云和太阳的天空、晃动的地平线与入水涟漪、带法线贴图的波纹水面（天空反射、折射、从水下看的全反射和太阳闪烁）、随深度先失去红色的水色与雾、立体光柱、在水底和猫身上晃动的焦散（边缘带虹色）、粉彩沙地、柔和卡通风的珊瑚礁（约 340 个装饰一直排到远处，数量随画质变化；最高全开，低则部分）、成群摇曳的多彩海藻、虹彩气泡、漂浮的浮游生物、闪光和心形粒子、入水的飞溅与泡沫。MSAA、Bloom、ACES 色调映射，以及猫毛光泽和耳朵透光。不使用图片文件，全部由程序生成。',
            '水景（最高）：有雲和太陽的天空、晃動的地平線與入水漣漪、帶法線貼圖的波紋水面（天空反射、折射、從水下看的全反射和太陽閃爍）、隨深度先失去紅色的水色與霧、立體光柱、在水底和貓身上晃動的焦散（邊緣帶虹色）、粉彩沙地、柔和卡通風的珊瑚礁（約 340 個裝飾一直排到遠處，數量隨畫質變化；最高全開，低則部分）、成群搖曳的多彩海藻、虹彩氣泡、漂浮的浮游生物、閃光和心形粒子、入水的飛濺與泡沫。MSAA、Bloom、ACES 色調映射，以及貓毛光澤和耳朵透光。不使用圖片檔，全部由程式生成。',
            '물 연출(최고): 구름과 태양이 있는 하늘, 흔들리는 수평선과 입수 잔물결, 노멀맵 잔물결 수면(하늘 반사·굴절·물속에서 본 전반사와 태양 반짝임), 깊이에서 빨강부터 사라지는 색과 안개, 입체 광선, 바닥과 고양이에 흔들리는 코스틱(가장자리에 무지개색), 파스텔 모래, 부드러운 툰 풍 산호초(장식 약 340개를 안쪽까지 배치하며 화질에 따라 수가 바뀝니다. 최고는 전부, 낮은 일부), 무리 지어 흔들리는 알록달록 해조, 무지개빛 거품, 떠다니는 플랑크톤, 반짝이와 하트 입자, 입수 물보라와 거품. MSAA, 블룸, ACES 톤맵, 고양이 털의 광택과 귀의 비침. 이미지 파일은 쓰지 않고 모두 프로그램으로 만듭니다.')
    en_only('モバイル版 / PC版で別々のランキング（歴代・今日）。端末名は自動判定（Android Chrome は機種名、iPhone は画面サイズから機種系統、PC/Mac は OS と GPU）。',
            'Mobile and PC have separate rankings (all-time and today). Device names are detected automatically (model name on Android Chrome, model family from screen size on iPhone, OS and GPU on PC/Mac).',
            '手机版和电脑版各有独立排行榜（历代与今日）。设备名自动判定（Android Chrome 用机型名，iPhone 按屏幕尺寸判断系列，PC/Mac 用系统与 GPU）。',
            '手機版和電腦版各有獨立排行榜（歷代與今日）。裝置名自動判定（Android Chrome 用機型名，iPhone 依螢幕尺寸判斷系列，PC/Mac 用系統與 GPU）。',
            '모바일판 / PC판은 별도 랭킹(역대·오늘)입니다. 기기 이름은 자동 판정합니다(Android Chrome은 기종명, iPhone은 화면 크기로 계열, PC/Mac은 OS와 GPU).')
    en_only('ニックネームは「トリックハウスバトル」「スペーストリックバトル」と同じ仕組み（最大12文字、重複時は数字を付加、ランキング画面で変更）。同じサイトの他のゲームのニックネームがあれば最初の名前に使います。',
            'Nicknames use the same system as “Trick House Battle” and “Space Trick Battle” (up to 12 characters, a number is added on duplicates, changeable on the ranking screen). If you already have a nickname on another game at this site, that name is used first.',
            '昵称与「Trick House Battle」「Space Trick Battle」相同（最多 12 字，重复时加数字，可在排行榜画面更改）。如果本站其他游戏已有昵称，会优先用作初始名字。',
            '暱稱與「Trick House Battle」「Space Trick Battle」相同（最多 12 字，重複時加數字，可在排行榜畫面更改）。如果本站其他遊戲已有暱稱，會優先用作初始名字。',
            '닉네임은 “Trick House Battle” “Space Trick Battle”과 같은 방식입니다(최대 12자, 중복 시 숫자 추가, 랭킹 화면에서 변경). 같은 사이트의 다른 게임에 닉네임이 있으면 처음 이름으로 씁니다.')

    # long 描画 li (plain text, no children)
    en_only('描画: three.js。メインスレッドは Worker から届く最新の位置・向きを、描画の直前に1回だけ書いて描きます（転送可能な配列を受け渡して往復させるので、描画が計算を待たせることはありません）。ねこは InstancedMesh で描き、カメラに近いねこは画質に応じて最大220匹まで（低はモバイル120匹・PC80匹）9,988ポリゴンの高詳細メッシュ（まるい頭と体、耳の内側、頬、マズル、足と肉球、カーブしたしっぽ）、ほかのねこは同じ形の軽量メッシュで描きます。魚のようなくねりは頂点シェーダーで付けます。画面の上は空、中ほどに水面、下は水中の景色です（青緑の深さ、上からの光の筋、水底のゆれる光、漂う泡、水面のゆらぎ）。海の底は、パステルカラーのかわいいサンゴ礁です（ぷっくりしたサンゴ、ゆれるイソギンチャク、貝、ヒトデ、ウニ、真珠入りの貝、宝箱、ねこのお皿、肉球の岩、毛糸玉、ハート、海藻、きらきら）。魚は出しません。表情は高解像度のテクスチャアトラス（48種のうち水中用18種を使用）、体のポーズは30種（おててあわせ、ばんざい、こたつまんまるなど）。',
            'Rendering: three.js. The main thread writes the latest positions and orientations from the Worker once, just before drawing (transferable arrays are passed back and forth, so rendering never stalls the simulation). Cats are drawn with InstancedMesh. Nearby cats — up to 220 depending on quality (120 on mobile Low, 80 on PC Low) — use a 9,988-polygon high-detail mesh (round head and body, inner ears, cheeks, muzzle, legs and paw pads, curved tail); the others use a lighter mesh of the same shape. Fish-like undulation is added in the vertex shader. The top of the screen is sky, the middle is the water surface, and the bottom is the underwater view (blue-green depth, shafts of light from above, shimmering caustics, drifting bubbles, a rippling surface). The seafloor is a pastel, cute coral reef (plump coral, swaying anemones, shells, starfish, urchins, pearl shells, a treasure chest, a cat dish, paw-print rocks, yarn balls, hearts, seaweed, sparkles). There are no fish. Faces come from a high-resolution texture atlas (18 of 48 faces are used underwater), and there are 30 body poses (paws together, banzai, kotatsu loaf, and more).',
            '绘制：three.js。主线程在即将绘制前，把 Worker 传来的最新位置和朝向只写一次再画（用可转移数组来回传递，所以绘制不会拖住计算）。猫用 InstancedMesh 绘制。靠近镜头的猫按画质最多 220 只（低：手机 120、电脑 80）使用 9,988 多边形的高模（圆脑袋和身体、耳内侧、脸颊、口鼻、脚和肉垫、弯曲的尾巴），其他猫用同外形的轻量网格。像鱼一样的摆动由顶点着色器完成。画面上方是天空，中间是水面，下方是水中景色（蓝绿深度、从上打下的光柱、水底摇曳的光、漂浮的气泡、水面波动）。海底是粉彩色的可爱珊瑚礁（圆润珊瑚、摇曳海葵、贝壳、海星、海胆、带珍珠的贝、宝箱、猫盘、肉垫岩石、毛线球、爱心、海藻、闪光）。不出鱼。表情来自高分辨率纹理图集（48 种中使用 18 种水中表情），身体姿势 30 种（双手合十、万岁、被炉团子等）。',
            '繪製：three.js。主執行緒在即將繪製前，把 Worker 傳來的最新位置和朝向只寫一次再畫（用可轉移陣列來回傳遞，所以繪製不會拖住計算）。貓用 InstancedMesh 繪製。靠近鏡頭的貓依畫質最多 220 隻（低：手機 120、電腦 80）使用 9,988 多邊形的高模（圓腦袋和身體、耳內側、臉頰、口鼻、腳和肉墊、彎曲的尾巴），其他貓用同外形的輕量網格。像魚一樣的擺動由頂點著色器完成。畫面上方是天空，中間是水面，下方是水中景色（藍綠深度、從上打下的光柱、水底搖曳的光、漂浮的氣泡、水面波動）。海底是粉彩色的可愛珊瑚礁（圓潤珊瑚、搖曳海葵、貝殼、海星、海膽、帶珍珠的貝、寶箱、貓盤、肉墊岩石、毛線球、愛心、海藻、閃光）。不出魚。表情來自高解析度紋理圖集（48 種中使用 18 種水中表情），身體姿勢 30 種（雙手合十、萬歲、被爐團子等）。',
            '렌더링: three.js. 메인 스레드는 Worker에서 온 최신 위치·방향을 그리기 직전에 한 번만 써 그립니다(전송 가능한 배열을 주고받으므로 렌더가 계산을 기다리게 하지 않습니다). 고양이는 InstancedMesh로 그리며, 카메라에 가까운 고양이는 화질에 따라 최대 220마리까지(낮은 모바일 120·PC 80) 9,988폴리곤 고정밀 메시(둥근 머리와 몸, 귀 안쪽, 볼, 입주둥이, 발과 육구, 굽은 꼬리)를, 나머지 고양이는 같은 형태의 경량 메시를 씁니다. 물고기처럼 꾸물거리는 움직임은 버텍스 셰이더로 넣습니다. 화면 위는 하늘, 가운데는 수면, 아래는 수중 풍경입니다(청록 깊이, 위에서 내려오는 빛줄기, 바닥의 흔들리는 빛, 떠다니는 거품, 수면의 출렁임). 바다 바닥은 파스텔 톤의 귀여운 산호초입니다(통통한 산호, 흔들리는 말미잘, 조개, 불가사리, 성게, 진주 조개, 보물상자, 고양이 접시, 육구 바위, 실뭉치, 하트, 해조, 반짝이). 물고기는 나오지 않습니다. 표정은 고해상도 텍스처 아틀라스(48종 중 수중용 18종), 몸 포즈는 30종(손 모으기, 만세, 코타츠 뭉치 등)입니다.')

    # pre: exact source text (newlines preserved) is applied in apply_pre()
    return D


def pre_text():
    ja = """/ (このページ)            index.html … 説明・フォルダ構成
/version.json             公開バージョン（新しい版を自動で検出して安全なときに再読み込み）
/game/                    ゲーム本体（プレイURL）
  index.html
  css/style.css
  js/main.js              ゲーム進行・描画・ベンチマーク
  js/physics-worker.js    泳ぎ専用 Web Worker（実時間ペース）
  js/physics-core.js      泳ぎのシミュレーション（14タイプ・壁や仲間をよける・群れ）
  js/designs.js           3000種のデザインカタログ（毛色×柄×白斑）
  js/coat.js              毛なみ・もようのシェーダー
  js/cats.js              ねこの形・表情30・動き30（シェーダー）
  js/rank.js              ランキング・ニックネーム
  js/device.js            端末名の自動判定
  js/fx.js                効果音・紙吹雪・花火
  js/version.js           ビルド時刻
  js/vendor/              three.js r170（MIT）
/server/                  ランキングWorkerのソースとDBスキーマ・保護トリガー"""
    en = """/ (this page)             index.html … about the game & folders
/version.json             published version (detects a new build and reloads when safe)
/game/                    the game itself (play URL)
  index.html
  css/style.css
  js/main.js              game flow, rendering, benchmark
  js/physics-worker.js    swim Web Worker (real-time pace)
  js/physics-core.js      swim simulation (14 types, avoiding walls & friends, schooling)
  js/designs.js           catalog of 3,000 designs (coat × pattern × white spotting)
  js/coat.js              fur / pattern shaders
  js/cats.js              cat shape, 30 faces, 30 motions (shaders)
  js/rank.js              rankings & nicknames
  js/device.js            automatic device-name detection
  js/fx.js                sound, confetti, fireworks
  js/version.js           build timestamp
  js/vendor/              three.js r170 (MIT)
/server/                  ranking Worker source, DB schema, and protection triggers"""
    zhs = """/ (本页)                   index.html … 说明与文件夹结构
/version.json             已发布版本（自动检测新版并在安全时重新加载）
/game/                    游戏本体（游玩 URL）
  index.html
  css/style.css
  js/main.js              游戏进程、绘制、跑分
  js/physics-worker.js    游泳专用 Web Worker（实时节奏）
  js/physics-core.js      游泳模拟（14 种类型、躲避墙壁和同伴、群游）
  js/designs.js           3000 种设计目录（毛色×花纹×白斑）
  js/coat.js              毛色 / 花纹着色器
  js/cats.js              猫的外形、30 种表情、30 种动作（着色器）
  js/rank.js              排行榜与昵称
  js/device.js            自动判定设备名
  js/fx.js                音效、彩屑、烟花
  js/version.js           构建时间
  js/vendor/              three.js r170（MIT）
/server/                  排行榜 Worker 源码、数据库结构与保护触发器"""
    zht = """/ (本頁)                   index.html … 說明與資料夾結構
/version.json             已發布版本（自動偵測新版並在安全時重新載入）
/game/                    遊戲本體（遊玩 URL）
  index.html
  css/style.css
  js/main.js              遊戲進程、繪製、跑分
  js/physics-worker.js    游泳專用 Web Worker（即時節奏）
  js/physics-core.js      游泳模擬（14 種類型、躲避牆壁和同伴、群游）
  js/designs.js           3000 種設計目錄（毛色×花紋×白斑）
  js/coat.js              毛色 / 花紋著色器
  js/cats.js              貓的外形、30 種表情、30 種動作（著色器）
  js/rank.js              排行榜與暱稱
  js/device.js            自動判定裝置名
  js/fx.js                音效、彩屑、煙火
  js/version.js           建置時間
  js/vendor/              three.js r170（MIT）
/server/                  排行榜 Worker 原始碼、資料庫結構與保護觸發器"""
    ko = """/ (이 페이지)              index.html … 설명·폴더 구성
/version.json             공개 버전(새 빌드를 자동 감지하고 안전할 때 다시 로드)
/game/                    게임 본체(플레이 URL)
  index.html
  css/style.css
  js/main.js              게임 진행·렌더링·벤치마크
  js/physics-worker.js    수영 전용 Web Worker(실시간 페이스)
  js/physics-core.js      수영 시뮬레이션(14타입, 벽·동료 회피, 무리)
  js/designs.js           3000종 디자인 카탈로그(털색×무늬×흰 반점)
  js/coat.js              털·무늬 셰이더
  js/cats.js              고양이 형태, 표정 30, 동작 30(셰이더)
  js/rank.js              랭킹·닉네임
  js/device.js            기기 이름 자동 판정
  js/fx.js                효과음, 색종이, 불꽃
  js/version.js           빌드 시각
  js/vendor/              three.js r170(MIT)
/server/                  랭킹 Worker 소스와 DB 스키마·보호 트리거"""
    return ja, {'en': en, 'zh-Hans': zhs, 'zh-Hant': zht, 'ko': ko}


def _norm(s):
    import re
    return re.sub(r'\s+', ' ', s).strip()


# Keyed by normalized Japanese textContent of the element (not innerHTML).
HTML_TR = {
'iPhoneのSafariで7日くらい遊ばなかったとき': {
    'en': 'When you have not played in Safari on iPhone for <strong>about 7 days</strong>',
    'zh-Hans': '在 iPhone 的 Safari 里<strong>大约 7 天没玩</strong>时',
    'zh-Hant': '在 iPhone 的 Safari 裡<strong>大約 7 天沒玩</strong>時',
    'ko': 'iPhone Safari에서 <strong>약 7일 동안 플레이하지 않았을</strong> 때',
},
'※ホーム画面から開いたときはSafariとは記録が別になるので、最初にSafariで引き継ぎIDを発行し、ホーム画面から開いた方で「IDで復元」してください。': {
    'en': '※ Records from the Home Screen icon are separate from Safari. First issue a <a href="/transfer/">Transfer ID</a> in Safari, then use “Restore with ID” from the Home Screen icon.',
    'zh-Hans': '※ 从主屏幕打开时，记录与 Safari 是分开的。请先在 Safari 中签发<a href="/transfer/">转移ID</a>，再从主屏幕打开后使用“用ID还原”。',
    'zh-Hant': '※ 從主畫面開啟時，紀錄與 Safari 是分開的。請先在 Safari 中簽發<a href="/transfer/">轉移ID</a>，再從主畫面開啟後使用「用ID還原」。',
    'ko': '※ 홈 화면에서 열면 Safari와 기록이 따로입니다. 먼저 Safari에서 <a href="/transfer/">이어받기 ID</a>를 발급한 뒤, 홈 화면에서 연 쪽에서 “ID로 복원”하세요.',
},
'3000種類のねこを、猫出しから注ぐ 3Dベンチマークゲーム。猫出しは水面のすぐ上（ギリギリ）にあり、出口から出たねこはすぐに水面へ入って、魚のように最後まで泳ぎ続けます。泳ぐ範囲はPC版もモバイル版も同じで、横幅は猫出しの約3倍、奥行きは深くあります（水槽の壁は見えません）。制限時間60秒で、注いだねこの数を競います。画面がだいたい20fpsを切らない範囲で、ねこを一匹ずつ注ぎます。端末が速いほどたくさん注げます。': {
    'en': 'A <b>3D benchmark game</b> where you pour 3,000 kinds of cats from the <b>Cat Spout</b>. The Cat Spout sits just above the water, and cats that leave the exit enter the water right away and keep swimming like fish until the end. The swimming area is the same in PC and Mobile modes — about three times as wide as the Cat Spout, and deep (the tank walls are out of sight). In 60 seconds you compete on the <b>number of cats poured</b>. Cats are poured one by one as long as the screen stays around 20 fps. Faster devices pour more.',
    'zh-Hans': '从<b>猫咪出口</b>注入 3000 种猫咪的<b>3D 跑分游戏</b>。猫咪出口就在水面正上方（几乎贴着水面），从出口出来的猫马上进入水中，像鱼一样一直游到结束。电脑版和手机版的游泳范围相同，宽度约是猫咪出口的 3 倍，纵深很深（看不到水槽的墙壁）。限时 60 秒，比拼<b>注入的猫咪数量</b>。在画面大致不低于 20fps 的范围内一只一只地注入。设备越快，注入得越多。',
    'zh-Hant': '從<b>貓咪出口</b>注入 3000 種貓咪的<b>3D 跑分遊戲</b>。貓咪出口就在水面正上方（幾乎貼著水面），從出口出來的貓馬上進入水中，像魚一樣一直游到結束。電腦版和手機版的游泳範圍相同，寬度約是貓咪出口的 3 倍，縱深很深（看不到水槽的牆壁）。限時 60 秒，比拼<b>注入的貓咪數量</b>。在畫面大致不低於 20fps 的範圍內一隻一隻地注入。裝置越快，注入得越多。',
    'ko': '<b>고양이 출구</b>에서 3000종류의 고양이를 붓는 <b>3D 벤치마크 게임</b>입니다. 고양이 출구는 수면 바로 위(거의 맞닿을 정도)에 있고, 출구에서 나온 고양이는 바로 물로 들어가 물고기처럼 끝까지 헤엄칩니다. 헤엄 범위는 PC판과 모바일판이 같고, 가로는 고양이 출구의 약 3배, 깊이는 충분히 깊습니다(수조 벽은 보이지 않습니다). 제한 시간 60초 동안 <b>부은 고양이 수</b>를 겨룹니다. 화면이 대략 20fps 아래로 떨어지지 않는 범위에서 한 마리씩 붓습니다. 기기가 빠를수록 더 많이 붓습니다.',
},
'猫出しはドラッグ / スワイプ（PCは ←→ / A・D キーも）で左右に動かせます。猫出しは水面のすぐ上（ギリギリ）にあり、底の出口からねこが一匹ずつ空中に出て、すぐに水面へ入ります。水に入ったあとねこは積もらず、奥行きのある水の中をずっと泳ぎます。猫出しは泳ぐ範囲の横いっぱいに動かせます。': {
    'en': 'Drag / swipe the <b>Cat Spout</b> left and right (on PC you can also use ←→ or A/D). It sits just above the water, and cats leave the exit at the bottom one by one, then enter the water right away. Once in the water they do not pile up — they keep swimming in a deep volume of water. You can move the Cat Spout across the full width of the swim area.',
    'zh-Hans': '可拖动 / 滑动<b>猫咪出口</b>左右移动（电脑也可用 ←→ 或 A/D 键）。它就在水面正上方，猫从底部出口一只一只进入空中，然后马上入水。入水后猫不会堆叠，会在有纵深的水里一直游。猫咪出口可以在游泳范围的整个宽度上移动。',
    'zh-Hant': '可拖曳 / 滑動<b>貓咪出口</b>左右移動（電腦也可用 ←→ 或 A/D 鍵）。它就在水面正上方，貓從底部出口一隻一隻進入空中，然後馬上入水。入水後貓不會堆疊，會在有縱深的水裡一直游。貓咪出口可以在游泳範圍的整個寬度上移動。',
    'ko': '<b>고양이 출구</b>는 드래그 / 스와이프(PC는 ←→ 또는 A·D 키도)로 좌우로 움직일 수 있습니다. 수면 바로 위에 있으며, 바닥 출구에서 고양이가 한 마리씩 공중으로 나와 바로 수면으로 들어갑니다. 물에 들어간 뒤 고양이는 쌓이지 않고, 깊이 있는 물속을 계속 헤엄칩니다. 고양이 출구는 헤엄 범위의 가로 끝까지 움직일 수 있습니다.',
},
'60秒で注いだねこの数がスコアです。自己ベストを超えると派手にお祝いします。スコアは、画面を20fpsでなめらかに保てる範囲で、その端末が何匹注げたかを表します（出る数の最大は、PC版は1秒に約300匹＝約3ミリ秒に1匹、モバイル版は1秒に約75匹＝約13ミリ秒に1匹です。PC版とモバイル版のランキングは別々です）。': {
    'en': 'Your score is how many cats you poured in 60 seconds. Beating your personal best gets a flashy celebration. The score shows <b>how many cats this device could pour while keeping the screen smooth at 20 fps</b> (the cap is about 300 cats/sec on PC ≈ one every 3 ms, and about 75 cats/sec on Mobile ≈ one every 13 ms. PC and Mobile rankings are separate).',
    'zh-Hans': '60 秒内注入的猫咪数量就是分数。打破个人最好成绩会有华丽的庆祝。分数表示的是<b>在把画面流畅保持在 20fps 的前提下，这台设备能注入多少只</b>（上限：电脑版约每秒 300 只＝约 3 毫秒 1 只，手机版约每秒 75 只＝约 13 毫秒 1 只。电脑版和手机版排行榜是分开的）。',
    'zh-Hant': '60 秒內注入的貓咪數量就是分數。打破個人最佳成績會有華麗的慶祝。分數表示的是<b>在把畫面流暢保持在 20fps 的前提下，這台裝置能注入多少隻</b>（上限：電腦版約每秒 300 隻＝約 3 毫秒 1 隻，手機版約每秒 75 隻＝約 13 毫秒 1 隻。電腦版和手機版排行榜是分開的）。',
    'ko': '60초 동안 부은 고양이 수가 점수입니다. 개인 최고를 넘으면 화려하게 축하해 줍니다. 점수는 <b>화면을 20fps로 부드럽게 유지하는 범위에서 그 기기가 몇 마리를 부을 수 있었는지</b>를 나타냅니다(최대는 PC판 초당 약 300마리＝약 3밀리초당 1마리, 모바일판 초당 약 75마리＝약 13밀리초당 1마리입니다. PC판과 모바일판 랭킹은 별개입니다).',
},
'ランキングに登録できるのは、パソコンでPC版を遊んだときと、スマートフォン（またはタブレット）でモバイル版を遊んだときだけです。パソコンでモバイル版を遊んだり、スマホでPC版を遊んだりしてもプレイ自体はできますが、その記録はランキングに登録されません。自己ベスト（この端末の記録）は、どの組み合わせでも更新されます。': {
    'en': '<b>Scores can be submitted to the ranking only when you play the PC mode on a computer, or the Mobile mode on a phone (or tablet).</b> You can still play PC mode on a phone or Mobile mode on a computer, but those runs are not submitted. Your personal best (saved on this device) updates in every combination.',
    'zh-Hans': '<b>只有在电脑上玩电脑版、或在手机（或平板）上玩手机版时，成绩才能登记到排行榜。</b>在电脑上玩手机版、或在手机上玩电脑版，游戏本身仍可玩，但该成绩不会登记。个人最好（本机记录）在任何组合下都会更新。',
    'zh-Hant': '<b>只有在電腦上玩電腦版、或在手機（或平板）上玩手機版時，成績才能登記到排行榜。</b>在電腦上玩手機版、或在手機上玩電腦版，遊戲本身仍可玩，但該成績不會登記。個人最佳（本機紀錄）在任何組合下都會更新。',
    'ko': '<b>랭킹에 등록되는 것은 컴퓨터에서 PC판을 했을 때와, 스마트폰(또는 태블릿)에서 모바일판을 했을 때뿐입니다.</b> 컴퓨터에서 모바일판을 하거나 폰에서 PC판을 해도 플레이 자체는 되지만, 그 기록은 랭킹에 등록되지 않습니다. 개인 최고(이 기기의 기록)는 어떤 조합에서든 갱신됩니다.',
},
'ねこは猫出しの出口から一匹ずつ空中に出ます。画面の描画フレームレート（約0.5秒でならした値）を見て注ぐ速さ（匹/秒）を自動調整し、だいたい20fpsを切らないようにします。はじまりから最速（PC版は約300匹/秒＝約3ミリ秒に1匹、モバイル版は約75匹/秒＝約13ミリ秒に1匹）で注ぎ、だいたい24〜26fpsまで下がってきそうになったら先にゆるめ、20fpsは切らないようにします。余裕が戻ったらまた最速にします。読み込みや画面切替の長いフレームは、速さの判断には使いません。画面右上のゲージはいまのFPSで、0〜60の目盛りの線が20fpsです。20fpsを守るために注ぎをゆるめているときは色が変わります。': {
    'en': '<b>Cats leave the Cat Spout exit one by one into the air.</b> Pour speed (cats/sec) is adjusted automatically from the on-screen frame rate (smoothed over about 0.5 seconds) so that it <b>stays around 20 fps</b>. It starts at full speed (about 300 cats/sec on PC ≈ one every 3 ms, about 75 cats/sec on Mobile ≈ one every 13 ms). <b>If fps is about to fall to roughly 24–26, it eases off early</b> so 20 fps is not crossed. When there is headroom again, it returns to full speed. Long frames from loading or screen changes are ignored when judging speed. The gauge at the top right is the current FPS; the tick on the 0–60 scale is 20 fps. The color changes when pour speed is being eased to protect 20 fps.',
    'zh-Hans': '<b>猫从猫咪出口一只一只进入空中。</b>系统会根据画面帧率（约 0.5 秒的平滑值）自动调整注入速度（只/秒），<b>尽量不低于约 20fps</b>。一开始就用最快速度注入（电脑版约 300 只/秒＝约 3 毫秒 1 只，手机版约 75 只/秒＝约 13 毫秒 1 只），<b>如果快要降到大约 24–26fps 就会提前放慢</b>，以免跌破 20fps。有余量时再回到最快。加载或切屏造成的长帧不用于判断速度。右上角的条是当前 FPS，0–60 刻度上的线是 20fps。为了守住 20fps 而放慢注入时，颜色会改变。',
    'zh-Hant': '<b>貓從貓咪出口一隻一隻進入空中。</b>系統會根據畫面幀率（約 0.5 秒的平滑值）自動調整注入速度（隻/秒），<b>盡量不低於約 20fps</b>。一開始就用最快速度注入（電腦版約 300 隻/秒＝約 3 毫秒 1 隻，手機版約 75 隻/秒＝約 13 毫秒 1 隻），<b>如果快要降到大約 24–26fps 就會提前放慢</b>，以免跌破 20fps。有餘量時再回到最快。載入或切屏造成的長幀不用於判斷速度。右上角的條是當前 FPS，0–60 刻度上的線是 20fps。為了守住 20fps 而放慢注入時，顏色會改變。',
    'ko': '<b>고양이는 고양이 출구에서 한 마리씩 공중으로 나옵니다.</b> 화면의 프레임레이트(약 0.5초로 고른 값)를 보고 붓는 속도(마리/초)를 자동 조절해 <b>대략 20fps 아래로 떨어지지 않게</b> 합니다. 처음부터 최고 속도(PC판 약 300마리/초＝약 3밀리초당 1마리, 모바일판 약 75마리/초＝약 13밀리초당 1마리)로 붓고, <b>대략 24–26fps까지 떨어질 것 같으면 먼저 늦춥니다</b>. 여유가 돌아오면 다시 최고 속도로 합니다. 로딩이나 화면 전환의 긴 프레임은 속도 판단에 쓰지 않습니다. 화면 오른쪽 위 게이지가 현재 FPS이고, 0–60 눈금의 선이 20fps입니다. 20fps를 지키기 위해 붓기를 늦출 때는 색이 바뀝니다.',
},
'泳ぎ: ねこは空中を以前の10倍の速さで落ち、水面でしぶきと泡を出して入水したあと、最後まで泳ぎ続けます（積もらない・止まらない）。浮力はちょうどつりあっていて沈みません。魚のように、進行方向へ体を向け、なめらかに曲がり、速さに合わせて体と尾をくねらせます。壁・水面・水底・岩・猫出し・仲間をよけて、水の中いっぱいに広がります（群れで泳ぐ子たちはまとまります）。ねこの一部（全部ではない）は奥まで泳いでから手前へ戻ってきて、まっすぐカメラに向かってくる子もいます。近づくと大きく見え、ガラスの手前で向きを変えます。計算は描画とは別スレッドの Web Worker で、固定 1/60 秒のステップで進めます。物理エンジンは使いません。計算が実時間に遅れると、注ぐ速さをゆるめます。': {
    'en': 'Swimming: cats fall through the air ten times faster than before, splash and bubble as they enter the water, then <b>keep swimming until the end</b> (they never pile up or stop). Buoyancy is balanced so they do not sink. Like fish, they face their direction of travel, turn smoothly, and undulate body and tail with speed. They avoid walls, the surface, the floor, rocks, the Cat Spout, and other cats, and spread through the whole volume (the ones that school stay together). Some cats (not all) swim to the back and then return; some come straight toward the camera. They look larger as they approach, then turn just in front of the glass. The simulation runs on a <b>Web Worker</b> thread, separate from rendering, in fixed 1/60-second steps. There is no physics engine. If the simulation lags behind real time, pour speed is eased.',
    'zh-Hans': '游泳：猫在空中下落的速度是以前的 10 倍，入水时溅起水花和气泡，然后<b>一直游到结束</b>（不堆叠、不停下）。浮力正好平衡，不会沉底。它们像鱼一样朝向前进方向，转弯平滑，并根据速度扭动身体和尾巴。会避开墙壁、水面、水底、岩石、猫咪出口和同伴，向整片水域展开（群游的会聚在一起）。一部分猫（不是全部）会游到深处再回到近处，也有一直朝镜头游来的。靠近时看起来更大，会在玻璃前转向。计算在与绘制分开的线程上的 <b>Web Worker</b> 中，以固定 1/60 秒步进。不使用物理引擎。计算跟不上实时时，会放慢注入。',
    'zh-Hant': '游泳：貓在空中下落的速度是以前的 10 倍，入水時濺起水花和氣泡，然後<b>一直游到結束</b>（不堆疊、不停下）。浮力正好平衡，不會沉底。牠們像魚一樣朝向前進方向，轉彎平滑，並根據速度扭動身體和尾巴。會避開牆壁、水面、水底、岩石、貓咪出口和同伴，向整片水域展開（群游的會聚在一起）。一部分貓（不是全部）會游到深處再回到近處，也有一直朝鏡頭游來的。靠近時看起來更大，會在玻璃前轉向。計算在與繪製分開的執行緒上的 <b>Web Worker</b> 中，以固定 1/60 秒步進。不使用物理引擎。計算跟不上即時時，會放慢注入。',
    'ko': '수영: 고양이는 공중을 이전의 10배 속도로 떨어지고, 수면에서 물보라와 거품을 내며 입수한 뒤 <b>끝까지 계속 헤엄칩니다</b>(쌓이지 않고 멈추지 않습니다). 부력이 딱 맞아 가라앉지 않습니다. 물고기처럼 진행 방향으로 몸을 돌리고, 부드럽게 꺾이며, 속도에 맞춰 몸과 꼬리를 굽힙니다. 벽·수면·바닥·바위·고양이 출구·동료를 피해 물속 가득 퍼집니다(무리 수영하는 아이들은 함께 다닙니다). 일부 고양이(전부는 아님)는 안쪽까지 헤엄친 뒤 앞으로 돌아오고, 카메라로 곧장 다가오는 아이도 있습니다. 가까워지면 크게 보이고, 유리 앞에서 방향을 바꿉니다. 계산은 렌더와 다른 스레드의 <b>Web Worker</b>에서 고정 1/60초 스텝으로 진행합니다. 물리 엔진은 쓰지 않습니다. 계산이 실시간보다 늦으면 붓는 속도를 늦춥니다.',
},
'水の高さ: 猫出しは水面のすぐ上（ギリギリ）にあり、出口と水面のあいだには波に触れない程度のごく小さいすきまがあります。ねこは出口から出て、すぐに水に入ります。水面から水底までの深さは以前の2倍です（PC版とモバイル版で同じ）。画面は猫出しのすぐ上から、泳ぐ中央をアップで映します（水底のほうは切れてもかまいません）。泳ぐ範囲の横幅は猫出しの約3倍で、PC版とモバイル版で同じです。奥行きはこれまでどおり深く、ねこは縁でゆるく向きを変え、奥のほうへ広がっていきます（遠くのねこは霞んでいきます）。猫出しは左に動かすと反時計回り、右に動かすと時計回りに傾きます（位置に比例＋動かしている間は少し傾く）。ねこは猫出しの下向きに出て、空中を落ちます。': {
    'en': 'Water height: the <b>Cat Spout sits just above the water</b>, with only a tiny gap so the exit does not touch the waves. Cats leave the exit and enter the water immediately. Depth from the surface to the floor is twice what it used to be (the same in PC and Mobile). The camera frames from just above the Cat Spout and close-ups the middle of the swim (it is fine if the floor is cropped). The swim area is about three times as wide as the Cat Spout, and the same in both modes. Depth is as deep as ever; cats turn gently at the edges and spread farther back (distant cats fade into haze). The Cat Spout tilts counterclockwise when moved left and clockwise when moved right (in proportion to position, plus a little extra while you are moving it). Cats leave pointing downward and fall through the air.',
    'zh-Hans': '水深：<b>猫咪出口就在水面正上方（几乎贴着）</b>，出口和水面之间只有刚好转开波浪的极小缝隙。猫从出口出来后马上入水。从水面到水底的深度是以前的两倍（电脑版和手机版相同）。画面从猫咪出口稍上方起，特写游泳区域的中部（水底被裁切也没关系）。游泳范围的宽度约是猫咪出口的 3 倍，两个模式相同。纵深一如既往地深，猫在边缘轻轻转向，向深处展开（远处的猫会渐渐朦胧）。猫咪出口向左移动时逆时针倾斜，向右则顺时针（与位置成正比，移动过程中再多倾斜一点）。猫朝下离开出口，在空中下落。',
    'zh-Hant': '水深：<b>貓咪出口就在水面正上方（幾乎貼著）</b>，出口和水面之間只有剛好轉開波浪的極小縫隙。貓從出口出來後馬上入水。從水面到水底的深度是以前的兩倍（電腦版和手機版相同）。畫面從貓咪出口稍上方起，特寫游泳區域的中部（水底被裁切也沒關係）。游泳範圍的寬度約是貓咪出口的 3 倍，兩個模式相同。縱深一如既往地深，貓在邊緣輕輕轉向，向深處展開（遠處的貓會漸漸朦朧）。貓咪出口向左移動時逆時針傾斜，向右則順時針（與位置成正比，移動過程中再多傾斜一點）。貓朝下離開出口，在空中下落。',
    'ko': '물 높이: <b>고양이 출구는 수면 바로 위(거의 맞닿을 정도)에</b> 있으며, 출구와 수면 사이에는 파도에 닿지 않을 정도의 아주 작은 틈만 있습니다. 고양이는 출구에서 나와 바로 물에 들어갑니다. 수면에서 바닥까지 깊이는 이전의 2배입니다(PC판과 모바일판이 같습니다). 화면은 고양이 출구 바로 위에서, 헤엄치는 중앙을 클로즈업합니다(바닥 쪽이 잘려도 괜찮습니다). 헤엄 범위의 가로는 고양이 출구의 약 3배이고 두 모드가 같습니다. 깊이는 여전히 깊고, 고양이는 가장자리에서 천천히 방향을 바꿔 안쪽으로 퍼집니다(먼 고양이는 흐려집니다). 고양이 출구는 왼쪽으로 움직이면 반시계, 오른쪽으로 움직이면 시계 방향으로 기울입니다(위치에 비례 + 움직이는 동안 조금 더 기울어짐). 고양이는 출구에서 아래를 향해 나와 공중으로 떨어집니다.',
},
'スコア: 60秒（本当の時計の時間。Worker 自身の時計で計測）で注いだねこの総数。一度出たねこは、計測が終わるまで画面に残ります（古いねこの再利用や入れ替えはしません）。20fpsを保ったまま何匹まで注げるかが端末の力になります。': {
    'en': 'Score: the total number of cats poured in 60 seconds (real wall-clock time, measured on the Worker’s own clock). Once a cat has appeared, it stays on screen until the run ends (old cats are never reused or swapped out). <b>How many you can pour while holding 20 fps</b> is the measure of the device.',
    'zh-Hans': '分数：60 秒（真正的时钟时间，由 Worker 自己的时钟测量）内注入的猫咪总数。一旦出现的猫会留在画面上直到计时结束（不会复用或替换旧猫）。<b>在保持 20fps 的前提下能注入多少只</b>，就是这台设备的实力。',
    'zh-Hant': '分數：60 秒（真正的時鐘時間，由 Worker 自己的時鐘測量）內注入的貓咪總數。一旦出現的貓會留在畫面上直到計時結束（不會複用或替換舊貓）。<b>在保持 20fps 的前提下能注入多少隻</b>，就是這台裝置的實力。',
    'ko': '점수: 60초(실제 시계 시간. Worker 자신의 시계로 측정) 동안 부은 고양이 총수입니다. 한 번 나온 고양이는 계측이 끝날 때까지 화면에 남습니다(옛 고양이를 재사용하거나 바꾸지 않습니다). <b>20fps를 유지한 채 몇 마리까지 부을 수 있는지</b>가 기기의 힘입니다.',
},
'画質は端末に合わせて自動で切りかわります（低・中・高・最高）。PCは「最高」から始め、描画に時間がかかりすぎたらすぐ下げます。モバイルは「中」から始め、余裕があれば上げます。見ているのは「描画にかかった時間（GPUの時間）」と画面の更新間隔なので、30Hzの画面でも判断できます。画面の右上に 画質: 最高 のように出ます。注ぐ速さを決める20fpsのルールとは別に働きます。': {
    'en': '<b>Quality switches automatically to match the device (Low, Medium, High, Ultra).</b> PC starts at Ultra and drops quickly if a frame takes too long. Mobile starts at Medium and rises if there is headroom. It watches “time spent drawing (GPU time)” and the display refresh interval, so it can still judge a 30 Hz screen. It appears at the top right as <b>Quality: Ultra</b>. This is separate from the 20 fps rule that governs pour speed.',
    'zh-Hans': '<b>画质会随设备自动切换（低、中、高、最高）。</b>电脑从“最高”开始，绘制耗时过长就立刻下调。手机从“中”开始，有余量再上调。观察的是“绘制耗时（GPU 时间）”和画面刷新间隔，所以 30Hz 屏幕也能判断。会在右上角显示为 <b>画质: 最高</b>。它与决定注入速度的 20fps 规则分开工作。',
    'zh-Hant': '<b>畫質會隨裝置自動切換（低、中、高、最高）。</b>電腦從「最高」開始，繪製耗時過長就立刻下調。手機從「中」開始，有餘量再上調。觀察的是「繪製耗時（GPU 時間）」和畫面刷新間隔，所以 30Hz 螢幕也能判斷。會在右上角顯示為 <b>畫質: 最高</b>。它與決定注入速度的 20fps 規則分開工作。',
    'ko': '<b>화질은 기기에 맞춰 자동으로 바뀝니다(낮음·중간·높음·최고).</b> PC는 “최고”에서 시작해, 그리는 데 너무 오래 걸리면 바로 내립니다. 모바일은 “중간”에서 시작해 여유가 있으면 올립니다. 보는 것은 “그리는 데 걸린 시간(GPU 시간)”과 화면 갱신 간격이라 30Hz 화면에서도 판단할 수 있습니다. 화면 오른쪽 위에 <b>화질: 최고</b>처럼 나타납니다. 붓는 속도를 정하는 20fps 규칙과는 따로 동작합니다.',
},
'登録できるのは、パソコン→PC版、スマートフォン／タブレット→モバイル版の組み合わせだけです。違う組み合わせで遊んでも記録はランキングに載りません（この端末の自己ベストは残ります）。': {
    'en': 'Only these combinations can be submitted: <b>computer → PC mode</b>, <b>phone/tablet → Mobile mode</b>. You can still play other combinations, but those runs do not appear on the ranking (your personal best on this device is still kept).',
    'zh-Hans': '只有以下组合可以登记：<b>电脑→电脑版</b>，<b>手机/平板→手机版</b>。用其他组合也能玩，但成绩不会上榜（本机的个人最好仍会保留）。',
    'zh-Hant': '只有以下組合可以登記：<b>電腦→電腦版</b>，<b>手機/平板→手機版</b>。用其他組合也能玩，但成績不會上榜（本機的個人最佳仍會保留）。',
    'ko': '등록되는 것은 <b>컴퓨터→PC판</b>, <b>스마트폰/태블릿→모바일판</b> 조합뿐입니다. 다른 조합으로 플레이해도 기록은 랭킹에 오르지 않습니다(이 기기의 개인 최고는 남습니다).',
},
'サーバー: Cloudflare Worker neko-bench-ranking（テスト用 neko-bench-ranking-test）。記録は削除・改ざんできないようデータベースで保護し、매일バックアップしています。': {
},
'スマホを買い替える前に「引き継ぎ」ボタンで引き継ぎID（8文字＋6けたの数字）を発行してメモしてください（ゲーム画面の「引き継ぎ」ボタンからも開けます）。新しいスマホでは同じページの「IDで復元」で記録を戻せます。': {
    'en': 'Before you replace your phone, use the <a href="/transfer/" style="color:inherit;font-weight:900">“Transfer”</a> button to issue a <b>Transfer ID</b> (8 letters + 6 digits) and write it down (you can also open this from the “Transfer” button on the game screen). On the new phone, restore your records with “Restore with ID” on the same page.',
    'zh-Hans': '更换手机前，请用<a href="/transfer/" style="color:inherit;font-weight:900">“转移”</a>按钮签发<b>转移ID</b>（8 个字母＋6 位数字）并记下来（也可以从游戏画面的“转移”按钮打开）。在新手机上，于同一页面使用“用ID还原”即可恢复记录。',
    'zh-Hant': '更換手機前，請用<a href="/transfer/" style="color:inherit;font-weight:900">「轉移」</a>按鈕簽發<b>轉移ID</b>（8 個字母＋6 位數字）並記下來（也可以從遊戲畫面的「轉移」按鈕打開）。在新手機上，於同一頁面使用「用ID還原」即可恢復紀錄。',
    'ko': '폰을 바꾸기 전에 <a href="/transfer/" style="color:inherit;font-weight:900">“이어받기”</a> 버튼으로 <b>이어받기 ID</b>(문자 8자＋숫자 6자리)를 발급해 메모하세요(게임 화면의 “이어받기” 버튼에서도 열 수 있습니다). 새 폰에서는 같은 페이지의 “ID로 복원”으로 기록을 되돌릴 수 있습니다.',
},
}

# fix server key in apply_html_blocks() using exact JA from file.

def apply_html_blocks(D, html_path):
    """Register html:<exact innerHTML> keys from the live explanation page."""
    import re
    from pathlib import Path
    from bs4 import BeautifulSoup, Tag
    src = Path(html_path).read_text()
    soup = BeautifulSoup(src, 'html.parser')
    for t in soup(['script', 'style']):
        t.decompose()
    # server + any remaining
    HTML_TR['サーバー: Cloudflare Worker neko-bench-ranking（テスト用 neko-bench-ranking-test）。記録は削除・改ざんできないようデータベースで保護し、毎日バックアップしています。'] = {
        'en': 'Server: Cloudflare Worker <code>neko-bench-ranking</code> (test: <code>neko-bench-ranking-test</code>). Records are protected in the database against deletion and tampering, and backed up every day.',
        'zh-Hans': '服务器：Cloudflare Worker <code>neko-bench-ranking</code>（测试用 <code>neko-bench-ranking-test</code>）。记录在数据库中受保护，无法删除或篡改，并每日备份。',
        'zh-Hant': '伺服器：Cloudflare Worker <code>neko-bench-ranking</code>（測試用 <code>neko-bench-ranking-test</code>）。紀錄在資料庫中受保護，無法刪除或篡改，並每日備份。',
        'ko': '서버: Cloudflare Worker <code>neko-bench-ranking</code>(테스트용 <code>neko-bench-ranking-test</code>). 기록은 삭제·변조되지 않도록 데이터베이스로 보호하고, 매일 백업합니다.',
    }
    n = 0
    for el in soup.find_all(['p', 'li', 'h2', 'h3']):
        ch = [c for c in el.children if isinstance(c, Tag)]
        if not ch:
            continue
        tx = _norm(el.get_text())
        tr = HTML_TR.get(tx)
        if not tr:
            continue
        inner = ''.join(str(c) for c in el.children).strip()
        # Prefer exact innerHTML from the raw source when possible
        # BeautifulSoup may change quotes; try to find the raw substring.
        raw = _raw_inner(src, el.name, inner, tx)
        key = 'html:' + raw
        D[key] = dict(tr)
        n += 1
    return n


def _raw_inner(src, tag, soup_inner, text_norm):
    """Best-effort exact innerHTML from the source file."""
    import re
    # Search opening tags of this type and compare normalized text
    for m in re.finditer(r'<%s(\s[^>]*)?>([\s\S]*?)</%s>' % (tag, tag), src):
        inner = m.group(2).strip()
        # strip tags for text compare
        tx = _norm(re.sub(r'<[^>]+>', '', inner))
        if tx == text_norm:
            return inner
    return soup_inner


def apply_pre(D):
    ja, rec = pre_text()
    D[ja] = rec
