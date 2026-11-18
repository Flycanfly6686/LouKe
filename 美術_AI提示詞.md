# 《樓客》AI 繪圖提示詞

產圖之後一律經過 `tools/style_filter.py` 統一風格，所以**底圖不需要漂亮的配色**。底圖只要做到三件事：**寫實、明暗對比強、五官和輪廓清楚**。

---

## 一、使用方式

1. 每張圖都是「**共用風格前綴**」＋「**個別內容**」＋「**共用負面提示詞**」。
2. 英文提示詞適用 Midjourney 和 Stable Diffusion；中文提示詞適用即夢、通義萬相、文心一格等中文工具。
3. 同一位角色的「真人版」和「偽人版」要用**同一張圖做基礎**：
   - Midjourney：先產真人版，再用 `--cref <真人版圖片網址>` 產偽人版，或直接用 Vary (Region) 局部重繪臉部
   - Stable Diffusion：固定 seed，或用 img2img 加 inpaint 只重繪臉和手
   - 中文工具：使用「參考圖」或「局部重繪」功能
4. 產好的圖放進 `測試用圖片/AI底圖/`，檔名照下表的「檔名」欄。

### 尺寸
| 用途 | 比例 | Midjourney 參數 |
|---|---|---|
| 背景 | 16:9 | `--ar 16:9` |
| 窗外人物（門窗盤查用） | 4:3 | `--ar 4:3` |
| 角色立繪 | 2:3 | `--ar 2:3` |
| 物品特寫 | 1:1 | `--ar 1:1` |

---

## 二、共用設定

### 風格前綴（每張都加在最前面）

**英文**
```
realistic photograph, Five Dynasties period northern China, 10th century, low light, single candle or lantern as the only light source, harsh shadows, high contrast, film grain, uncanny, unsettling, documentary style,
```

**中文**
```
寫實照片，中國五代十國時期北方邊鎮，十世紀，昏暗低光源，唯一光源是燭火或燈籠，強烈陰影，高對比，膠片顆粒感，詭異，令人不安，紀實攝影風格，
```

### 負面提示詞（SD 填在 negative；Midjourney 用 `--no`）
```
anime, cartoon, cute, colorful, bright, modern clothing, Japanese kimono, Korean hanbok, Qing dynasty queue hairstyle, text, watermark, logo, blood, gore
```
> 刻意排除血腥，因為本作是心理恐怖，靠「不對勁」而不是靠血。也排除清朝辮子和日韓服飾，避免時代錯置。

### 偽人的共同破綻（加在偽人版提示詞裡，每張挑 1–2 個）
| 英文 | 中文 |
|---|---|
| smile slightly too wide, corners of mouth pulled up unnaturally | 笑容略寬，嘴角被不自然地往上拉 |
| eyes set slightly too far apart, unblinking | 兩眼距離稍寬，不眨眼 |
| one eye slightly higher than the other | 一隻眼睛比另一隻略高 |
| skin looks like thin paper stretched over the face | 皮膚像一層薄紙繃在臉上 |
| faint stitched seam along the jaw and neck | 下顎與脖子有淡淡的縫線 |
| fingers too long, one extra knuckle | 手指過長，多一節指節 |
| head tilted at a slightly wrong angle | 頭歪的角度有點不對 |
| teeth visible but too uniform | 露出的牙齒太過整齊 |

> 原則：**破綻要細微**。一眼看出是怪物的話，玩家就不用盤查了。

---

## 三、角色

每位角色兩張：真人版 `_real`、偽人版 `_fake`。
窗外版用 `--ar 4:3`（隔著木窗格、半身、雨夜），立繪版用 `--ar 2:3`（全身、室內燭光）。

### 1. 熟客 老周（賣炭的）
- 檔名：`char_zhou_real.png` / `char_zhou_fake.png`

**英文**
```
middle-aged charcoal seller, 42 years old, square face, short beard, mole on left cheek, soot-stained hands, worn hemp robe, straw hat wet from rain, standing outside a wooden lattice window at night, tired kind expression
```
偽人版加上：`smile slightly too wide, eyes unblinking, mole on the RIGHT cheek instead of left`

