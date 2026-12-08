# -*- coding: utf-8 -*-
# Design-name component dictionaries for 猫ベンチ i18n.
LANGS = ['en','zh-Hans','zh-Hant','ko','es','pt','fr','de','it','ru','id','th','vi','tr','ar','hi']

# each value is a 16-tuple in LANGS order
# Bases (animals, patterns, coat terms). 柄 forms are auto-derived unless listed in NO_AUTO_PAT or overridden in EXTRA.

BASE = {
'パンダ': ('panda','熊猫','熊貓','팬더','panda','panda','panda','Panda','panda','панда','panda','แพนด้า','gấu trúc','panda','باندا','पांडा'),
'レッサーパンダ': ('red panda','小熊猫','小熊貓','레서판다','panda rojo','panda-vermelho','panda roux','Kleiner Panda','panda rosso','красная панда','panda merah','แพนด้าแดง','gấu trúc đỏ','kızıl panda','باندا أحمر','रेड पांडा'),
'トラ': ('tiger','虎','虎','호랑이','tigre','tigre','tigre','Tiger','tigre','тигр','harimau','เสือ','hổ','kaplan','نمر','बाघ'),
'タイガー': ('tiger','虎','虎','타이거','tigre','tigre','tigre','Tiger','tigre','тигр','harimau','เสือ','hổ','kaplan','نمر','बाघ'),
'ホワイトタイガー': ('white tiger','白虎','白虎','화이트 타이거','tigre blanco','tigre-branco','tigre blanc','weißer Tiger','tigre bianco','белый тигр','harimau putih','เสือขาว','hổ trắng','beyaz kaplan','نمر أبيض','सफेद बाघ'),
'ゴールデンタイガー': ('golden tiger','金虎','金虎','골든 타이거','tigre dorado','tigre-dourado','tigre doré','goldener Tiger','tigre dorato','золотой тигр','harimau emas','เสือทอง','hổ vàng','altın kaplan','نمر ذهبي','सुनहरा बाघ'),
'ピンクタイガー': ('pink tiger','粉虎','粉虎','핑크 타이거','tigre rosa','tigre-rosa','tigre rose','rosa Tiger','tigre rosa','розовый тигр','harimau merah muda','เสือชมพู','hổ hồng','pembe kaplan','نمر وردي','गुलाबी बाघ'),
'ブルータイガー': ('blue tiger','蓝虎','藍虎','블루 타이거','tigre azul','tigre-azul','tigre bleu','blauer Tiger','tigre blu','голубой тигр','harimau biru','เสือน้ำเงิน','hổ xanh','mavi kaplan','نمر أزرق','नीला बाघ'),
'ミントタイガー': ('mint tiger','薄荷虎','薄荷虎','민트 타이거','tigre menta','tigre-menta','tigre menthe','Minz-Tiger','tigre menta','мятный тигр','harimau mint','เสือมิ้นต์','hổ bạc hà','nane kaplan','نمر نعناعي','पुदीना बाघ'),
'キリン': ('giraffe','长颈鹿','長頸鹿','기린','jirafa','girafa','girafe','Giraffe','giraffa','жираф','jerapah','ยีราฟ','hươu cao cổ','zürafa','زرافة','जिराफ़'),
'ペンギン': ('penguin','企鹅','企鵝','펭귄','pingüino','pinguim','pingouin','Pinguin','pinguino','пингвин','penguin','เพนกวิน','chim cánh cụt','penguen','بطريق','पेंगुइन'),
'コウテイペンギン': ('emperor penguin','皇帝企鹅','皇帝企鵝','황제펭귄','pingüino emperador','pinguim-imperador','manchot empereur','Kaiserpinguin','pinguino imperatore','императорский пингвин','pinguin kaisar','เพนกวินจักรพรรดิ','cánh cụt hoàng đế','imparator penguen','بطريق إمبراطور','एम्परर पेंगुइन'),
'キツネ': ('fox','狐狸','狐狸','여우','zorro','raposa','renard','Fuchs','volpe','лиса','rubah','สุนัขจิ้งจอก','cáo','tilki','ثعلب','लोमड़ी'),
'ホッキョクギツネ': ('arctic fox','北极狐','北極狐','북극여우','zorro ártico','raposa-do-ártico','renard arctique','Polarfuchs','volpe artica','песец','rubah kutub','สุนัขจิ้งจอกขั้วโลก','cáo Bắc Cực','kutup tilkisi','ثعلب قطبي','आर्कटिक लोमड़ी'),
'オオカミ': ('wolf','狼','狼','늑대','lobo','lobo','loup','Wolf','lupo','волк','serigala','หมาป่า','sói','kurt','ذئب','भेड़िया'),
'ホッキョクグマ': ('polar bear','北极熊','北極熊','북극곰','oso polar','urso-polar','ours polaire','Eisbär','orso polare','белый медведь','beruang kutub','หมีขั้วโลก','gấu Bắc Cực','kutup ayısı','دب قطبي','ध्रुवीय भालू'),
'カワウソ': ('otter','水獭','水獺','수달','nutria','lontra','loutre','Otter','lontra','выдра','berang-berang','นาก','rái cá','su samuru','قضاعة','ऊदबिलाव'),
'コツメカワウソ': ('small-clawed otter','小爪水獭','小爪水獺','잔손톱수달','nutria enana','lontra-anã','loutre cendrée','Zwergotter','lontra dalle unghie corte','бескоготная выдра','berang-berang kecil','นากเล็บสั้น','rái cá móng ngắn','kısa tırnaklı su samuru','قضاعة صغيرة المخالب','छोटे पंजे वाला ऊदबिलाव'),
'ラッコ': ('sea otter','海獭','海獺','해달','nutria marina','lontra-marinha','loutre de mer','Seeotter','lontra marina','калан','berang laut','นากทะเล','rái cá biển','deniz samuru','قضاعة بحرية','समुद्री ऊदबिलाव'),
'アザラシ': ('seal','海豹','海豹','물범','foca','foca','phoque','Robbe','foca','тюлень','anjing laut','แมวน้ำ','hải cẩu','fok','فقمة','सील'),
'ゴマフアザラシ': ('spotted seal','斑海豹','斑海豹','점박이물범','foca moteada','foca-pintada','phoque tacheté','Largha-Robbe','foca maculata','пятнистый тюлень','anjing laut tutul','แมวน้ำลายจุด','hải cẩu đốm','benekli fok','فقمة رقطاء','धब्बेदार सील'),
'ジンベエザメ': ('whale shark','鲸鲨','鯨鯊','고래상어','tiburón ballena','tubarão-baleia','requin-baleine','Walhai','squalo balena','китовая акула','hiu paus','ฉลามวาฬ','cá nhám voi','balina köpekbalığı','قرش الحوت','व्हेल शार्क'),
'サメ': ('shark','鲨鱼','鯊魚','상어','tiburón','tubarão','requin','Hai','squalo','акула','hiu','ฉลาม','cá mập','köpekbalığı','قرش','शार्क'),
'イルカ': ('dolphin','海豚','海豚','돌고래','delfín','golfinho','dauphin','Delfin','delfino','дельфин','lumba-lumba','โลมา','cá heo','yunus','دلفين','डॉल्फ़िन'),
'シャチ': ('orca','虎鲸','虎鯨','범고래','orca','orca','orque','Orca','orca','косатка','orca','เพชฌฆาต','cá voi sát thủ','orka','أوركا','ऑर्का'),
'クジラ': ('whale','鲸','鯨','고래','ballena','baleia','baleine','Wal','balena','кит','paus','วาฬ','cá voi','balina','حوت','व्हेल'),
'ウミガメ': ('sea turtle','海龟','海龜','바다거북','tortuga marina','tartaruga-marinha','tortue marine','Meeresschildkröte','tartaruga marina','морская черепаха','penyu laut','เต่าทะเล','rùa biển','deniz kaplumbağası','سلحفاة بحرية','समुद्री कछुआ'),
'カメ': ('turtle','龟','龜','거북','tortuga','tartaruga','tortue','Schildkröte','tartaruga','черепаха','kura-kura','เต่า','rùa','kaplumbağa','سلحفاة','कछुआ'),
'キンギョ': ('goldfish','金鱼','金魚','금붕어','pez dorado','peixinho dourado','poisson rouge','Goldfisch','pesce rosso','золотая рыбка','ikan mas','ปลาทอง','cá vàng','japon balığı','سمكة ذهبية','गोल्डफ़िश'),
'熱帯魚': ('tropical fish','热带鱼','熱帶魚','열대어','pez tropical','peixe tropical','poisson tropical','Tropenfisch','pesce tropicale','тропическая рыбка','ikan tropis','ปลาเขตร้อน','cá nhiệt đới','tropikal balık','سمك استوائي','उष्णकटिबंधीय मछली'),
'ベタ': ('betta','斗鱼','鬥魚','베타','betta','beta','betta','Kampffisch','betta','петушок','cupang','ปลากัด','cá betta','betta','سمكة بتّا','बेटा'),
'クマノミ': ('clownfish','小丑鱼','小丑魚','흰동가리','pez payaso','peixe-palhaço','poisson-clown','Clownfisch','pesce pagliaccio','рыба-клоун','ikan badut','ปลาการ์ตูน','cá hề','palyaço balığı','سمك المهرج','क्लाउनफ़िश'),
'カクレクマノミ': ('clownfish','橙白小丑鱼','橙白小丑魚','흰동가리','pez payaso','peixe-palhaço','poisson-clown','Anemonenfisch','pesce pagliaccio','амфиприон','ikan badut','ปลาการ์ตูน','cá hề','palyaço balığı','سمك المهرج','क्लाउनफ़िश'),
'ミルクヘビ': ('milk snake','乳蛇','乳蛇','밀크스네이크','serpiente de leche','cobra-do-leite','serpent laitier','Milchschlange','serpente del latte','молочная змея','ular susu','งูน้ำนม','rắn sữa','süt yılanı','ثعبان الحليب','मिल्क स्नेक'),
'ヘビ': ('snake','蛇','蛇','뱀','serpiente','cobra','serpent','Schlange','serpente','змея','ular','งู','rắn','yılan','ثعبان','साँप'),
'ヤドクガエル': ('poison dart frog','箭毒蛙','箭毒蛙','독화살개구리','rana dardo','rã-flecha','grenouille vénéneuse','Pfeilgiftfrosch','dendrobate','древесная лягушка','katak panah beracun','กบพิษ','ếch độc','zehirli ok kurbağası','ضفدع السهم السام','ज़हरीला मेंढक'),
'アマガエル': ('tree frog','雨蛙','雨蛙','청개구리','ranita','perereca','rainette','Laubfrosch','raganella','квакша','katak pohon','กบบาม','ếch cây','ağaç kurbağası','ضفدع الشجر','वृक्ष मेंढक'),
'ヒョウモントカゲモドキ': ('leopard gecko','豹纹守宫','豹紋守宮','레오파드게코','geco leopardo','geco-leopardo','gecko léopard','Leopardgecko','gecko leopardo','леопардовый геккон','tokek macan tutul','ตุ๊กแกเสือดาว','tắc kè báo','leopar geko','وزغة الفهد','तेंदुआ गेको'),
'トカゲ': ('lizard','蜥蜴','蜥蜴','도마뱀','lagarto','lagarto','lézard','Eidechse','lucertola','ящерица','kadal','จิ้งจก','thằn lằn','kertenkele','سحلية','छिपकली'),
'ハリネズミ': ('hedgehog','刺猬','刺蝟','고슴도치','erizo','ouriço','hérisson','Igel','riccio','ёжик','landak','เม่น','nhím','kirpi','قنفذ','हेजहॉग'),
'アライグマ': ('raccoon','浣熊','浣熊','너구리','mapache','guaxinim','raton laveur','Waschbär','procione','енот','rakun','แรคคูน','gấu mèo','rakun','راكون','रैकून'),
'タヌキ': ('tanuki','狸猫','狸貓','너구리','tanuki','tanuki','tanuki','Marderhund','tanuki','тануки','tanuki','ทานูกิ','lửng Nhật','tanuki','تانوكي','तनुकी'),
'シマリス': ('chipmunk','花栗鼠','花栗鼠','다람쥐','ardilla listada','esquilo','tamia','Streifenhörnchen','scoiattolo','бурундук','tupai belang','กระรอกลาย','sóc chuột','sincap','سنجاب مخطط','चिपमंक'),
'ビーバー': ('beaver','河狸','河狸','비버','castor','castor','castor','Biber','castoro','бобр','biwara','บีเวอร์','hải ly','kunduz','قندس','बीवर'),
'こじカ': ('fawn','小鹿','小鹿','새끼 사슴','cervatillo','cervo jovem','faon','Rehkitz','cerbiatto','оленёнок','rusa kecil','กวางน้อย','hươu con','geyik yavrusu','غزال صغير','हिरण का बच्चा'),
'こじか': ('fawn','小鹿','小鹿','새끼 사슴','cervatillo','cervo jovem','faon','Rehkitz','cerbiatto','оленёнок','rusa kecil','กวางน้อย','hươu con','geyik yavrusu','غزال صغير','हिरण का बच्चा'),
'ヒツジ': ('sheep','绵羊','綿羊','양','oveja','ovelha','mouton','Schaf','pecora','овца','domba','แกะ','cừu','koyun','خروف','भेड़'),
'ヤギ': ('goat','山羊','山羊','염소','cabra','cabra','chèvre','Ziege','capra','коза','kambing','แพะ','dê','keçi','ماعز','बकरी'),
'ラマ': ('llama','羊驼','羊駝','라마','llama','lhama','lama','Lama','lama','лама','llama','ลามา','lạc đà không bướu','lama','لاما','लामा'),
'ブタ': ('pig','猪','豬','돼지','cerdo','porco','cochon','Schwein','maiale','свинья','babi','หมู','lợn','domuz','خنزير','सूअर'),
'ウシ': ('cow','牛','牛','소','vaca','vaca','vache','Kuh','mucca','корова','sapi','วัว','bò','inek','بقرة','गाय'),
'コーギー': ('corgi','柯基','柯基','코기','corgi','corgi','corgi','Corgi','corgi','корги','corgi','คอร์กี้','corgi','corgi','كورغي','कॉर्गी'),
'ハスキー': ('husky','哈士奇','哈士奇','허스키','husky','husky','husky','Husky','husky','хаски','husky','ฮัสกี้','husky','husky','هاسكي','हस्की'),
'しば': ('shiba','柴犬','柴犬','시바','shiba','shiba','shiba','Shiba','shiba','сиба','shiba','ชิบะ','shiba','shiba','شيبا','शिबा'),
'ダルメシアン': ('dalmatian','大麦町','大麥町','달마시안','dálmata','dálmata','dalmatien','Dalmatiner','dalmata','далматин','dalmatian','ดัลเมเชียน','chó đốm','dalmaçyalı','دلماسي','डालमेशियन'),
'チーター': ('cheetah','猎豹','獵豹','치타','guepardo','guepardo','guépard','Gepard','ghepardo','гепард','cheetah','เสือชีตาห์','báo săn','çita','فهد','चीता'),
'ジャガー': ('jaguar','美洲豹','美洲豹','재규어','jaguar','jaguar','jaguar','Jaguar','giaguaro','ягуар','jaguar','เสือจากัวร์','báo đốm','jaguar','جاغوار','जैगुआर'),
'ヒョウ': ('leopard','豹','豹','표범','leopardo','leopardo','léopard','Leopard','leopardo','леопард','macan tutul','เสือดาว','báo','leopar','فهد مرقط','तेंदुआ'),
'ユキヒョウ': ('snow leopard','雪豹','雪豹','눈표범','leopardo de las nieves','leopardo-das-neves','léopard des neiges','Schneeleopard','leopardo delle nevi','снежный барс','macan tutul salju','เสือดาวหิมะ','báo tuyết','kar leoparı','نمر الثلج','हिम तेंदुआ'),
'シマウマ': ('zebra','斑马','斑馬','얼룩말','cebra','zebra','zèbre','Zebra','zebra','зебра','zebra','ม้าลาย','ngựa vằn','zebra','حمار وحشي','ज़ेबरा'),
'スカンク': ('skunk','臭鼬','臭鼬','스컹크','mofeta','cangunçu','mouffette','Stinktier','puzzola','скунс','sigung','สกังค์','chồn hôi','kokarca','ظربان','स्कंक'),
'フクロウ': ('owl','猫头鹰','貓頭鷹','올빼미','búho','coruja','chouette','Eule','gufo','сова','burung hantu','นกฮูก','cú','baykuş','بومة','उल्लू'),
'シロフクロウ': ('snowy owl','雪鸮','雪鴞','흰올빼미','búho nival','coruja-das-neves','harfang','Schneeeule','gufo delle nevi','белая сова','burung hantu salju','นกฮูกหิมะ','cú tuyết','kar baykuşu','بومة بيضاء','हिम उल्लू'),
'クジャク': ('peacock','孔雀','孔雀','공작','pavo real','pavão','paon','Pfau','pavone','павлин','merak','นกยูง','công','tavus','طاووس','मोर'),
'シロクジャク': ('white peacock','白孔雀','白孔雀','흰공작','pavo real blanco','pavão-branco','paon blanc','weißer Pfau','pavone bianco','белый павлин','merak putih','นกยูงขาว','công trắng','beyaz tavus','طاووس أبيض','सफेद मोर'),
'フラミンゴ': ('flamingo','火烈鸟','火烈鳥','플라밍고','flamenco','flamingo','flamant','Flamingo','fenicottero','фламинго','flamingo','นกฟลามิงโก','hồng hạc','flamingo','فلامنغو','फ्लेमिंगो'),
'オオハシ': ('toucan','巨嘴鸟','巨嘴鳥','큰부리새','tucán','tucano','toucan','Tukan','tucano','тукан','rangkong','นกทูแคน','vẹt mỏ lớn','tukan','طوقان','टूकान'),
'ツノメドリ': ('puffin','海鹦','海鸚','퍼핀','frailecillo','papagaio-do-mar','macareux','Papageitaucher','pulcinella di mare','тупик','puffin','นกพัฟฟิน','chim hải âu mỏ màu','puffin','بفن','पफिन'),
'インコ': ('parakeet','鹦鹉','鸚鵡','앵무','periquito','periquito','perroquet','Sittich','pappagallino','попугай','parkit','นกแก้ว','vẹt','muhabbet kuşu','ببغاء','तोता'),
'オカメインコ': ('cockatiel','玄凤鹦鹉','玄鳳鸚鵡','왕관앵무','ninfa','calopsita','calopsitte','Nymphensittich','cocorito','корелла','cockatiel','นกค็อกคาเทียล','vẹt cockatiel','sultan papağanı','كوكاتيل','कॉकटेल'),
'セキセイインコ': ('budgerigar','虎皮鹦鹉','虎皮鸚鵡','사랑앵무','periquito','periquito-australiano','perruche','Wellensittich','cocorito ondulato','волнистый попугай','parkit','นกหงส์หยก','vẹt sóng','muhabbet kuşu','بادجي','बजरीगर'),
'コンゴウインコ': ('macaw','金刚鹦鹉','金剛鸚鵡','금강앵무','guacamayo','arara','ara','Ara','ara','ара','macaw','นกมาคอร์','vẹt macaw','makaw','مكاو','मैकॉ'),
'ルリコンゴウインコ': ('hyacinth macaw','紫蓝金刚鹦鹉','紫藍金剛鸚鵡','히아신스금강앵무','guacamayo jacinto','arara-azul','ara hyacinthe','Hyazinth-Ara','ara giacinto','гиацинтовый ара','macaw hyacinth','นกมาคอร์สีน้ำเงิน','vẹt macaw xanh','hyacinth makaw','مكاو أزرق','हाइसिंथ मैकॉ'),
'ミツバチ': ('honeybee','蜜蜂','蜜蜂','꿀벌','abeja','abelha','abeille','Honigbiene','ape','пчела','lebah madu','ผึ้ง','ong mật','bal arısı','نحلة','मधुमक्खी'),
'マルハナバチ': ('bumblebee','大黄蜂','大黃蜂','뒤영벌','abejorro','mamangava','bourdon','Hummel','bombo','шмель','lebah','ผึ้งบัมเบิล','ong nghệ','yaban arısı','نحلة طنانة','भ्रमर'),
'てんとう虫': ('ladybug','瓢虫','瓢蟲','무당벌레','mariquita','joaninha','coccinelle','Marienkäfer','coccinella','божья коровка','kumbang','เต่าทอง','bọ rùa','uğur böceği','دعسوقة','लेडीबग'),
'ひよこ': ('chick','小鸡','小雞','병아리','pollito','pintinho','poussin','Küken','pulcino','цыплёнок','anak ayam','ลูกเจี๊ยบ','gà con','civciv','كتكوت','चूज़ा'),
'ウサギ': ('rabbit','兔子','兔子','토끼','conejo','coelho','lapin','Hase','coniglio','кролик','kelinci','กระต่าย','thỏ','tavşan','أرنب','खरगोश'),
'コイ': ('koi','锦鲤','錦鯉','잉어','koi','koi','koi','Koi','koi','кои','koi','ปลาคอย','cá koi','koi','كوي','कोई'),
# graphic / SF
'水玉': ('polka-dot','波点','波點','물방울','lunares','bolinhas','pois','Punkte','pois','горошек','polkadot','ลายจุด','chấm bi','puantiye','منقط','पोल्का डॉट'),
'ギンガムチェック': ('gingham','格纹','格紋','깅엄 체크','vichy','xadrez vichy','vichy','Vichykaro','vichy','клетка','gingham','ลายสก๊อต','kẻ gingham','pitekare','غينغام','गिंघम'),
'タータンチェック': ('tartan','苏格兰格','蘇格蘭格','타탄 체크','tartán','xadrez tartan','tartan','Tartan','tartan','тартан','tartan','ทาร์ทัน','kẻ tartan','ekose','تارتان','टार्टन'),
'アーガイル': ('argyle','菱格','菱格','아가일','argyle','argyle','argyle','Argyle','argyle','аргайл','argyle','อาร์ไกล์','argyle','argyle','أرجايل','आर्गाइल'),
'キャンディ': ('candy','糖果','糖果','캔디','caramelo','doce','bonbon','Candy','caramella','конфетный','permen','ลูกอม','kẹo','şeker','حلوى','कैंडी'),
'ジグザグ': ('zigzag','锯齿','鋸齒','지그재그','zigzag','ziguezague','zigzag','Zickzack','zigzag','зигзаг','zigzag','ซิกแซก','zigzag','zikzak','زجزاج','ज़िगज़ैग'),
'ボーダー': ('stripe','条纹','條紋','스트라이프','rayas','listras','rayures','Streifen','righe','полоска','garis','ลายเส้น','sọc','çizgi','خطوط','धारी'),
'肉球': ('paw-print','肉球','肉球','젤리 발바닥','huellitas','patinhas','coussinets','Pfotenabdruck','zampette','лапки','tapak kaki','รอยเท้าแมว','dấu chân mèo','pati izi','آثار مخالب','पंजे के निशान'),
'くも': ('cloud','云朵','雲朵','구름','nubes','nuvens','nuages','Wolken','nuvolette','облачка','awan','ก้อนเมฆ','mây','bulut','غيوم','बादल'),
'さかな': ('little fish','小鱼','小魚','물고기','pececitos','peixinhos','petits poissons','Fischchen','pesciolini','рыбки','ikan kecil','ปลาน้อย','cá nhỏ','balıkçık','أسماك صغيرة','छोटी मछलियाँ'),
'おかし': ('candy','糖果','糖果','사탕','caramelos','balinhas','bonbons','Bonbons','caramelle','конфетки','permen','ลูกอม','kẹo','şeker','حلوى','टॉफ़ी'),
'ハート': ('heart','心形','心形','하트','corazón','coração','cœur','Herz','cuore','сердце','hati','หัวใจ','trái tim','kalp','قلب','दिल'),
'おはな': ('flower','花朵','花朵','꽃','flor','flor','fleur','Blume','fiore','цветок','bunga','ดอกไม้','hoa','çiçek','زهرة','फूल'),
'さくら': ('cherry blossom','樱花','櫻花','벚꽃','cerezo','cerejeira','cerisier','Kirschblüte','ciliegio','сакура','sakura','ซากุระ','hoa anh đào','sakura','ساكورا','चेरी ब्लॉसम'),
'にじ': ('rainbow','彩虹','彩虹','무지개','arcoíris','arco-íris','arc-en-ciel','Regenbogen','arcobaleno','радуга','pelangi','สายรุ้ง','cầu vồng','gökkuşağı','قوس قزح','इंद्रधनुष'),
'月': ('moon','月亮','月亮','달','luna','lua','lune','Mond','luna','луна','bulan','พระจันทร์','trăng','ay','قمر','चाँद'),
'星': ('star','星星','星星','별','estrella','estrela','étoile','Stern','stella','звезда','bintang','ดาว','sao','yıldız','نجمة','तारा'),
'青海波': ('seigaiha waves','青海波','青海波','세이가이하','ondas seigaiha','ondas seigaiha','vagues seigaiha','Seigaiha-Wellen','onde seigaiha','сэйгайха','seigaiha','เซไกฮะ','sóng seigaiha','seigaiha dalgaları','سيغايها','सेइगाईहा लहरें'),
'麻の葉': ('hemp-leaf','麻叶','麻葉','아사노하','hoja de cáñamo','folha de cânhamo','feuille de chanvre','Hanfblatt','foglia di canapa','асаноха','daun rami','ใบป่าน','lá gai dầu','kenevir yaprağı','ورقة قنب','सन का पत्ता'),
'市松': ('checkerboard','棋盘格','棋盤格','이치마츠','damero','xadrez','damier','Schachbrett','scacchiera','шашечки','papan catur','ลายตาราง','bàn cờ','dama tahtası','رقعة شطرنج','चेकरबोर्ड'),
'七宝': ('shippo','七宝','七寶','시포','shippo','shippo','shippô','Shippo','shippo','сиппо','shippo','ชิปโป','shippo','shippo','شيبو','शिपो'),
'サイバーハニカム': ('cyber honeycomb','赛博蜂窝','賽博蜂窩','사이버 허니콤','panal ciber','favo ciber','nid d’abeille cyber','Cyber-Wabe','alveare cyber','киберсоты','sarang cyber','รังผึ้งไซเบอร์','tổ ong cyber','siber petek','خلية سيبرانية','साइबर छत्ता'),
'ネオン回路': ('neon circuit','霓虹电路','霓虹電路','네온 회로','circuito neón','circuito néon','circuit néon','Neon-Schaltkreis','circuito neon','неоновая схема','sirkuit neon','วงจรนีออน','mạch neon','neon devre','دائرة نيون','नियॉन सर्किट'),
'ホログラム': ('hologram','全息','全息','홀로그램','holograma','holograma','hologramme','Hologramm','ologramma','голограмма','hologram','โฮโลแกรม','hologram','hologram','صورة ثلاثية','होलोग्राम'),
'マーメイド': ('mermaid','美人鱼','美人魚','머메이드','sirena','sereia','sirène','Meerjungfrau','sirena','русалка','putri duyung','นางเงือก','nàng tiên cá','deniz kızı','حورية','मरमेड'),
'ロボット': ('robot','机器人','機器人','로봇','robot','robô','robot','Roboter','robot','робот','robot','หุ่นยนต์','robot','robot','روبوت','रोबोट'),
'わくせい': ('planet','行星','行星','행성','planeta','planeta','planète','Planet','pianeta','планета','planet','ดาวเคราะห์','hành tinh','gezegen','كوكب','ग्रह'),
'ぎんが': ('galaxy','银河','銀河','은하','galaxia','galáxia','galaxie','Galaxie','galassia','галактика','galaksi','กาแล็กซี','thiên hà','galaksi','مجرة','आकाशगंगा'),
'紙ふぶき': ('confetti','碎纸','碎紙','색종이','confeti','confete','confettis','Konfetti','coriandoli','конфетти','konfeti','กระดาษโปรย','giấy màu','konfeti','قصاصات','कंफ़ेटी'),
'UFO': ('UFO','UFO','UFO','UFO','OVNI','OVNI','OVNI','UFO','UFO','НЛО','UFO','ยูเอฟโอ','UFO','UFO','صحن طائر','यूएफओ'),
'LEDほっぺ': ('LED cheeks','LED腮红','LED腮紅','LED 볼','mejillas LED','bochechas LED','joues LED','LED-Wangen','guance LED','щёки LED','pipi LED','แก้ม LED','má LED','LED yanak','خدود LED','LED गाल'),
'金色のうろこ': ('golden scales','金色鳞片','金色鱗片','금빛 비늘','escamas doradas','escamas douradas','écailles dorées','goldene Schuppen','scaglie d’oro','золотая чешуя','sisik emas','เกล็ดทอง','vảy vàng','altın pul','حراشف ذهبية','सुनहरी परतें'),
'宇宙飛行士': ('astronaut','宇航员','太空人','우주비행사','astronauta','astronauta','astronaute','Astronaut','astronauta','космонавт','astronaut','นักบินอวกาศ','phi hành gia','astronot','رائد فضاء','अंतरिक्षयात्री'),
'メカ': ('mecha','机甲','機甲','메카','mecha','mecha','mecha','Mecha','mecha','меха','mecha','เมคา','mecha','mecha','ميكا','मेका'),
# coat / pattern terms (no 柄 auto for some tabby compounds — still ok to auto, we override EXTRA)
'キジトラ': ('brown tabby','茶虎斑','茶虎斑','줄무늬 갈색','atigrado marrón','tabby marrom','tabby brun','Braun-getigert','tabby bruno','коричневый тэбби','tabby cokelat','แทบบี้น้ำตาล','tabby nâu','kahverengi tabby','تابي بني','ब्राउन टैबी'),
'サバトラ': ('mackerel tabby','鲭鱼虎斑','鯖魚虎斑','고등어 무늬','atigrado (caballa)','tabby malhado','tabby tigré','Makrelen-Tabby','tabby mackerel','тигровый тэбби','tabby mackerel','แมคเคอเรลแทบบี้','tabby vằn','mackerel tabby','تابي ماكريل','मैकरेल टैबी'),
'ちゃトラ': ('orange tabby','橘虎斑','橘虎斑','치즈 태비','atigrado naranja','tabby laranja','tabby roux','oranges Tabby','tabby rosso','рыжий тэбби','tabby oranye','แทบบี้ส้ม','tabby cam','turuncu tabby','تابي برتقالي','नारंगी टैबी'),
'ゴールデントラ': ('golden tabby','金虎斑','金虎斑','골든 태비','atigrado dorado','tabby dourado','tabby doré','goldenes Tabby','tabby dorato','золотой тэбби','tabby emas','แทบบี้ทอง','tabby vàng','altın tabby','تابي ذهبي','सुनहरा टैबी'),
'クリームトラ': ('cream tabby','奶油虎斑','奶油虎斑','크림 태비','atigrado crema','tabby creme','tabby crème','Creme-Tabby','tabby crema','кремовый тэбби','tabby krim','แทบบี้ครีม','tabby kem','krem tabby','تابي كريمي','क्रीम टैबी'),
'シナモントラ': ('cinnamon tabby','肉桂虎斑','肉桂虎斑','시나몬 태비','atigrado canela','tabby canela','tabby cannelle','Zimt-Tabby','tabby cannella','коричный тэбби','tabby kayu manis','แทบบี้อบเชย','tabby quế','tarçın tabby','تابي قرفة','दालचीनी टैबी'),
'グレートラ': ('gray tabby','灰虎斑','灰虎斑','회색 태비','atigrado gris','tabby cinza','tabby gris','graues Tabby','tabby grigio','серый тэбби','tabby abu','แทบบี้เทา','tabby xám','gri tabby','تابي رمادي','स्लेटी टैबी'),
'チョコトラ': ('chocolate tabby','巧克力虎斑','巧克力虎斑','초코 태비','atigrado chocolate','tabby chocolate','tabby chocolat','Schoko-Tabby','tabby cioccolato','шоколадный тэбби','tabby cokelat','แทบบี้ช็อกโก','tabby sô-cô-la','çikolata tabby','تابي شوكولاتة','चॉकलेट टैबी'),
'ブルータビー': ('blue tabby','蓝虎斑','藍虎斑','블루 태비','atigrado azul','tabby azul','tabby bleu','blaues Tabby','tabby blu','голубой тэбби','tabby biru','แทบบี้ฟ้า','tabby xanh','mavi tabby','تابي أزرق','नीला टैबी'),
'みけ': ('calico','三花','三花','캘리코','calicó','cálico','calico','Calico','calico','трёхцветный','kaliko','สามสี','tam thể','kaliko','كاليكو','कैलिको'),
'三毛': ('calico','三花','三花','캘리코','calicó','cálico','calico','Calico','calico','трёхцветный','kaliko','สามสี','tam thể','kaliko','كاليكو','कैलिको'),
'さんけ': ('calico','三色','三色','삼색','tricolor','tricolor','tricolore','dreifarbig','tricolore','трёхцветный','trikolor','สามสี','tam sắc','üç renk','ثلاثي الألوان','त्रिरंगा'),
'さらさ': ('sarasa calico','更纱','更紗','사라사','sarasa','sarasa','sarasa','Sarasa','sarasa','сараса','sarasa','ซาราซะ','sarasa','sarasa','ساراسا','सरासा'),
'サビ': ('dilute tortie','霜降','霜降','사비','tortuga diluida','tortie diluído','écaille diluée','helles Tortie','tortie diluito','ослабленный торти','tortie pudar','ทอร์ตี้จาง','tortie nhạt','açık tortie','تورتي فاتح','हल्का टॉर्टी'),
'くろぶち': ('black-spotted','黑斑','黑斑','검은 얼룩','manchas negras','manchas pretas','taches noires','schwarz gesprenkelt','macchie nere','чёрные пятна','belang hitam','จุดดำ','đốm đen','siyah benekli','أبقع أسود','काले धब्बे'),
'たんちょう': ('tancho','丹顶','丹頂','단조','tancho','tancho','tancho','Tancho','tancho','тантё','tancho','ทันโจ','tancho','tancho','تانتشو','तांचो'),
'きんぎん': ('gold-and-silver','金银','金銀','금은','oro y plata','ouro e prata','or et argent','Gold und Silber','oro e argento','золото и серебро','emas-perak','ทองเงิน','vàng bạc','altın-gümüş','ذهب وفضة','सोना-चांदी'),
'あさぎ': ('asagi blue','浅葱','淺蔥','아사기','azul asagi','azul asagi','bleu asagi','Asagi-Blau','blu asagi','асаги','asagi','อาซากิ','xanh asagi','asagi mavisi','أزرق أساجي','असागी नीला'),
'こうはく': ('kohaku','红白','紅白','코하쿠','kohaku','kohaku','kohaku','Kohaku','kohaku','кохаку','kohaku','โคฮาคุ','kohaku','kohaku','كوهاكو','कोहाकु'),
'カメオ': ('cameo','浮雕','浮雕','카메오','camafeo','camafeu','camée','Kamee','cammeo','камея','kameo','คาเมโอ','cameo','cameo','كاميو','कैमियो'),
'シール': ('seal','海豹色','海豹色','실포인트','sello','selo','seal','Seal','seal','сил','seal','ซีล','seal','seal','سيل','सील'),
'ソレル': ('sorrel','栗色','栗色','소럴','alazán','alazão','alezan','Fuchsrot','sauro','сорель','sorrel','ซอเรล','sorrel','sorrel','كستنائي','सॉरेल'),
'ルディ': ('ruddy','浅赤','淺赤','러디','rojizo','avermelhado','roux','rötlich','rossiccio','рыжеватый','kemerahan','แดงอมน้ำตาล','đỏ aud','kızılımsı','وردي ضارب','रडी'),
'トライ': ('tri-color','三色','三色','트라이','tricolor','tricolor','tricolore','dreifarbig','tricolore','триколор','trikolor','สามสี','tam sắc','üç renk','ثلاثي','ट्राइ'),
'ごま': ('sesame','芝麻','芝麻','참깨','sésamo','gergelim','sésame','Sesam','sesamo','кунжут','wijen','งา','mè','susam','سمسم','तिल'),
'ゴールデンシェード': ('golden shaded','金渐层','金漸層','골든 셰이디드','sombreado dorado','shaded dourado','golden shaded','golden shaded','shaded dorato','золотой шейдед','shaded emas','เชดด์ทอง','shaded vàng','altın shaded','ظليل ذهبي','गोल्डन शेडेड'),
'シルバーティックド': ('silver ticked','银蜱蜱','銀蜱紋','실버 틱드','ticked plata','ticked prata','ticked argent','Silber-ticked','ticked argento','серебряный тикд','ticked perak','ทิคด์เงิน','ticked bạc','gümüş ticked','محدد فضي','सिल्वर टिक्ड'),
'ファーンティックド': ('fawn ticked','褐黄蜱纹','褐黃蜱紋','폰 틱드','ticked cervato','ticked fulvo','ticked faon','Rehfarb-ticked','ticked fulvo','палевый тикд','ticked fawn','ทิคด์สีเนื้อ','ticked nâu vàng','sütlü kahve ticked','محدد قمحي','फॉन टिक्ड'),
'ライラックポイント': ('lilac point','丁香重点','丁香重點','라일락 포인트','punto lila','point lilás','colourpoint lilas','Lilac-Point','point lilla','лиловый колорпойнт','point lilac','พอยต์ไลแลค','point tử đinh hương','leylak point','نقطة ليلك','लाइलैक पॉइंट'),
'クリームポイント': ('cream point','奶油重点','奶油重點','크림 포인트','punto crema','point creme','colourpoint crème','Creme-Point','point crema','кремовый колорпойнт','point krim','พอยต์ครีม','point kem','krem point','نقطة كريم','क्रीम पॉइंट'),
'シナモンポイント': ('cinnamon point','肉桂重点','肉桂重點','시나몬 포인트','punto canela','point canela','colourpoint cannelle','Zimt-Point','point cannella','коричный колорпойн트','point kayu manis','พอยต์อบเชย','point quế','tarçın point','نقطة قرفة','दालचीनी पॉइंट'),
'シルバーシェード': ('silver shaded','银渐层','銀漸層','실버 셰이디드','sombreado plata','shaded prata','silver shaded','Silber-Shaded','shaded argento','серебряный шейдед','shaded perak','เชดด์เงิน','shaded bạc','gümüş shaded','ظليل فضي','सिल्वर शेडेड'),
'スモークブラック': ('black smoke','黑烟','黑煙','블랙 스모크','humo negro','fumaça preta','smoke noir','schwarzer Smoke','smoke nero','чёрный смок','asap hitam','สโมกดำ','smoke đen','siyah smoke','دخان أسود','ब्लैक स्मोक'),
'チョコティックド': ('chocolate ticked','巧克力蜱纹','巧克力蜱紋','초코 틱드','ticked chocolate','ticked chocolate','ticked chocolat','Schoko-ticked','ticked cioccolato','шоколадный тикд','ticked cokelat','ทิคด์ช็อกโก','ticked sô-cô-la','çikolata ticked','محدد شوكولاتة','चॉकलेट टिक्ड'),
'ファーンポイント': ('fawn point','褐黄重点','褐黃重點','폰 포인트','punto cervato','point fulvo','colourpoint faon','Rehfarb-Point','point fulvo','палевый колорпойн트','point fawn','พอยต์สีเนื้อ','point nâu vàng','sütlü kahve point','نقطة قمحية','फॉन पॉइंट'),
'ブルーティックド': ('blue ticked','蓝蜱纹','藍蜱紋','블루 틱드','ticked azul','ticked azul','ticked bleu','Blau-ticked','ticked blu','голубой тикд','ticked biru','ทิคด์ฟ้า','ticked xanh','mavi ticked','محدد أزرق','ब्लू टिक्ड'),
'フレームポイント': ('flame point','火焰重点','火焰重點','플레임 포인트','punto llama','point chama','colourpoint flamme','Flame-Point','point fiamma','флим-пойнт','point api','พอยต์เปลว','point lửa','alev point','نقطة لهب','फ्लेम पॉइंट'),
'チョコスモーク': ('chocolate smoke','巧克力烟','巧克力煙','초코 스모크','humo chocolate','fumaça chocolate','smoke chocolat','Schoko-Smoke','smoke cioccolato','шоколадный смок','asap cokelat','สโมกช็อกโก','smoke sô-cô-la','çikolata smoke','دخان شوكولاتة','चॉकलेट स्मोक'),
'チョコポイント': ('chocolate point','巧克力重点','巧克力重點','초코 포인트','punto chocolate','point chocolate','colourpoint chocolat','Schoko-Point','point cioccolato','шоколадный колорпойн트','point cokelat','พอยต์ช็อกโก','point sô-cô-la','çikolata point','نقطة شوكولاتة','चॉकलेट पॉइंट'),
'ブルースモーク': ('blue smoke','蓝烟','藍煙','블루 스모크','humo azul','fumaça azul','smoke bleu','blauer Smoke','smoke blu','голубой смок','asap biru','สโมกฟ้า','smoke xanh','mavi smoke','دخان أزرق','ब्लू स्मोक'),
'ブルーポイント': ('blue point','蓝重点','藍重點','블루 포인트','punto azul','point azul','colourpoint bleu','Blau-Point','point blu','голубой колорпойнт','point biru','พอยต์ฟ้า','point xanh','mavi point','نقطة زرقاء','ब्लू पॉइंट'),
'ブルーリンクス': ('blue lynx','蓝山猫','藍山貓','블루 링스','lince azul','lince azul','lynx bleu','Blau-Luchs','lynx blu','голубой линкс','lynx biru','ลิงซ์ฟ้า','lynx xanh','mavi vaşak','وشق أزرق','ब्लू लिंकस'),
'レッドシェード': ('red shaded','红渐层','紅漸層','레드 셰이디드','sombreado rojo','shaded vermelho','red shaded','Rot-Shaded','shaded rosso','красный шейдед','shaded merah','เชดด์แดง','shaded đỏ','kırmızı shaded','ظليل أحمر','रेड शेडेड'),
}