**中文**
```
中年賣炭人，四十二歲，方臉，短鬚，左頰有痣，雙手沾滿炭灰，破舊麻布長袍，斗笠被雨打濕，夜晚站在木格窗外，神情疲倦但和善
```
偽人版加上：`笑容略寬、不眨眼、痣長在右頰`

> 痣的位置換邊，剛好對應路引上的「左頰有痣」，玩家可以拿路引比對。

### 2. 抱孩子的婦人
- 檔名：`char_mother_real.png` / `char_mother_fake.png`

**英文**
```
young peasant woman, late 20s, thin and pale, headscarf, coarse cotton clothes, holding a baby wrapped in cloth close to her chest, standing in the rain at night, pleading expression
```
偽人版加上：`the baby is perfectly still and silent, baby face hidden in cloth, woman's eyes too calm, fingers too long gripping the cloth`

**中文**
```
年輕農婦，二十多歲，消瘦蒼白，頭巾，粗布衣裳，懷裡緊抱一個用布包著的嬰兒，夜晚站在雨中，神情哀求
```
偽人版加上：`懷中嬰兒完全不動、臉藏在布裡，婦人的眼神過於平靜，抓著布的手指過長`

### 3. 說書人 柳先生
- 檔名：`char_liu_real.png` / `char_liu_fake.png`

**英文**
```
thin elderly storyteller, 60s, long grey beard, scholar's robe faded and patched, holding a folding fan and a wooden clapper, sitting at an inn table by candlelight, mischievous knowing smile
```
偽人版加上：`face like thin paper stretched over skull, head tilted at a wrong angle, mouth open mid-sentence`

**中文**
```
清瘦的老說書人，六十多歲，長長的灰白鬍鬚，褪色打補丁的文士長袍，手持摺扇和醒木，坐在客棧桌邊燭光下，帶著意味深長的笑容
```
偽人版加上：`臉皮像薄紙繃在頭骨上，頭歪的角度不對，嘴巴停在說話中途`

### 4. 捕快 韓九
- 檔名：`char_han_real.png` / `char_han_fake.png`

**英文**
```
rugged constable, 35 years old, scar across eyebrow, black official cap, dark uniform with leather belt, sabre at waist, holding a paper lantern, standing outside the inn door at night in heavy rain, sharp suspicious eyes
```
偽人版加上：`faint stitched seam along jaw and neck, holding the lantern but his face is not lit by it`

**中文**
```
粗獷的捕快，三十五歲，眉骨有一道疤，戴黑色官帽，深色公服配皮腰帶，腰間佩刀，手提紙燈籠，夜晚大雨中站在客棧門外，眼神銳利多疑
```
偽人版加上：`下顎與脖子有淡淡縫線，手提燈籠，但臉沒有被燈光照亮`

### 5. 遊方郎中
- 檔名：`char_doctor_real.png` / `char_doctor_fake.png`

**英文**
```
wandering herbal doctor, 50s, gaunt face, cloth headwrap, carrying a wooden medicine box on his back, smell of herbs, sleeves rolled up showing stained forearms, standing at a lattice window at night, guarded expression
```
偽人版加上：`smile slightly too wide, teeth too uniform, one eye slightly higher than the other`

**中文**
```
遊方郎中，五十多歲，臉頰削瘦，布巾包頭，背著木製藥箱，袖子捲起露出有污漬的前臂，夜晚站在木格窗外，神情戒備
```
偽人版加上：`笑容略寬，牙齒過於整齊，一隻眼睛比另一隻略高`

### 6. 琵琶女 蘇娘（逃出來的樂伎）
- 檔名：`char_su_real.png` / `char_su_fake.png`

**英文**
```
young court musician woman, 24 years old, delicate face, red plum-blossom huadian mark on forehead, elaborate hair bun half collapsed, silk ruqun dress torn and muddy at the hem, clutching a pipa lute to her chest, standing outside a wooden lattice window at night in rain, composed but frightened eyes
```
偽人版加上：`the pipa has no strings but her fingers are poised to pluck, teeth visible but too uniform`