# typo fix さらさ ar
# I'll fix after load

# families, accessories, extras (not auto 柄)
EXTRA = {
'ねこ柄': ('cat coats','猫咪花色','貓咪花色','고양이 무늬','pelajes de gato','pelagens de gato','robes de chat','Katzenfell','manti di gatto','окрасы кошек','bulu kucing','ลายแมว','bộ lông mèo','kedi desenleri','ألوان القطط','बिल्ली के रंग'),
'どうぶつ柄': ('animal patterns','动物纹','動物紋','동물 무늬','estampados de animales','estampas de animais','motifs animaux','Tiermuster','motivi animali','звериные окрасы','motif hewan','ลายสัตว์','họa tiết thú','hayvan desenleri','أنماط حيوانية','जानवरों के पैटर्न'),
'もよう柄': ('graphic patterns','图形纹','圖形紋','무늬 패턴','estampados gráficos','estampas gráficas','motifs graphiques','grafische Muster','motivi grafici','графические узоры','motif grafis','ลายกราฟิก','họa tiết đồ họa','grafik desenler','أنماط رسومية','ग्राफ़िक पैटर्न'),
'SF柄': ('sci-fi patterns','科幻纹','科幻紋','SF 무늬','estampados de ciencia ficción','estampas de ficção científica','motifs de science-fiction','Sci-Fi-Muster','motivi fantascientifici','научно-фантастические узоры','motif fiksi ilmiah','ลายไซไฟ','họa tiết khoa học viễn tưởng','bilimkurgu desenleri','أنماط خيال علمي','विज्ञान-कथा पैटर्न'),
'くびわ': ('collar','项圈','項圈','목걸이','collar','coleira','collier','Halsband','collare','ошейник','kalung','ปลอกคอ','vòng cổ','tasma','طوق','कॉलर'),
'すず': ('bell','铃铛','鈴鐺','방울','cascabel','sininho','clochette','Glöckchen','campanella','бубенчик','lonceng','กระดิ่ง','chuông','zil','جرس','घंटी'),
'リボン': ('ribbon','蝴蝶结','蝴蝶結','리본','lazo','laço','ruban','Schleife','fiocco','бант','pita','ริบบิ้น','nơ','kurdele','شريطة','रिबन'),
'ぼうし': ('hat','帽子','帽子','모자','sombrero','chapéu','chapeau','Hut','cappello','шляпка','topi','หมวก','mũ','şapka','قبعة','टोपी'),
'おうかん': ('crown','王冠','王冠','왕관','corona','coroa','couronne','Krone','corona','корона','mahkota','มงกุฎ','vương miện','taç','تاج','मुकुट'),
'リボンくびわ': ('ribbon collar','蝴蝶结项圈','蝴蝶結項圈','리본 목걸이','collar con lazo','coleira com laço','collier à ruban','Halsband mit Schleife','collare con fiocco','ошейник с бантом','kalung pita','ปลอกคอริบบิ้น','vòng cổ nơ','kurdeleli tasma','طوق بشريطة','रिबन कॉलर'),
'ぼうしくびわ': ('hat and collar','帽子和项圈','帽子和項圈','모자와 목걸이','sombrero y collar','chapéu e coleira','chapeau et collier','Hut und Halsband','cappello e collare','шляпка и ошейник','topi dan kalung','หมวกกับปลอกคอ','mũ và vòng cổ','şapka ve tasma','قبعة وطوق','टोपी और कॉलर'),
'マフラー': ('scarf','围巾','圍巾','머플러','bufanda','cachecol','écharpe','Schal','sciarpa','шарф','syal','ผ้าพันคอ','khăn quàng','atkı','وشاح','स्कार्फ़'),
'おうかんすず': ('crown and bell','王冠和铃铛','王冠和鈴鐺','왕관과 방울','corona y cascabel','coroa e sininho','couronne et clochette','Krone und Glöckchen','corona e campanella','корона и бубенчик','mahkota dan lonceng','มงกุฎกับกระดิ่ง','vương miện và chuông','taç ve zil','تاج وجرس','मुकुट और घंटी'),
}