**中文**
```
年輕的樂伎，二十四歲，五官秀氣，額間點著紅色梅花花鈿，華麗的髮髻散了一半，絲綢襦裙下擺破損沾泥，懷裡緊抱一把琵琶，夜晚站在木格窗外的雨中，神情鎮定但眼帶驚懼
```
偽人版加上：`琵琶上沒有弦，手指卻擺著撥弦的姿勢，露出的牙齒太過整齊`

> 她沒有路引，只有一紙賣身契。收留她等於收留逃奴，所以這一關除了辨認偽人，還要做道德選擇。

### 7. 尋夫的軍嫂 王氏
- 檔名：`char_wang_real.png` / `char_wang_fake.png`

**英文**
```
weathered woman in her mid 30s, sunburnt face, hair tied with a plain wooden pin, coarse hemp jacket fastened right-over-left, carrying a cloth bundle on her back, holding a folded letter tightly, standing outside the inn door at night in rain, stubborn determined expression
```
偽人版：把 `right-over-left` 改成 `left-over-right like burial clothes`，再加 `head tilted at a slightly wrong angle`

**中文**
```
三十多歲的婦人，臉被曬得黝黑，頭髮用樸素木簪綰起，粗麻短襖右衽交領，背著布包袱，手裡緊握一封摺起的書信，夜晚站在客棧門外的雨中，神情倔強堅定
```
偽人版：改成 `衣襟左衽，如同壽衣`，再加 `頭歪的角度有點不對`

> 活人穿衣右衽，只有壽衣是左衽。可以讓秦嬸或柳先生在前面的劇情提一句，當作伏筆。
> AI 很難穩定畫對左右衽，建議把真人版**水平翻轉**來做偽人版，再局部重繪臉部；翻轉前先確認畫面裡沒有文字。
> 她會請玩家幫忙讀家書。偽人版的家書是空白的，或者寫著玩家的名字。

### 8. 接生婆 錢婆婆
- 檔名：`char_qian_real.png` / `char_qian_fake.png`

**英文**
```
elderly midwife, 65 years old, deeply wrinkled face, sharp shrewd eyes, grey hair in a tight bun with a black cloth band, dark padded jacket, rough reddened hands, carrying a small bamboo basket with scissors, cloth and thread, holding a paper lantern, standing at a lattice window at night, impatient knowing look
```
偽人版加上：`hands perfectly smooth and pale like porcelain, fingers too long, eyes unblinking`

**中文**
```
年邁的接生婆，六十五歲，滿臉深刻皺紋，眼神精明銳利，灰白頭髮緊綰成髻並綁著黑布帶，深色棉襖，雙手粗糙泛紅，提著裝有剪刀、布條和線的小竹籃，手提紙燈籠，夜晚站在木格窗前，神情不耐但洞悉一切
```
偽人版加上：`雙手光滑蒼白如瓷器，手指過長，不眨眼`

> 跟「抱孩子的婦人」有關：如果玩家先前放了那位婦人進門，錢婆婆會說「那家的孩子……三天前是我親手包起來埋的」，推翻玩家之前的判斷。

### 9. 女鏢師 沈霜
- 檔名：`char_shen/char_shen_real.jpg`、`char_shen_fake.jpg`、`char_shen_finger.jpg`
- 構圖：**跟其他角色一樣用 16:9 橫圖、白底、人物置中、膝上到全身、正面直視**，眼睛大約在畫面上方 1/4 處。這樣套進遊戲時大小一致，眼睛特效也比較好對位。

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 沈霜，二十三歲 |
| 身分 | 鎮州「威遠鏢局」的鏢師，鏢局總鏢頭的獨女 |
| 外貌 | 高挑、英氣，**左眉有一道舊刀疤**，高馬尾，背一把長劍，深色勁裝加皮護腕，風塵僕僕 |
| 個性 | 話少、嘴硬、不信鬼神，只信手上的劍；其實很重情義 |
| 來歷 | 押鏢途中遇襲，**三個師兄弟死時臉皮都被剝走**。她一路追著兇手來到霜渡鎮 |
| 與主角 | 一開始只是借宿，態度冷淡。好感夠高時，願意幫你處置畫皮（不用花道具） |
| 劇情定位 | 她追的「兇手」正是無面門。她會是揭開真相的關鍵盟友，但也是樓裡被替換時**最危險**的畫皮 |
| 破綻設計 | 路引寫「左眉有刀疤」，**偽人版的刀疤不見了**（人皮是她的，但疤是後來傷的，畫皮的皮對不上） |

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, 
young female escort guard, 23 years old, tall and athletic, sharp handsome face, an old sword scar cutting through her LEFT eyebrow, high ponytail tied with a dark cloth band, dark fitted martial arts clothing with leather bracers and belt, long sword strapped on her back, travel-worn and rain-soaked, mud on her boots, arms crossed, looking straight at the viewer, cold wary expression, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，
年輕的女鏢師，二十三歲，身材高挑結實，五官英氣俐落，左眉有一道舊刀疤劃過，高馬尾用深色布帶綁起，深色合身勁裝配皮護腕和腰帶，背上斜背一把長劍，一身風塵被雨淋濕，靴子沾滿泥，雙手抱胸，直視觀看者，眼神冷淡戒備，五代十國北方
```

**偽人版**：用真人版做底圖局部重繪臉部，只改這幾點
```
英文：the scar on her left eyebrow is gone, skin perfectly smooth, eyes unblinking and slightly too wide, faint unnatural smile, head tilted at a slightly wrong angle
中文：左眉的刀疤消失了，皮膚過度光滑，眼睛不眨且稍微睜太大，嘴角掛著不自然的淺笑，頭歪的角度有點不對
```
> 跟老周的痣一樣，**刀疤不見**是最主要的破綻，玩家可以拿路引比對。表情只要稍微不對就好，不要做成大笑臉；誇張版可以另外產一張，留給門窗事件用。

**手部素材表**（6 種，排列方式跟其他角色相同）
```
英文：character sheet of six hands of a young swordswoman, back of the hand view, thumb on the left, callused knuckles, small healed cuts, leather bracer at the wrist, arranged in 2 rows of 3, white background, ink illustration:
1. one extra knuckle on each finger  2. six fingers  3. black or missing fingernails
4. abnormally long fingers  5. stitched seams between the fingers  6. normal hand
中文：年輕女劍客的手部設定表，手背朝上，拇指在左，指節有繭和癒合的小傷口，手腕戴皮護腕，2 排 3 隻，白底墨線插畫：
1. 每根手指多一節指節　2. 六根手指　3. 指甲發黑或脫落
4. 手指異常細長　5. 指縫間有縫線　6. 正常的手
```
> 劍客的手**應該有繭和傷**。如果偽人版的手太乾淨，本身就是一個破綻。

> ✅ 已完成。實際產出的刀疤在**右眉到臉頰**，遊戲裡的路引已改成「右眉至頰有刀疤」。

### 10. 女道士 雲鶴（雲道長）
- 檔名：`NPC/char_yun/char_yun_real.jpg`、`char_yun_fake.jpg`、`char_yun_finger.jpg`
- 構圖：**16:9 橫圖、白底、人物置中、膝上到全身、正面直視**，跟其他角色一致

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 雲鶴，道號；二十八歲 |
| 身分 | 終南山下山的女道士，奉師命追查北方作亂的「無面門」 |
| 外貌 | 清瘦、氣質冷靜，頭戴蓮花道冠，灰青色道袍，手持拂塵，腰間掛一串符紙和小銅鈴；**頸側有一枚硃砂畫的符印**（師門護身印） |
| 個性 | 說話半真半假、愛故弄玄虛，常說「施主印堂發黑」；但真正遇到邪祟時非常認真 |
| 與主角 | 白天賣硃砂符和艾草給你（第二個商店），也提供無面門的情報 |
| 劇情定位 | 她懂得最多，所以無面門最想替換她。她被換掉後，**賣的符會開始失效**，玩家要自己發現 |
| 破綻設計 | 路引寫「頸有硃砂符印」，**偽人版的符印不見了**（畫皮剝的是皮，但硃砂印是師門靈印，不會跟著皮走） |

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, young female Taoist priest, 28 years old, slender, calm composed face with a faint knowing smile, lotus-shaped Taoist crown holding her hair in a high bun, grey-blue Taoist robe with wide sleeves, a red cinnabar talisman symbol painted on the LEFT side of her neck clearly visible, holding a horsetail whisk in one hand, a string of yellow paper talismans and a small bronze bell hanging at her waist, robe hem wet and muddy from rain, looking straight at the viewer, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，年輕的女道士，二十八歲，身形清瘦，神情沉靜，嘴角帶著若有所知的淺笑，頭戴蓮花道冠、頭髮綰成高髻，灰青色寬袖道袍，左側頸部清楚畫著一枚紅色硃砂符印，一手持拂塵，腰間掛著一串黃色符紙和小銅鈴，袍角被雨淋濕沾泥，直視觀看者，五代十國北方
```