# Don't auto-add 柄 for tabby/point compounds (they aren't "...柄" labels as bases only; auto is still useful when the token is キジトラ without 柄)
# Auto 柄 for animal/graphic bases. Skip if base already ends with 柄 or is a coat compound used without 柄.
NO_AUTO = set()
# coat compounds shouldn't get 柄 appended as keys unless the token exists as X柄. キジトラ柄 is not a token. Fine to skip auto for coat terms.
COAT = {'キジトラ','サバトラ','ちゃトラ','ゴールデントラ','クリームトラ','シナモントラ','グレートラ','チョコトラ','ブルータビー',
'みけ','三毛','さんけ','さらさ','サビ','くろぶち','たんちょう','きんぎん','あさぎ','こうはく','カメオ','シール','ソレル','ルディ','トライ','ごま',
'ゴールデンシェード','シルバーティックド','ファーンティックド','ライラックポイント','クリームポイント','シナモンポイント',
'シルバーシェード','スモークブラック','チョコティックド','ファーンポイント','ブルーティックド','フレームポイント',
'チョコスモーク','チョコポイント','ブルースモーク','ブルーポイント','ブルーリンクス','レッドシェード'}
NO_AUTO |= COAT

PAT_SUF = (' pattern','纹','紋',' 무늬',' estampado',' estampa',' motif','-Muster',' motivo',' окрас',' motif',' ลาย',' họa tiết',' deseni',' نقش',' पैटर्न')