**偽人版**：用真人版做底圖局部重繪，只改這幾點
```
英文：the red cinnabar mark on her neck is gone, neck skin pale and perfectly smooth, the talismans at her waist are blank with no writing, eyes unblinking, smile slightly too wide
中文：頸部的硃砂符印消失了，頸部皮膚蒼白過度光滑，腰間的符紙一片空白沒有字，不眨眼，笑容略寬
```
> 主要破綻是**頸部符印不見**，對應路引。「符紙變空白」是第二層線索，白天觀察時也可以用。
> 符印要畫在**脖子側面而且清楚**，太小或被頭髮擋住的話，套濾鏡後會看不見。產完記得檢查在哪一邊；畫錯邊沒關係，跟我說，我改路引就好。

**手部素材表**（6 種，排列方式跟其他角色相同）
```
英文：character sheet of six hands of a young female Taoist priest, back of the hand view, thumb on the left, slender pale fingers, faint red cinnabar stains on the fingertips, grey-blue wide sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration:
1. one extra knuckle on each finger  2. six fingers  3. black or missing fingernails
4. abnormally long fingers  5. stitched seams between the fingers  6. normal hand
中文：年輕女道士的手部設定表，手背朝上，拇指在左，手指纖細蒼白，指尖沾著淡淡的硃砂紅，手腕是灰青色寬袖，2 排 3 隻，白底墨線插畫：
1. 每根手指多一節指節　2. 六根手指　3. 指甲發黑或脫落
4. 手指異常細長　5. 指縫間有縫線　6. 正常的手
```
> 畫符的人指尖會沾硃砂，可以當作真人的小細節。

### 11. 客棧夥伴（只需要真人版，後期劇情再做偽人版）

| 角色 | 檔名 | 英文重點 | 中文重點 |
|---|---|---|---|
| 店小二 阿福 | `char_afu.png` | `15-year-old inn servant boy, towel over shoulder, bright cheerful grin, short topknot` | 十五歲的店小二，肩上搭毛巾，開朗的笑容，短髮髻 |
| 廚娘 秦嬸 | `char_qin.png` | `stout widow cook in her 50s, apron, holding a cleaver and garlic, stern but caring face, kitchen steam` | 五十多歲的胖寡婦廚娘，圍裙，手拿菜刀和大蒜，嚴厲中帶關心，廚房蒸氣 |
| 啞姑 | `char_yagu.png` | `mute young woman, 18, plain grey clothes, hair loosely tied, staring directly at the viewer, holding a charcoal stick and a scrap of paper` | 十八歲的啞女，樸素灰衣，頭髮隨意綁起，直直盯著觀看者，手持炭筆和一張紙片 |

---

## 四、場景背景（`--ar 16:9`，不要有人物）

| 檔名 | 英文 | 中文 |
|---|---|---|
| `bg_hall.png` | `interior of a two-story wooden inn hall at night, view from behind the counter, open ledger and oil lamp on counter, staircase on the left, empty tables, red paper lanterns, closed front door, empty, no people` | 夜晚兩層木造客棧大堂，從櫃台後方看出去，櫃台上攤開的帳本和油燈，左側樓梯，空桌，紅紙燈籠，緊閉的大門，空無一人 |
| `bg_door.png` | `close-up of an old wooden inn door from inside, small lattice window at eye level, rain outside, iron door knocker, yellow paper talisman pasted on the door, no people` | 從室內看的老舊客棧木門特寫，視線高度有一扇小木格窗，窗外下雨，鐵門環，門上貼著黃色符紙，沒有人 |
| `bg_corridor.png` | `narrow second-floor corridor of a wooden inn at night, row of closed guest room doors with wooden number plates, one candle at the far end, long shadows` | 夜晚客棧二樓狹窄走廊，一排緊閉的客房門，掛著木製房號牌，盡頭只有一根蠟燭，影子拉得很長 |
| `bg_room9.png` | `a guest room that should not exist, dusty, a single bed with neatly folded clothes, a bronze mirror on the table facing the door, candle burning` | 一間不該存在的客房，積滿灰塵，單人床上疊著整齊的衣物，桌上的銅鏡正對房門，燭火燃燒中 |
| `bg_town.png` | `small border town by a river ferry, wooden houses, muddy street, fog, dawn, abandoned cart, crows` | 渡口旁的邊境小鎮，木造房屋，泥濘街道，霧氣，黎明，被丟棄的推車，烏鴉 |
| `bg_graveyard.png` | `mass grave field on a hillside, scattered wooden grave markers, fog, dead trees, paper money scattered on the ground` | 山坡上的亂葬崗，零散的木製墓碑，霧氣，枯樹，散落一地的紙錢 |

---

## 五、物品特寫（`--ar 1:1`，桌面俯拍）

| 檔名 | 英文 | 中文 |
|---|---|---|
| `item_mirror.png` | `ancient Chinese bronze hand mirror on a dark wooden table, tarnished surface, faint blurry reflection of a face` | 深色木桌上的古代青銅手鏡，鏡面氧化斑駁，隱約映出一張模糊的臉 |
| `item_lamp.png` | `clay oil lamp with a small flame on a wooden counter, smoke rising` | 木櫃台上的陶製油燈，小小的火焰，冒著輕煙 |
| `item_salt.png` | `rough ceramic bowl of coarse salt next to a cup of tea` | 粗陶碗裝著粗鹽，旁邊放一杯茶 |
| `item_ledger.png` | `old thread-bound Chinese ledger book, open, handwritten ink columns, ink stain` | 攤開的舊線裝帳冊，手寫墨字直行，有墨漬 |
| `item_talisman.png` | `yellow paper talisman with red ink characters, slightly burnt edges` | 黃紙符咒，紅色墨字，邊緣略微燒焦 |

> 路引、帳本這類**需要清楚文字**的物件，AI 寫中文常常出錯，建議沿用程式產生的版本（`測試用圖片/item_lu_yin.png`、`item_ledger.png`），只用 AI 產生背景質感。

---

## 六、產圖之後

```bash
# 角色、窗外：青色調
python tools/style_filter.py 測試用圖片/AI底圖/char_zhou_fake.png 輸出.png --palette 青

# 室內場景：燭火色調
python tools/style_filter.py 測試用圖片/AI底圖/bg_hall.png 輸出.png --palette 燭

# 標題畫面
python tools/style_filter.py 底圖.png title.png --palette 青 --title 樓客 --title-x 1000 --title-y 90 --title-size 230
```

色調建議：**門外＝青**（冷、雨、陌生），**門內＝燭**（暖、但隨時會壞掉），**異常事件和偽人揭露＝血**。用顏色告訴玩家現在在哪一邊。