def apply(D, LANGS_D):
    assert LANGS_D == LANGS
    def row(ja, vals):
        if len(vals) != 16:
            raise ValueError(f'bad len {len(vals)} for {ja}')
        D[ja] = dict(zip(LANGS, vals))
    # fix typo if present
    if 'さらさ' in BASE and not isinstance(BASE['さらさ'][-2], str):
        pass
    # さらさ ar may still be wrong; force
    v = list(BASE.get('さらさ', ()))
    if v:
        v[14] = 'ساراسا'
        BASE['さらさ'] = tuple(v)

    for ja, vals in BASE.items():
        if len(vals) != 16:
            raise ValueError(f'BASE {ja} len {len(vals)}')
        row(ja, vals)
        if ja not in NO_AUTO and not ja.endswith('柄'):
            row(ja + '柄', tuple(vals[i] + PAT_SUF[i] for i in range(16)))
    for ja, vals in EXTRA.items():
        row(ja, vals)

    # color + panda/tiger already in BASE when named; compose leftover color+animal if needed
    # quality HUD
    Q = {
        '低': ('Low','低','低','낮음','Baja','Baixa','Basse','Niedrig','Bassa','Низкое','Rendah','ต่ำ','Thấp','Düşük','منخفض','निम्न'),
        '中': ('Medium','中','中','중간','Media','Média','Moyenne','Mittel','Media','Среднее','Sedang','กลาง','Trung','Orta','متوسط','मध्यम'),
        '高': ('High','高','高','높음','Alta','Alta','Élevée','Hoch','Alta','Высокое','Tinggi','สูง','Cao','Yüksek','مرتفع','उच्च'),
        '最高': ('Ultra','最高','最高','최고','Máxima','Máxima','Maximale','Ultra','Massima','Максимум','Tertinggi','สูงสุด','Tối đa','En yüksek','أقصى','सर्वोच्च'),
    }
    auto = D.get('（自動）', {})
    fixd = D.get('（固定）', {})
    for lab, qv in Q.items():
        # do not add standalone 低/中/高/最高 — 最高 is a 2-char fragment used more generally
        row('画質: ' + lab, tuple(('Quality: ' if i==0 else '画质: ' if i==1 else '畫質: ' if i==2 else '화질: ' if i==3 else 'Calidad: ' if i==4 else 'Qualidade: ' if i==5 else 'Qualité : ' if i==6 else 'Qualität: ' if i==7 else 'Qualità: ' if i==8 else 'Качество: ' if i==9 else 'Kualitas: ' if i==10 else 'คุณภาพ: ' if i==11 else 'Chất lượng: ' if i==12 else 'Kalite: ' if i==13 else 'الجودة: ' if i==14 else 'गुणवत्ता: ') + qv[i] for i in range(16)))
        # actually keep consistency with existing '画質: 最高'
        if '画質: 最高' in D:
            # prefix from existing
            pass
        row('画質: ' + lab + '（自動）', tuple(D['画質: ' + lab][LANGS[i]] + (auto.get(LANGS[i]) or ' (auto)') for i in range(16)))
        row('画質: ' + lab + '（固定）', tuple(D['画質: ' + lab][LANGS[i]] + (fixd.get(LANGS[i]) or ' (manual)') for i in range(16)))

    row('step/秒', ('steps/s','步进/秒','步進/秒','스텝/초','pasos/s','passos/s','pas/s','Schritte/s','passi/s','шагов/с','langkah/d','สเต็ป/วิ','bước/s','adım/sn','خطوة/ث','चरण/से'))
    row('{0}系', ('{0} series','{0}系列','{0}系列','{0} 계열','serie {0}','série {0}','série {0}','{0}-Serie','serie {0}','линейка {0}','seri {0}','ซีรีส์ {0}','dòng {0}','{0} serisi','سلسلة {0}','{0} सीरीज़'))
    row('あなた: ', ('You: ','你：','你：','당신: ','Tú: ','Você: ','Vous : ','Du: ','Tu: ','Вы: ','Anda: ','คุณ: ','Bạn: ','Sen: ','أنت: ','आप: '))
    row('あなた: {0}位 / {1}人（{2}匹）', (
        'You: #{0} / {1} players ({2} cats)',
        '你：第{0}名 / {1}人（{2}只）',
        '你：第{0}名 / {1}人（{2}隻）',
        '당신: {0}위 / {1}명（{2}마리）',
        'Tú: #{0} / {1} jugadores ({2} gatos)',
        'Você: #{0} / {1} jogadores ({2} gatos)',
        'Vous : #{0} / {1} joueurs ({2} chats)',
        'Du: Platz {0} / {1} Spieler ({2} Katzen)',
        'Tu: #{0} / {1} giocatori ({2} gatti)',
        'Вы: #{0} / {1} игроков ({2} кошек)',
        'Anda: #{0} / {1} pemain ({2} kucing)',
        'คุณ: #{0} / {1} คน ({2} แมว)',
        'Bạn: #{0} / {1} người ({2} mèo)',
        'Sen: #{0} / {1} oyuncu ({2} kedi)',
        'أنت: #{0} / {1} لاعبين ({2} قطط)',
        'आप: #{0} / {1} खिलाड़ी ({2} बिल्लियाँ)',
    ))
    row('{0}人（{1}匹）', (
        '{0} players ({1} cats)','{0}人（{1}只）','{0}人（{1}隻）','{0}명（{1}마리）',
        '{0} jugadores ({1} gatos)','{0} jogadores ({1} gatos)','{0} joueurs ({1} chats)','{0} Spieler ({1} Katzen)',
        '{0} giocatori ({1} gatti)','{0} игроков ({1} кошек)','{0} pemain ({1} kucing)','{0} คน ({1} แมว)',
        '{0} người ({1} mèo)','{0} oyuncu ({1} kedi)','{0} لاعبين ({1} قطط)','{0} खिलाड़ी ({1} बिल्लियाँ)',
    ))
    # common short leftovers used on explanation / game
    # シャム
    row('シャム', ('Siamese','暹罗','暹羅','샴','siamés','siamês','siamois','Siam','siamese','сиамский','siam','สยาม','Xiêm','siyam','سيامي','स्यामी'))
    return D
