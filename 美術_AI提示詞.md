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
4. 產好的圖放進 `素材/`：角色放 `NPC/char_<id>/char_<id>_real.jpg`（還有 `_fake`、`_finger`），鎮上的人放 `NPC/鎮上NPC/char_<id>.jpg`，背景放 `background/`。第 1–8 位角色的檔名欄是早期寫法，實際也照這個資料夾規則放。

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
- 檔名：`NPC/char_zhou/char_zhou_real.jpg`、`char_zhou_fake.jpg`、`char_zhou_finger.jpg`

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
- 檔名：`NPC/char_mother/char_mother_real.jpg`、`char_mother_fake.jpg`、`char_mother_finger.jpg`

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
- 檔名：`NPC/char_liu/char_liu_real.jpg`、`char_liu_fake.jpg`、`char_liu_finger.jpg`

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
- 檔名：`NPC/char_han/char_han_real.jpg`、`char_han_fake.jpg`、`char_han_finger.jpg`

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
- 檔名：`NPC/char_doctor/char_doctor_real.jpg`、`char_doctor_fake.jpg`、`char_doctor_finger.jpg`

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
- 檔名：`NPC/char_su/char_su_real.jpg`、`char_su_fake.jpg`、`char_su_finger.jpg`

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

### 7. 王嫂（梁歸娘，梁長生的女兒）✅ v0.8.5 已完成
- 檔名：`NPC/char_wang/char_wang_real.jpg`、`char_wang_fake.jpg`、`char_wang_finger.jpg`
- 原本設定是「尋夫的軍嫂王氏」，v0.8.5 改成**梁長生的女兒**（夫家姓王，人稱王嫂），來霜渡找失蹤二十年的爹。
- 叩門時的「左衽」破綻不用另外畫：建置工具會把真人版**水平翻轉**，自動做出 `street_wang_collar.jpg`。偽人版（`_fake`）只用在現形、真相簿等畫面。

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

> 活人穿衣右衽，只有壽衣是左衽。遊戲裡由秦嬸在閒聊時提一句當作伏筆。
> AI 很難穩定畫對左右衽，建議把真人版**水平翻轉**來做偽人版，再局部重繪臉部；翻轉前先確認畫面裡沒有文字。
> 她會請玩家幫忙讀家書。偽人版的家書是空白的，或者寫著玩家的名字。

### 8. 接生婆 錢婆婆
- 檔名：`NPC/char_qian/char_qian_real.jpg`、`char_qian_fake.jpg`、`char_qian_finger.jpg`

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
- 檔名：`NPC/char_shen/char_shen_real.jpg`、`char_shen_fake.jpg`、`char_shen_finger.jpg`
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

### 11. 儺面匠 顧老刀（喜歡雕刻的老人）
- 檔名：`NPC/char_gu/char_gu_real.jpg`、`char_gu_fake.jpg`、`char_gu_finger.jpg`
- 構圖：**16:9 橫圖、白底、人物置中、膝上到全身、正面直視**，跟其他角色一致

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 顧長庚，人稱「顧老刀」，七十二歲 |
| 身分 | 雕了一輩子儺面（驅邪儀式戴的木面具）的老匠人，走到哪刻到哪 |
| 外貌 | 矮瘦駝背，白髮白長眉，**額頭上推著一張刻到一半的儺面**，腰間插著一排刻刀，手裡永遠握著一塊木頭在削 |
| 個性 | 和氣、愛笑、耳背，說話慢吞吞；看人時會盯著對方的臉很久，「記下來，回頭刻」 |
| 來歷 | 三十年前，有人出高價向他訂了一百張**沒有五官的面具**。他照做了，後來才知道那是無面門。他這輩子都在刻「有臉的面具」贖罪 |
| 與主角 | 白天可以花錢**請他雕一個人的木像**，隔天拿到 |
| 劇情定位 | 柳先生的醒木是他刻的，兩人是三十年的舊識；他也最疼樓裡的小乞丐石頭，常刻小木鳥給他 |
| 破綻設計 | 路引寫「額上推著儺面」，**偽人版沒有儺面**；臉上的皺紋底下隱約透出**木紋** |

> **玩法**：請顧老刀雕像（15 文），隔天早上拿到。真人的木像五官清楚；**畫皮的木像，他怎麼刻都刻不出臉**。這是很強的線索，所以要花錢、要等一天。顧老刀自己是畫皮時，雕出來的每個人都沒有臉。

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, very old Chinese wood carver, 72 years old, short thin and hunched, long white eyebrows and wispy white beard, deeply lined kind face, a half-carved wooden Nuo ritual mask pushed up on top of his forehead, patched brown work robe dusted with wood shavings, a row of small carving knives tucked in his belt, holding a small block of wood and a knife in his hands, gentle squinting smile, looking straight at the viewer, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，年邁的木雕老匠人，七十二歲，矮小清瘦駝背，雪白長眉和稀疏白鬍，滿臉深刻但和善的皺紋，額頭上推著一張刻到一半的木製儺面具，打補丁的褐色工作袍沾滿木屑，腰帶上插著一排小刻刀，雙手拿著一塊小木頭和刻刀，瞇眼和氣地笑，直視觀看者，五代十國北方
```

**偽人版**：用真人版做底圖局部重繪，只改這幾點
```
英文：no mask on his forehead, faint wood grain texture visible under the skin of his face like carved wood, eyes wide open and unblinking instead of squinting, smile slightly too wide
中文：額頭上沒有儺面具，臉部皮膚底下隱約透出像雕刻木頭的木紋，眼睛睜大不眨（不再瞇眼），笑容略寬
```
> 真人總是瞇著眼笑，偽人版**眼睛睜開**，玩家見過真人版就會覺得不對。木紋要淡，套濾鏡後還看得出來就好。

**手部素材表**
```
英文：character sheet of six hands of a very old wood carver, back of the hand view, thumb on the left, thin wrinkled skin, swollen knuckles, small healed knife cuts, wood dust in the creases, arranged in 2 rows of 3, white background, ink illustration:
1. one extra knuckle on each finger  2. six fingers  3. black or missing fingernails
4. abnormally long fingers  5. stitched seams between the fingers  6. normal hand
中文：年邁木雕匠的手部設定表，手背朝上，拇指在左，皮膚薄而多皺，指節腫大，有癒合的小刀傷，皺褶裡卡著木屑，2 排 3 隻，白底墨線插畫：
1. 每根手指多一節指節　2. 六根手指　3. 指甲發黑或脫落
4. 手指異常細長　5. 指縫間有縫線　6. 正常的手
```

### 12. 逃兵 陳小六
- 檔名：`NPC/char_chen/char_chen_real.jpg`、`char_chen_fake.jpg`、`char_chen_finger.jpg`

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 陳小六，十九歲 |
| 身分 | 從北邊潰軍裡逃出來的小兵。五代的軍隊會在士兵臉上**刺字**防止逃跑，他的**左頰有刺字** |
| 外貌 | 瘦高、髒、頭髮亂，破爛的軍襖，用布巾想遮住臉上的刺字，赤腳或草鞋 |
| 個性 | 膽小、多話、緊張時會一直道歉；其實心地很好 |
| 來歷 | 他跟秀娘的丈夫**林大柱是同一隊的**。他知道大柱怎麼死的——大柱的屍體，臉皮被剝走了 |
| 與主角 | 他沒有像樣的路引，只有一張偷來的。收留逃兵犯法 |
| 劇情定位 | 牽動老周和秀娘的主線：老周埋的那具沒有臉的屍體，真的是林大柱嗎？韓九在樓裡時，會想抓他歸案 |
| 破綻設計 | 跟老周的痣一樣，**偽人版的刺字換到右頰** |

> **玩法**：他會在白天事件裡被韓九發現，你要選「交出去／替他求情／藏進柴房」。他的路引本來就是假的，所以「路引有問題」對他不一定代表畫皮，故意讓玩家為難。

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, young deserter soldier, 19 years old, tall and skinny, dirty face, messy hair, dark tattooed characters on his LEFT cheek, torn padded army jacket with a frayed sash, straw sandals, a dirty cloth pulled half up trying to hide the tattoo, hunched nervous posture, frightened apologetic eyes, looking straight at the viewer, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，年輕的逃兵，十九歲，瘦高，臉上髒污，頭髮凌亂，左頰刺著深色的字，破爛的棉軍襖繫著磨損的腰帶，草鞋，用一塊髒布半遮著臉上的刺字，縮著肩膀很緊張，眼神驚恐又像在道歉，直視觀看者，五代十國北方
```

**偽人版**
```
英文：the face tattoo is on the RIGHT cheek instead, the cloth is no longer hiding it, standing straight and calm, eyes unblinking, faint smile
中文：臉上的刺字換到右頰，也不再用布遮住，站得筆直平靜，不眨眼，嘴角淡淡的笑
```
> 真人**一直想遮住刺字、縮著身子**；偽人不覺得刺字有什麼好遮的，站姿反而很挺。刺字是 AI 畫的，看不懂沒關係，只要清楚在哪一邊。建議直接把真人版**水平翻轉**當偽人版底圖，再局部重繪表情和姿勢。

**手部素材表**
```
英文：character sheet of six hands of a young starving soldier, back of the hand view, thumb on the left, bony fingers, dirt under the nails, rope burns and blisters, frayed army sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration:
1–6 同上（多一節／六指／黑指甲／細長／縫線／正常）
中文：年輕挨餓小兵的手部設定表，手背朝上，拇指在左，手指骨瘦，指甲縫有泥，有繩索勒痕和水泡，手腕是磨損的軍襖袖口，2 排 3 隻，白底墨線插畫，1–6 同上
```

### 13. 鹽商 何滿倉
- 檔名：`NPC/char_he/char_he_real.jpg`、`char_he_fake.jpg`、`char_he_finger.jpg`

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 何滿倉，四十六歲 |
| 身分 | 南北跑貨的鹽商，渡口封了，一車鹽困在霜渡 |
| 外貌 | 矮胖、圓臉、兩撇小鬍子，毛邊棉袍，手指上戴兩枚玉扳指，腰掛算盤，肩上扛一小袋鹽 |
| 個性 | 精明市儈、愛討價還價、怕死；但講信用，說好的價錢絕不反悔 |
| 來歷 | 他賣的不全是官鹽。韓九查他很久了 |
| 與主角 | 白天可以**向他買鹽，比廚房便宜一半** |
| 劇情定位 | 畫皮怕鹽，所以**他是樓裡最不像會被換掉的人**，但也因此最讓人放心不下；跟韓九有「私鹽」的恩怨 |
| 破綻設計 | 偽人版**人皮不合身**：身子胖，臉皮和脖子的皮卻鬆垮下垂，像一件太大的衣服；肩上的鹽袋破了，鹽灑在地上，他的腳離鹽遠遠的 |

> **玩法**：他是畫皮的話，賣給你的鹽是**沙子**（奉鹽茶時客人一定都喝，鹽茶失效），玩家要從「怎麼大家都喝了」察覺不對。

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, plump middle-aged salt merchant, 46 years old, short and round, round face with a thin twin mustache, fur-trimmed padded robe, two jade rings on his fingers, wooden abacus hanging at his belt, a small sack of coarse salt on his shoulder, shrewd calculating smile, looking straight at the viewer, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，矮胖的中年鹽商，四十六歲，圓臉，兩撇細鬍子，毛邊棉袍，手指戴兩枚玉扳指，腰間掛著木算盤，肩上扛著一小袋粗鹽，精明算計的笑容，直視觀看者，五代十國北方
```

**偽人版**
```
英文：the skin of his face and neck hangs loose and saggy like an oversized garment that does not fit his body, the salt sack is torn and salt is spilling on the ground, his feet stepping away from the salt, eyes unblinking
中文：臉和脖子的皮鬆垮下垂，像一件不合身、太大的衣服，肩上的鹽袋破了，鹽灑在地上，他的腳往後躲開那些鹽，不眨眼
```
> 「皮不合身」是本作最直接的畫皮意象，可以畫得明顯一點，但不要畫成融化。

**手部素材表**
```
英文：character sheet of six hands of a plump merchant, back of the hand view, thumb on the left, short thick fingers, a jade ring on the index finger, soft well-fed skin, fur-trimmed sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration, 1–6 same as above
中文：胖商人的手部設定表，手背朝上，拇指在左，手指短而粗，食指戴玉扳指，皮膚柔軟，手腕是毛邊袖口，2 排 3 隻，白底墨線插畫，1–6 同上
```
> 第 4 種「手指異常細長」放在他短胖的手上會特別明顯，很好用。

### 14. 盲眼繡娘 葉小蟬
- 檔名：`NPC/char_ye/char_ye_real.jpg`、`char_ye_fake.jpg`、`char_ye_finger.jpg`

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 葉小蟬，十七歲 |
| 身分 | 汴州的繡娘，三年前一場高燒後失明，靠手指摸針腳繼續刺繡 |
| 外貌 | 清秀纖細，**雙眼蒙著一條白紗**，素色衣裙，領口別著一排繡花針，手持竹繡繃，另一手搭著竹杖 |
| 個性 | 安靜、敏銳、說話很輕；耳朵極好，能聽出每個人的腳步聲和心跳 |
| 來歷 | 她要去北方交一件嫁衣的尾款——那件嫁衣，就是**蘇姑娘身上那件**，她一摸就認出自己的針腳 |
| 與主角 | 向她「問起他人」時，她可能說「那個人……沒有心跳」 |
| 劇情定位 | 第二位能「看穿」畫皮的人，但她**偶爾會聽錯**（人緊張時心跳也會亂），所以不能全信 |
| 破綻設計 | 舉燈照臉時，她的眼睛被白紗遮住，**看不到眼睛的破綻**；偽人版的白紗上，透出兩個**正在看你的眼睛形狀** |

> **玩法**：她讓「舉燈照臉」失效，玩家只能靠路引和手部判斷。白天她的「心跳」情報很有用，但約兩成會出錯。

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, delicate young blind embroiderer, 17 years old, slender, pretty gentle face, both eyes covered by a thin white silk blindfold tied behind her head, long hair in a simple low braid, plain pale cotton dress, a row of embroidery needles pinned on her collar, holding a round bamboo embroidery hoop with unfinished red embroidery, a thin bamboo cane in the other hand, head slightly turned as if listening, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，纖細的年輕盲眼繡娘，十七歲，身形單薄，五官清秀溫柔，雙眼蒙著一條在腦後綁起的白色薄紗，長髮編成簡單的低辮，素色棉布衣裙，領口別著一排繡花針，一手拿著繡了一半紅色花樣的竹繡繃，另一手拄著細竹杖，頭微微側著像在聆聽，五代十國北方
```

**偽人版**
```
英文：the outline of two open eyes clearly visible through the thin white blindfold, staring directly at the viewer, head facing straight forward instead of tilted to listen, faint smile
中文：薄白紗底下清楚透出兩隻睜開的眼睛輪廓，正直直盯著觀看者，頭不再側著聆聽而是正對前方，嘴角淡淡的笑
```
> 真人**頭側著在聽**，偽人**臉正對著你在看**。這個姿勢差別比任何怪異表情都毛。

**手部素材表**
```
英文：character sheet of six hands of a young blind embroiderer, back of the hand view, thumb on the left, slender delicate fingers, tiny needle pricks on the fingertips, a red thread wrapped around one finger, plain pale sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration, 1–6 same as above
中文：年輕盲眼繡娘的手部設定表，手背朝上，拇指在左，手指纖細，指尖有細小的針孔，一根手指上纏著紅線，手腕是素色袖口，2 排 3 隻，白底墨線插畫，1–6 同上
```

### 15. 小乞丐 石頭
- 檔名：`NPC/char_tou/char_tou_real.jpg`、`char_tou_fake.jpg`、`char_tou_finger.jpg`

**角色介紹**

| 項目 | 內容 |
|---|---|
| 姓名 | 石頭，十歲左右（自己也不知道） |
| 身分 | 霜渡鎮的小乞丐，鎮上每條巷子都熟 |
| 外貌 | 瘦小、黑、頭髮亂成一團，穿一件大人的舊棉襖拖到膝蓋，赤腳，捧著一個缺角的碗，脖子上用繩子掛著一隻**顧老刀刻的小木鳥** |
| 個性 | 機靈、嘴甜、愛討吃的，什麼都看在眼裡 |
| 來歷 | 爹娘是這個月失蹤的七個人之一。他一直在等他們回來 |
| 與主角 | 花 5 文請他**跑腿打聽**：他會告訴你昨晚誰去過哪裡 |
| 劇情定位 | 最讓人不忍心的角色。若他的爹娘「回來」叩門……那是另一個故事 |
| 破綻設計 | 偽人版脖子上**沒有木鳥**，碗裡裝的是**紙錢**；眼神太老，不像小孩 |

> **玩法**：他的情報最便宜，但小孩的話不一定準。他是畫皮的話，打聽來的消息會故意栽贓給真人。

**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, small beggar boy, about 10 years old, thin and dark-skinned, wild messy hair, wearing an adult's old padded jacket that reaches his knees, barefoot and muddy, holding a chipped empty bowl with both hands, a small hand-carved wooden bird hanging from a string around his neck, cheeky hopeful grin, looking straight at the viewer, Five Dynasties period northern China
```

**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，瘦小的小乞丐，約十歲，皮膚黝黑，頭髮亂成一團，穿著一件長到膝蓋的大人舊棉襖，赤腳沾滿泥，雙手捧著一個缺角的空碗，脖子上用繩子掛著一隻手刻的小木鳥，調皮又充滿期待的笑，直視觀看者，五代十國北方
```

**偽人版**
```
英文：no wooden bird on his neck, the bowl is full of paper money, his eyes look old and tired like an adult's, mouth closed, no smile, perfectly still
中文：脖子上沒有木鳥，碗裡裝滿紙錢，眼神蒼老疲倦像大人，嘴巴閉著沒有笑，一動也不動
```
> 小孩角色**不要畫恐怖臉**，破綻放在「眼神不像小孩」和道具上就夠了，反而更讓人難受。

**手部素材表**
```
英文：character sheet of six small hands of a 10-year-old beggar boy, back of the hand view, thumb on the left, small thin dirty hands, chapped skin, oversized ragged sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration, 1–6 same as above
中文：十歲小乞丐的手部設定表，手背朝上，拇指在左，小而瘦的髒手，皮膚皸裂，手腕是過大的破袖口，2 排 3 隻，白底墨線插畫，1–6 同上
```

### 五位新角色的關係
```
 顧老刀 ──(三十年舊識，醒木是他刻的)── 柳先生
   │
 (刻木鳥給他)
   │
 石頭 ──(爹娘失蹤)── ？

 陳小六 ──(同隊的兵)── 林大柱（秀娘的丈夫）── 老周埋的那具沒有臉的屍體
   │
 (要抓逃兵)
   │
 韓九 ──(查私鹽)── 何滿倉

 葉小蟬 ──(她繡的嫁衣)── 蘇姑娘
```

### 16. 客棧夥伴（✅ 真人、偽人、手都已完成）

| 角色 | 檔名 | 英文重點 | 中文重點 |
|---|---|---|---|
| 店小二 阿福 | `NPC/char_afu/char_afu_real.jpg`（＋`_fake`、`_finger`） | `15-year-old inn servant boy, towel over shoulder, bright cheerful grin, short topknot` | 十五歲的店小二，肩上搭毛巾，開朗的笑容，短髮髻 |
| 廚娘 秦嬸 | `NPC/char_qin/char_qin_real.jpg`（＋`_fake`、`_finger`） | `stout widow cook in her 50s, apron, holding a cleaver and garlic, stern but caring face, kitchen steam` | 五十多歲的胖寡婦廚娘，圍裙，手拿菜刀和大蒜，嚴厲中帶關心，廚房蒸氣 |
| 啞姑 | `NPC/char_yagu/char_yagu_real.jpg`（＋`_fake`、`_finger`） | `mute young woman, 18, plain grey clothes, hair loosely tied, staring directly at the viewer, holding a charcoal stick and a scrap of paper` | 十八歲的啞女，樸素灰衣，頭髮隨意綁起，直直盯著觀看者，手持炭筆和一張紙片 |

---

## 四、場景背景（`--ar 16:9`，不要有人物）

> 這張表是早期提案，檔名沒有被程式使用。實際的背景放在 `background/`，檔名見 `tools/build_game.py` 的 `LOCATIONS`（客棧_大廳.png、櫃台.jpg、二樓走廊.jpg、後院.jpg、柴房.jpg、客房_1～3.png、客棧_廚房.png）和 `tools/build_town.py` 的 `PLACES`。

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

> 目前遊戲裡道具只用文字，這些物品圖**沒有被使用**，不需要產。

| 檔名 | 英文 | 中文 |
|---|---|---|
| `item_mirror.png` | `ancient Chinese bronze hand mirror on a dark wooden table, tarnished surface, faint blurry reflection of a face` | 深色木桌上的古代青銅手鏡，鏡面氧化斑駁，隱約映出一張模糊的臉 |
| `item_lamp.png` | `clay oil lamp with a small flame on a wooden counter, smoke rising` | 木櫃台上的陶製油燈，小小的火焰，冒著輕煙 |
| `item_salt.png` | `rough ceramic bowl of coarse salt next to a cup of tea` | 粗陶碗裝著粗鹽，旁邊放一杯茶 |
| `item_ledger.png` | `old thread-bound Chinese ledger book, open, handwritten ink columns, ink stain` | 攤開的舊線裝帳冊，手寫墨字直行，有墨漬 |
| `item_talisman.png` | `yellow paper talisman with red ink characters, slightly burnt edges` | 黃紙符咒，紅色墨字，邊緣略微燒焦 |

> 路引、帳本這類**需要清楚文字**的物件，AI 寫中文常常出錯，建議沿用程式產生的版本（`素材/_舊測試圖/item_lu_yin.png`、`item_ledger.png`），只用 AI 產生背景質感。

---

## 六、產圖之後

```bash
# 角色、窗外：青色調
python tools/style_filter.py 素材/NPC/char_zhou/char_zhou_fake.jpg 輸出.png --palette 青

# 室內場景：燭火色調
python tools/style_filter.py 素材/background/客棧_大廳.png 輸出.png --palette 燭

# 標題畫面
python tools/style_filter.py 底圖.png title.png --palette 青 --title 樓客 --title-x 1000 --title-y 90 --title-size 230
```

色調建議：**門外＝青**（冷、雨、陌生），**門內＝燭**（暖、但隨時會壞掉），**異常事件和偽人揭露＝血**。用顏色告訴玩家現在在哪一邊。

---

## 七、v0.8 新增：鎮上的人、黑子、鎮上地點

> v0.8 會加入「白天外出到霜渡鎮」和掌櫃過去的完整主線。以下是需要的新圖（劇情畫面不做；主線結局插圖選做，見 §23）。
> **風格前綴、負面提示詞都和前面相同**，記得加在每一條最前面／填進 negative。

### 檔案放哪裡
| 類別 | 放在 | 構圖 |
|---|---|---|
| 鎮上的人 | `NPC/鎮上NPC/char_<id>.jpg` | 跟其他角色一樣：**16:9 橫圖、白底、人物置中、膝上到全身、正面直視** |
| 黑子 | `NPC/鎮上NPC/char_heizi.jpg` | 同上，白底 |
| 鎮上地點 | `background/` | 16:9，**不要有人物** |

> 鎮上的人**不會來叩門、不用盤查**，所以只要真人版，**不用偽人版、也不用手部素材表**。

---

### 17. 縣衙文書 鄒主簿
- 檔名：`NPC/鎮上NPC/char_zou.jpg`

| 項目 | 內容 |
|---|---|
| 姓名 | 鄒守拙，人稱「鄒主簿」，六十歲 |
| 身分 | 縣衙管戶籍的老文書，三十年沒升過官 |
| 外貌 | 瘦高、背有點彎，戴著舊幞頭，鼻樑上架著一片水晶鏡片（用繩子綁在耳後），袖口沾滿墨，手裡抱著一疊發黃的戶籍冊 |
| 個性 | 一板一眼、愛抱怨、怕事，但對「冊子上的字」有近乎偏執的堅持 |
| 玩法 | 花錢請他查戶籍，比對某位客人的路引真假 |
| 主線 | 翻到掌櫃的戶籍：「伙房某某，二十年前冬，凍斃於推車上，銷籍。」他推了推鏡片：「……你是誰？」 |

**英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, knee-up front view, centered, old Chinese county clerk, 60 years old, tall thin and slightly stooped, worn black futou cap, a single round crystal lens tied in front of one eye with a string, faded grey official robe with ink-stained sleeves, hugging a thick stack of yellowed household register books, tired suspicious squint, looking straight at the viewer, Five Dynasties period northern China
```
**中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面膝上構圖，人物置中，年老的縣衙文書，六十歲，瘦高微駝，戴著舊黑色幞頭，一隻眼前用細繩綁著一片圓形水晶鏡片，褪色灰色官袍，袖口沾滿墨跡，懷裡抱著一大疊發黃的戶籍冊，疲倦又多疑地瞇眼，直視觀看者，五代十國北方
```

---

### 18. 貨郎 小七
- 檔名：`NPC/鎮上NPC/char_xiaoqi.jpg`

| 項目 | 內容 |
|---|---|
| 姓名 | 小七，二十出頭，沒人知道他姓什麼 |
| 身分 | 挑著貨擔走南闖北的貨郎，什麼都賣，什麼都打聽得到 |
| 外貌 | 精瘦、笑嘻嘻，頭上綁著布巾，肩上挑一根扁擔，兩頭的貨箱掛滿小鏡子、銅鈴、香包、針線；腰間掛一面撥浪鼓 |
| 個性 | 嘴甜、愛講價、消息靈通；說話時眼睛一直在看你身上有什麼值錢的東西 |
| 玩法 | 市集裡賣銅鏡、香灰等稀有道具 |
| 主線 | 他一直在找一面「照不出人的鏡子」。後來才知道，委託他的人沒有臉 |

**英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, knee-up front view, centered, young Chinese street peddler in his early 20s, wiry and cheerful, cloth headband, carrying a bamboo shoulder pole with two wooden goods boxes, many small bronze mirrors, little bells, scent pouches and thread hanging from the boxes, a pellet drum hanging at his waist, sly friendly grin, eyes glancing at the viewer's belongings, Five Dynasties period northern China
```
**中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面膝上構圖，人物置中，二十出頭的年輕貨郎，精瘦愛笑，頭綁布巾，肩挑竹扁擔，兩頭各一個木貨箱，箱子上掛滿小銅鏡、小鈴鐺、香包和針線，腰間掛著撥浪鼓，狡猾又親切的笑容，眼睛瞄著觀看者身上的東西，五代十國北方
```

---

### 19. 城隍廟廟祝 老溫
- 檔名：`NPC/鎮上NPC/char_wen.jpg`

| 項目 | 內容 |
|---|---|
| 姓名 | 溫伯，人稱「老溫」，七十歲 |
| 身分 | 看守城隍廟四十年的廟祝 |
| 外貌 | 矮胖、光頭、慈眉善目，穿著洗白的褐色長衫，手裡捧著籤筒，脖子掛一串木珠；身上總有香灰 |
| 個性 | 說話慢、愛打禪機，很少直接回答問題 |
| 玩法 | 求籤（隨機提示或壞兆頭）；花錢上香補心神 |
| 主線 | 不管你怎麼搖，掉出來的永遠是同一支籤：「此身非我有」。他看著那支籤，很久沒說話 |

**英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, knee-up front view, centered, elderly Chinese temple keeper, 70 years old, short and plump, shaved head, kind drooping eyebrows, faded brown long robe dusted with incense ash, wooden prayer beads around his neck, holding a bamboo fortune stick cylinder with both hands, calm knowing half-smile, looking straight at the viewer, Five Dynasties period northern China
```
**中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面膝上構圖，人物置中，年邁的城隍廟廟祝，七十歲，矮胖光頭，慈祥下垂的眉毛，洗到褪色的褐色長衫上沾著香灰，脖子掛著木念珠，雙手捧著竹籤筒，平靜而意味深長的淺笑，直視觀看者，五代十國北方
```

---

### 20. 亂葬崗守墓人 孟婆子
- 檔名：`NPC/鎮上NPC/char_meng.jpg`

| 項目 | 內容 |
|---|---|
| 姓名 | 孟氏，人稱「孟婆子」，六十五歲 |
| 身分 | 住在亂葬崗邊的草棚裡，替無主的屍首挖坑、立木牌 |
| 外貌 | 瘦小、皮膚黝黑粗糙，頭上包著破頭巾，披著蓑衣，拄著一把鐵鍬；腰間掛著一串寫了名字的小木牌 |
| 個性 | 沉默寡言、不怕死人只怕活人；記得每一個她埋過的人的臉 |
| 玩法 | 在亂葬崗挖線索；主線的關鍵證人 |
| 主線 | **二十年前親手埋了真正的伙夫。**第一次見到你，她丟下鐵鍬跪在泥裡：「……你不是已經埋了嗎？」 |

**英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, knee-up front view, centered, old Chinese gravedigger woman, 65 years old, small and thin, dark weathered skin, tattered cloth head wrap, straw rain cape over her shoulders, leaning on an iron shovel, a string of small wooden name tablets hanging from her belt, mud on her hands and hem, wary hollow stare, looking straight at the viewer, Five Dynasties period northern China
```
**中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面膝上構圖，人物置中，年老的守墓婦人，六十五歲，瘦小，皮膚黝黑粗糙，包著破舊頭巾，肩披蓑衣，拄著一把鐵鍬，腰間掛著一串寫了名字的小木牌，手上和衣襬沾滿泥，警戒又空洞的眼神，直視觀看者，五代十國北方
```

---

### 21. 看門狗 黑子
- 檔名：`NPC/鎮上NPC/char_heizi.jpg`（死去版不需要：牠死了就不再出現）

| 項目 | 內容 |
|---|---|
| 名字 | 黑子 |
| 外貌 | 中型土狗，全身黑毛，只有胸口一撮白毛；一隻耳朵缺了一角，脖子繫著舊麻繩 |
| 玩法 | 叩門時會對某些人叫（七成準），可以摸摸牠；可能被畫皮毒死 |
| 主線 | 牠第一次見到掌櫃時也叫了，叫了很久 |

**平常・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body side-front view, centered, medium-sized Chinese village dog, short black fur with a small white patch on the chest, one ear with a torn tip, old hemp rope around the neck, sitting alert, ears up, staring straight at the viewer
```
**平常・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正側面全身，置中，中型中華田園犬，黑色短毛，胸口一小撮白毛，一隻耳朵缺了一角，脖子繫著舊麻繩，警覺地坐著，耳朵豎起，直直盯著觀看者
```
**死去版（不需要，留作參考）・英文／中文**（同一隻狗，局部重繪）
```
英文：the same black dog lying on its side on a wooden floor, eyes closed, a half-eaten rice cake next to its mouth, no blood
中文：同一隻黑狗側躺在木地板上，眼睛閉著，嘴邊有半塊吃剩的米糕，沒有血
```

---

### 21-1. 渡口漁夫 余老篙
- 檔名：`NPC/鎮上NPC/char_yu.jpg`（✅ 已完成）

| 項目 | 內容 |
|---|---|
| 姓名 | 余水根，人稱「余老篙」，五十五歲 |
| 身分 | 在霜渡撐了一輩子船、打了一輩子魚的老漁夫，住在渡口邊的船棚裡 |
| 外貌 | 精瘦黝黑，斗笠蓑衣，褲管捲到膝蓋、赤腳；肩上站著一隻脖子套草環的魚鷹，手握竹篙，腰間掛著魚簍 |
| 個性 | 話少，愛哼走調的漁歌；對河很敬畏：「河裡撈上來的東西，先問是誰家的，再問是什麼。」 |
| 玩法 | 常駐渡口；之後的釣魚系統（教你釣魚、收漁獲換銅錢） |
| 主線（建議，可改） | 他把撈上來、沒人認領的東西都擺在船棚裡，其中有一隻**紅色繡花小鞋**，和釣魚會釣到的那隻一模一樣，是二十年前結冰那年撈到的 |

**英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, knee-up front view, centered, old Chinese river fisherman, 55 years old, lean and sun-darkened, wide conical bamboo hat, straw rain cape over his shoulders, trousers rolled up to the knees, barefoot, a black cormorant perched on his shoulder with a straw ring around its neck, gripping a long bamboo punting pole, a woven fish basket hanging at his waist, deep squint lines, quiet weathered gaze, looking straight at the viewer, Five Dynasties period northern China
```
**中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面膝上構圖，人物置中，年老的河上漁夫，五十五歲，精瘦黝黑，戴寬邊竹斗笠，肩披蓑衣，褲管捲到膝蓋，赤腳，肩上站著一隻脖子套著草環的黑色魚鷹，手握一根長竹篙，腰間掛著竹編魚簍，眼角很深的皺紋，沉靜飽經風霜的眼神，直視觀看者，五代十國北方
```
> - AI 常把魚鷹畫成烏鴉或亂飛的鳥：畫不好就加 `cormorant standing calmly, long hooked beak`，或拿掉魚鷹、改成手提一串魚。
> - 斗笠容易把臉整個遮暗：要看清楚臉就加 `hat tilted back, face clearly visible`。

---

### 22. 鎮上地點背景（✅ 已完成）
已放在 `background/`：`霜渡鎮map.png`（出門時的鎮上地圖）、`市集早上／晚上.png`、`城隍廟早上／晚上.png`、`亂葬崗早上／晚上.png`、`青綠幽影古代縣衙大堂.png`（縣衙只有一張，白天用調亮的版本）、`渡口_早上／晚上.png`。

> 地圖上原本沒畫「渡口」的地名牌，打包時由 `tools/build_town.py` 自動補上（`MAP_PLAQUES`），原圖不用改。

> 早上版用在白天，晚上版用在「黃昏」（行動點剩 3 點以下）。

### 23. 結局插圖（選做，`story/`，16:9）
結算畫面會用這張圖當背景（沒有圖就維持黑底，不影響遊戲）。18 個結局共用 8 張；修羅場・全走了、情殺維持黑底，修羅場・留下一位用她的戀人 CG（§23-2）。
檔名照下表放進 `素材/story/`（.jpg 或 .png 都可以），再跑 `python tools/build_town.py`。全部不畫人臉特寫、不血腥，用場景和物件暗示結局。

| 檔名 | 共用的結局 | 英文 | 中文 |
|---|---|---|---|
| `end_taken` | 屠樓、查封、攻城夜不放火的屠樓 | `an old two-story wooden inn at night in heavy rain, the front doors sealed shut with crossed paper seal strips, behind every lattice window on the second floor stands a dark motionless human silhouette, a single red lantern swinging, empty muddy street, no faces visible` | 大雨的夜裡，一間兩層的老木造客棧，大門被交叉的封條封死，二樓每一扇格子窗後都站著一個不動的黑色人影，一盞紅燈籠在晃，泥濘的空街，看不到臉 |
| `end_burned` | 焚樓 | `an old two-story wooden inn engulfed in roaring fire at night in the rain, sparks rising into the black sky, a hanging signboard burning, wet street reflecting orange flames, no people` | 雨夜裡，一間兩層的老木造客棧陷在熊熊大火中，火星飛上漆黑的天空，招牌正在燃燒，濕街面映著橘紅的火光，沒有人 |
| `end_jail` | 冤獄 | `a dark ancient underground prison cell, damp stone walls, thick wooden bars, a pile of straw and a chained iron shackle on the floor, a single shaft of light from a small high window, at the far end of the corridor beyond the bars a vague figure stands in deep shadow, face not visible` | 陰暗的古代地牢，潮濕的石牆，粗木柵欄，地上一堆稻草和一副鐵鐐，高處小窗透進一道光，柵欄外走廊的盡頭，有個模糊的人影站在深深的陰影裡，看不到臉 |
| `end_dawn` | 守城、歸雁、歸人、修羅場・全都留下 | `back view of a group of people standing together at a river ferry at sunrise, the rain has stopped, a line of wild geese flying overhead, an old two-story inn behind them` | 雨停了的日出渡口，一群人並肩站著的背影，天上飛過一行大雁，身後是一間兩層的老客棧 |
| `end_mask` | 褪皮、無面 | `an empty innkeeper robe lying on the floor behind an inn counter, a thin pale skin-like paper mask resting on top of it, candle burning out, dawn light through the open door, no people, no gore` | 客棧櫃台後的地上攤著一件空的掌櫃衣袍，上面放著一張薄而蒼白、像人皮的紙面具，蠟燭快燒完，黎明的光從敞開的門照進來，沒有人，不血腥 |
| `end_mind` | 失心（心神歸零） | `a small dark inn guest room at dawn, a bronze mirror propped on a table, in the mirror a blurred face that is not quite the viewer, the door of the room locked from inside with a chair, a single burnt-out candle, through the window below the inn's front door stands open in the rain and a figure in a dark blue-green innkeeper robe sits behind the counter, seen from behind, no clear faces` | 黎明時陰暗的小客房，桌上立著一面銅鏡，鏡子裡是一張模糊、不太像自己的臉，房門被椅子從裡面頂住，一根燒盡的蠟燭；窗外樓下，客棧大門在雨中敞開，一個穿深青色掌櫃長袍的人坐在櫃台後，只看得到背影，沒有清楚的臉 |
| `end_result` | 成果 | `a foggy street lined with many identical inns, in every doorway stands the same innkeeper in the same worn dark blue-green robe with the same ring of bronze keys at his waist, every face hidden in lantern shadow, red lanterns, night, eerie` | 霧中街道兩旁是一模一樣的客棧，每一間門口都站著同一個掌櫃：同一件舊的深青色長袍、腰間同一串銅鑰匙，每一張臉都藏在燈籠的陰影裡，紅燈籠，夜晚，詭異 |
| `end_give` | 還皮 | `a fresh grave mound under an old locust tree on a hillside graveyard in the rain, a folded robe, a rusty bronze name tag and an old peach-wood handcart in front of the wooden grave tablet, no people` | 雨中山坡墓地，老槐樹下一座新墳，木牌前擺著摺好的衣袍、一塊生鏽的銅腰牌和一輛舊桃木推車，沒有人 |

> 封條、墓牌上不要讓 AI 寫字。`end_dawn`、`end_mask` 就是原本的 `end_human`、`end_peel`（改了檔名）。其他主線畫面（銅鏡、帳本等）維持不做。

### 23-1. 掌櫃（主角）的外觀規則
掌櫃是穿著伙夫梁長生的皮的畫皮，二十年沒有變老。遊戲裡啞姑畫不出他的臉、顧老刻不出他的臉，所以**任何圖都不拍到掌櫃的眼睛**：只用背影、過肩，或畫面只到鼻子以下。

| 項目 | 內容 |
|---|---|
| 年紀身材 | 三十五歲上下的男人，中等身材、肩膀寬，像做過粗活（梁長生是伙夫，凍死時大約這個年紀） |
| 穿著 | 舊的深青色掌櫃長袍，頭上包素布巾，腰間掛一串銅鑰匙和一把小算盤 |
| 記號 | **手上有凍瘡留下的舊疤**、指節粗大（梁長生是凍死的，身上唯一留下的痕跡）。很多圖只拍到手，靠這個認人 |

有掌櫃入鏡的圖，在個別內容裡加上這段：
- 英文：`an innkeeper man about 35 years old, medium build with the broad shoulders of a laborer, worn dark blue-green innkeeper robe, plain cloth head wrap, a ring of bronze keys and a small abacus hanging at his waist, old frostbite scars and thick knuckles on his hands, his eyes never visible, seen from behind or cropped below the nose`
- 中文：三十五歲上下的掌櫃，中等身材、肩膀寬像做過粗活，穿舊的深青色掌櫃長袍，頭上包素布巾，腰間掛一串銅鑰匙和一把小算盤，手上有凍瘡留下的舊疤、指節粗大；永遠看不到他的眼睛，只拍背影或鼻子以下

負面提示詞再多加：`innkeeper's eyes, innkeeper's full face, front view of the innkeeper`

### 23-2. 戀人好結局 CG（選做，`story/`，16:9）
表白過的戀人在「歸雁」（和戀人一起看第一班船），或「修羅場」最後只留下她的結果裡，結算畫面會換成她的專屬圖；沒有圖就用 §23 的共用圖。
這 5 張是好結局：風格前綴拿掉 `uncanny, unsettling`，改加 `warm, peaceful, quiet happiness`；光線用暖色燈籠或清晨。掌櫃的部分照 §23-1。

| 檔名 | 戀人 | 英文 | 中文 |
|---|---|---|---|
| `end_lover_su` | 蘇姑娘 | `late night in an empty old inn hall lit by a single warm candle, a young woman of 24 with a red plum-blossom huadian mark on her forehead, hair loosened, silk ruqun dress, sitting close beside the innkeeper on a bench with a pipa lute resting in her lap, her cheek leaning on his shoulder, eyes half closed, smiling softly, his scarred hand resting over her hand on the pipa strings, the innkeeper seen from behind, his face not visible` | 深夜空無一人的客棧大廳，只點著一根暖色蠟燭；24 歲的女子額上有紅梅花鈿、頭髮放了下來、穿絲質襦裙，和掌櫃並肩坐在長凳上，琵琶擱在腿上，臉頰靠在他肩頭，眼睛半閉，輕輕笑著；掌櫃帶疤的手覆在她按弦的手上；掌櫃只拍背影，看不到臉 |
| `end_lover_shen` | 沈霜 | `dawn at the gate of an old two-story inn by a river ferry, a tall heroic young woman of 23 with an old scar across her left eyebrow, high ponytail, dark fitted martial clothes with leather bracers, her long sword leaning against the door frame, she is held in the innkeeper's arms with her forehead resting against his chest and her eyes closed, a rare gentle smile, his scarred hands on her back, the innkeeper seen from behind over his shoulder, his face not visible, soft morning mist` | 渡口旁兩層老客棧的大門口，天剛亮；23 歲高挑英氣的女子左眉有舊刀疤、高馬尾、深色勁裝和皮護腕，長劍靠在門框上，她被掌櫃擁在懷裡，額頭抵著他的胸口、閉著眼，難得溫柔地笑著；掌櫃帶疤的手放在她背上；從掌櫃的肩後拍，看不到他的臉，清晨薄霧 |
| `end_lover_yun` | 雲道長 | `daytime at an inn counter covered with yellow talismans, a calm slender Taoist woman of 28 wearing a lotus crown and grey-teal robe, a small cinnabar seal mark on the side of her neck, tying a thin red cord around her own wrist and the innkeeper's wrist together, their fingers interlaced on the counter, she looks up at him with a shy blush, the innkeeper seen from behind, only the back of his head and shoulder visible` | 白天，櫃台上鋪滿黃符；28 歲清瘦冷靜的女道士戴蓮花道冠、穿灰青色道袍，頸側有一枚小小的硃砂印，正把一條細紅繩繞在自己和掌櫃的手腕上綁在一起，兩人的手指在櫃台上交扣，她抬頭看著他，臉紅了；掌櫃只拍背影，看得到後腦和肩膀 |
| `end_lover_yagu` | 啞姑 | `an inn room whose walls are covered with charcoal drawings of many travelers' faces, a mute young woman of 18 in plain grey clothes with hair loosely tied sits on the floor among scattered papers, leaning against the innkeeper's side with her head on his arm, holding his open scarred palm in her lap and slowly writing on it with her fingertip, smiling with her eyes lowered, the innkeeper seen from behind, his face not visible, warm lamplight` | 客棧房間的牆上貼滿了炭筆畫，畫的是各式各樣客人的臉；18 歲穿灰衣、頭髮隨意綁起的啞女坐在滿地畫紙中，靠在掌櫃身側、頭枕著他的手臂，把他攤開的、帶疤的手掌放在自己腿上，用指尖在上面慢慢寫字，低著眼睛笑；掌櫃只拍背影，看不到臉，暖色燈光 |
| `end_lover_ye` | 葉姑娘 | `a doorway of an old inn hung with a new cloth curtain embroidered with flying wild geese, a slender delicate girl of 17 with a white gauze band over her eyes and embroidery needles pinned at her collar, standing on tiptoe with her forehead touching the innkeeper's forehead, both her hands cupping his face, his scarred hands holding her waist, the innkeeper seen from behind over his shoulder so his face is completely hidden by her hands and the angle, soft morning light` | 老客棧的門口掛著一幅新的繡雁布簾；17 歲清秀纖細的少女雙眼蒙著白紗、領口別著繡花針，踮起腳尖，額頭抵著掌櫃的額頭，雙手捧著他的臉；掌櫃帶疤的手扶著她的腰；從掌櫃的肩後拍，他的臉完全被她的手和角度擋住，柔和的晨光 |

> 親密但不露骨：擁抱、靠肩、牽手、額頭相抵，衣著完整。掌櫃一律從背後或肩後拍，臉被角度或戀人的手擋住。
> 啞姑那張：她在掌櫃手心寫的是「我、喜、歡、你」（呼應戀愛事件），不要讓 AI 畫出字。

### 23-3. 修羅場結局（選做，`story/`，16:9）
「修羅場・只留下一位」已經用 §23-2 的戀人 CG；這裡補另外兩種。放進 `素材/story/` 後，`tools/build_town.py` 的 `ENDING_ART` 要加對應（`harem` → `shuraAll`、`shura` → `shuraNone`，並把 `shuraAll` 從 `dawn` 拿掉）。掌櫃的部分照 §23-1。
負面提示詞在共用的之外再加：`innkeeper's eyes, innkeeper's full face, front view of the innkeeper, text, nudity, revealing clothes, kissing`

| 檔名 | 結局 | 風格前綴 | 英文 | 中文 |
|---|---|---|---|---|
| `end_harem` | 修羅場・全都留下（後宮） | 好結局：拿掉 `uncanny, unsettling`，改加 `warm, peaceful, quiet happiness, lighthearted`，光線改成溫暖的日出 | `early morning in an old inn hall after the rain, golden sunlight through the open front door, a long wooden breakfast table, the innkeeper seated in the middle seen from behind, five young women gathered around him: a young woman of 24 with a red plum-blossom huadian mark on her forehead and a silk ruqun dress, a pipa lute on her lap, pouting and tugging his left sleeve; a tall heroic woman of 23 with an old scar across her left eyebrow, high ponytail, dark fitted martial clothes with leather bracers, arms crossed, her long sword leaning on the table, looking away with a reluctant smile; a calm slender Taoist woman of 28 in a lotus crown and grey-teal robe, pouring tea into his cup with a faint knowing smile; a mute girl of 18 in plain grey clothes with hair loosely tied, leaning on his shoulder and sketching him with a piece of charcoal; a slender delicate girl of 17 with a white gauze band over her eyes and embroidery needles pinned at her collar, sitting at his right side gently holding his scarred hand, a crowded, lively, affectionate breakfast scene` | 雨後清晨的老客棧大廳，金色陽光從敞開的大門照進來，一張長木桌擺著早飯，掌櫃坐在正中間（只拍背影），五位年輕女子圍在他身邊：24 歲、額上有紅梅花鈿、穿絲質襦裙的女子，琵琶擱在腿上，嘟著嘴拉他的左袖；23 歲高挑英氣的女子，左眉有舊刀疤、高馬尾、深色勁裝和皮護腕，雙手抱胸，長劍靠在桌邊，別過臉卻忍不住笑；28 歲清瘦冷靜的女道士，戴蓮花道冠、穿灰青色道袍，正替他斟茶，嘴角帶著看穿一切的淺笑；18 歲穿灰衣、頭髮隨意綁起的啞女，靠在他肩上，拿炭筆在紙上畫他；17 歲清秀纖細的少女，雙眼蒙著白紗、領口別著繡花針，坐在他右邊，輕輕握著他帶疤的手；熱鬧、擁擠、充滿感情的早飯場面 |
| `end_shura` | 修羅場・全走了 | 一般前綴，`uncanny, unsettling` 換成 `lonely, melancholy`，光線改成清冷的灰色晨光 | `dawn in an empty old inn hall after a night of rain, the front door wide open onto a misty river ferry where a single boat is pulling away, the innkeeper sitting alone at a long table seen from behind, shoulders slumped, on the table five cups of cold untouched tea, and things left behind: a red plum-blossom hairpin, a snapped pipa string, a single leather bracer, a folded yellow paper talisman, a charcoal sketch turned face down, a white gauze ribbon, benches pushed back at odd angles as if people left in a hurry, no other people` | 下了一夜雨後的黎明，空蕩蕩的老客棧大廳，大門敞開，外面是起霧的渡口，一艘船正在離岸；掌櫃獨自坐在長桌前（只拍背影），肩膀垮著；桌上擺著五杯沒人碰過、已經涼掉的茶，還有大家留下的東西：一支紅梅髮簪、一根斷掉的琵琶弦、一隻皮護腕、一張摺起的黃符、一張翻面朝下的炭筆畫、一條白紗；長凳東倒西歪，像是大家匆匆離開，沒有其他人 |

> 後宮那張畫滿五位比較有味道；實際觸發時可能只有兩到四位留下，介意的話可以只畫兩三位，其他人只露出袖子、背影或道具。
> 兩張都要加上 §23-1 的掌櫃描述（英文、中文各一段）。

---

### 清單（打勾用）
- [x] 鎮上的人：鄒主簿、小七、老溫、孟婆子（放在 `NPC/鎮上NPC/char_<id>.jpg`）
- [x] 渡口漁夫 余老篙（`NPC/鎮上NPC/char_yu.jpg`，§21-1）
- [x] 黑子（`NPC/鎮上NPC/char_heizi.jpg`；死去版不需要，遊戲裡牠死了就不再出現）
- [x] 鎮上地點：鎮上地圖、市集、城隍廟、亂葬崗、渡口（早晚各一）、縣衙

**§17–22 全部完成。**（§23 結局插圖選做、§24–25 過客待產）

---

## 八、v0.8.4 過客（路人臉，男女各一套，重複使用）

> 過客是夜裡來叩門、**只住一晚**的路人，名字、籍貫、來意由遊戲隨機產生，所以圖要**沒有特色的路人臉**：不要有招牌道具、不要有明顯的職業特徵，讓玩家覺得「每個人都可能是他」。
> 跟其他客人一樣要盤查，所以每套都要**真人版、偽人版、手部素材表**。偽人版用真人版局部重繪，構圖完全一樣。
> 風格前綴、負面提示詞照舊。

| 檔名 | 內容 |
|---|---|
| `NPC/char_passer_m/char_passer_m_real.jpg`、`_fake.jpg`、`_finger.jpg` | 男過客 |
| `NPC/char_passer_f/char_passer_f_real.jpg`、`_fake.jpg`、`_finger.jpg` | 女過客 |
| `NPC/char_passer_fy/char_passer_fy_real.jpg`、`_fake.jpg`、`_finger.jpg` | 年輕的女過客（✅ v0.8.5 追加） |

構圖跟其他角色一樣：**16:9 橫圖、白底、人物置中、膝上到全身、正面直視**。

### 24. 男過客
**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, an ordinary Chinese traveler man in his 30s, completely average forgettable face, plain grey-brown hemp robe, straw rain cape over his shoulders, a conical bamboo hat hanging on his back, small cloth bundle tied across his chest, travel-worn muddy boots, tired neutral expression, looking straight at the viewer, Five Dynasties period northern China
```
**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，一個普通的三十多歲旅人男子，平凡到記不住的路人臉，樸素灰褐色麻布長衫，肩披蓑衣，斗笠掛在背後，胸前斜綁一個小布包袱，沾滿泥的舊靴子，疲倦而沒有表情，直視觀看者，五代十國北方
```
**偽人版**（用真人版局部重繪臉，挑 1–2 個破綻）
```
英文：smile slightly too wide with corners of the mouth pulled up unnaturally, eyes unblinking and set slightly too far apart, faint stitched seam along the jaw
中文：嘴角被不自然地往上拉、笑容略寬，眼睛不眨、兩眼距離稍寬，下顎有淡淡的縫線
```
**手部素材表**
```
英文：character sheet of six hands of an ordinary traveler man, back of the hand view, thumb on the left, weathered tanned skin, dirt under the nails, frayed hemp sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration:
1. one extra knuckle on each finger  2. six fingers  3. black or missing fingernails
4. abnormally long fingers  5. stitched seams between the fingers  6. normal hand
中文：普通旅人男子的手部設定表，手背朝上，拇指在左，曬黑粗糙的皮膚，指甲縫有泥，手腕是磨破的麻布袖口，2 排 3 隻，白底墨線插畫：
1. 每根手指多一節指節　2. 六根手指　3. 指甲發黑或脫落
4. 手指異常細長　5. 指縫間有縫線　6. 正常的手
```

### 25. 女過客
**真人版・英文**
```
gritty ink illustration, bold linework, muted earthy colors, plain white background, full body front view, centered, an ordinary Chinese traveler woman in her late 20s, plain average forgettable face, hair tied in a simple low bun with a cloth headscarf, faded dark blue cotton dress and padded vest, small cloth bundle in her arms, muddy hem, tired cautious expression, looking straight at the viewer, Five Dynasties period northern China
```
**真人版・中文**
```
粗線條墨線插畫，低彩度土色調，純白背景，正面全身，人物置中，一個普通的二十多歲旅人女子，平凡到記不住的路人臉，頭髮挽成簡單的低髻、包著布頭巾，褪色深藍棉布衣裙和夾襖，懷裡抱著一個小布包袱，衣襬沾泥，疲倦而謹慎的表情，直視觀看者，五代十國北方
```
**偽人版**
```
英文：smile slightly too wide, one eye slightly higher than the other, skin looks like thin paper stretched over the face, head tilted at a slightly wrong angle
中文：笑容略寬，一隻眼睛比另一隻略高，皮膚像一層薄紙繃在臉上，頭歪的角度有點不對
```
**手部素材表**
```
英文：character sheet of six hands of an ordinary traveler woman, back of the hand view, thumb on the left, slender but work-roughened fingers, chapped knuckles, faded blue cotton sleeve at the wrist, arranged in 2 rows of 3, white background, ink illustration, 1–6 same as above
中文：普通旅人女子的手部設定表，手背朝上，拇指在左，細長但因勞動而粗糙的手指，指節乾裂，手腕是褪色的藍布袖口，2 排 3 隻，白底墨線插畫，1–6 同上
```
> ✅ 三套都已完成並放進遊戲（男、成年女、年輕女）。女過客隨機用成年或年輕的立繪，路引上的年歲會跟著立繪走。

---

## 九、手部素材表重生（加強「多一節指節」和「手指過長」）

> **後續（v0.9.5）**：「多一節指節」AI 很難畫得明顯，已從遊戲的破綻中拿掉，素材表第 1 隻畫什麼都可以（還是要畫 6 隻，切圖程式照位置對應）。顧老、韓九、秦嬸因此不用重生。秀娘、葉姑娘、啞姑、王嫂、兩位女過客、蘇姑娘已改用通用的手（`素材/NPC/char_generic_a/`，第 4 隻用程式把手指拉長）。

v0.9.5 檢查時發現：下面 10 位的「1. 多一節指節」看起來跟正常的手差不多，秀娘、葉姑娘、啞姑的「4. 手指過長」也不明顯，玩家在遊戲裡分辨不出來。老周的「2. 六根手指」原本畫成五根，已用新圖修好。

**為什麼要整張重生**：切圖程式會把 6 隻手用同一個比例放大，「手指過長」要跟同一張表上的正常手比才看得出來，所以 6 隻手要在同一張圖裡、大小一致。

**產圖小提醒**
- 背景要**純白**，不要紙紋或米色（老周的新圖是米色紙紋，要另外洗白才切得出來）。
- 6 隻手不要互相重疊，標號文字放在手的下方、不要壓到手。
- 可以把舊的素材表（`素材/NPC/char_<id>/char_<id>_finger.jpg`）當參考圖一起丟給 AI，膚色和袖口會比較一致。
- 生好後存成 `素材/NPC/char_<id>/new_<id>_finger.jpg` 給我，我來洗背景、切圖、換進遊戲。

### 共用模板

把 `{角色描述}` 換成下表那一行。

**英文**
```
character sheet of six hands of {角色描述}, back of the hand view, fingers pointing up, thumb on the left, all six hands drawn at exactly the same scale and size, arranged in 2 rows of 3 with clear space between them, a small number label under each hand, pure white background, no paper texture, ink illustration with bold outlines:
1. one extra joint on every finger: each finger has four segments instead of three, with an obvious bulging knuckle ring at the extra joint, fingers bend at a wrong extra angle, clearly visible at a glance
2. exactly six fingers: one thumb plus five fingers, all clearly separated and countable
3. blackened rotten fingernails, two nails torn off showing raw flesh
4. abnormally long thin fingers: each finger almost twice normal length, the middle finger longer than the back of the hand, spider-like, while the palm stays normal size
5. stitched seams between the fingers: dark crude cross stitches along the webbing between every finger
6. a completely normal hand: normal proportions, five fingers, three segments per finger
```

**中文**
```
{角色描述}的手部設定表，手背朝上，手指朝上，拇指在左，六隻手的大小和比例完全一致，排成 2 排、每排 3 隻、彼此留空隙，每隻手下方有小小的編號，純白背景，不要紙紋，粗輪廓墨線插畫：
1. 每根手指多一節：每根手指有四節而不是三節，多出來的關節有明顯鼓起的指節，手指在多出的地方彎出奇怪的角度，一眼就看得出來
2. 剛好六根手指：一根拇指加五根手指，每根分開、數得清楚
3. 指甲發黑腐爛，其中兩片指甲剝落、露出血肉
4. 手指異常細長：每根手指幾乎是正常的兩倍長，中指比手背還長，像蜘蛛腳，手掌維持正常大小
5. 指縫間有縫線：每個指縫都有粗糙的深色交叉縫線
6. 完全正常的手：比例正常，五根手指，每根三節
```

### 各角色的 {角色描述}

| 角色 | 要加強 | 英文 | 中文 |
|---|---|---|---|
| 秀娘 `mother` | 1、4 | `a thin young peasant mother, sallow skin, chapped knuckles, worn brown cotton sleeve at the wrist` | 消瘦的年輕農婦，面黃的膚色，指節乾裂，手腕是磨舊的褐色棉布袖口 |
| 葉姑娘 `ye` | 1、4 | `a young blind embroiderer, slender delicate pale fingers, tiny needle pricks on the fingertips, plain pale sleeve at the wrist` | 年輕的盲眼繡娘，纖細白皙的手指，指尖有細小的針孔，手腕是素色淺布袖口 |
| 啞姑 `yagu` | 1、4 | `a young mute girl who draws with charcoal, slender pale fingers, charcoal smudges on the fingertips, plain grey sleeve at the wrist` | 用炭筆畫畫的年輕啞女，纖細白皙的手指，指尖沾著炭灰，手腕是樸素的灰布袖口 |
| 王嫂 `wang` | 1 | `a hardworking village woman in her thirties, rough fingers, short nails, plain hemp sleeve at the wrist` | 三十多歲勤勞的村婦，粗糙的手指，短指甲，手腕是樸素的麻布袖口 |
| 女過客 `passer_f` | 1 | `an ordinary traveler woman, slender but work-roughened fingers, chapped knuckles, faded blue cotton sleeve at the wrist` | 普通的旅人女子，細長但因勞動而粗糙的手指，指節乾裂，手腕是褪色的藍布袖口 |
| 年輕女過客 `passer_fy` | 1 | `a young traveler girl, slender fingers, chapped knuckles, faded blue cotton sleeve at the wrist` | 年輕的旅人少女，細長的手指，指節乾裂，手腕是褪色的藍布袖口 |
| 蘇姑娘 `su` | 1 | `a young female pipa musician, slender pale fingers, small calluses on the fingertips from plucking strings, dark silk sleeve at the wrist` | 年輕的琵琶樂伎，纖細白皙的手指，指尖有彈弦磨出的小繭，手腕是深色絲質袖口 |
| 顧老 `gu` | 1 | `a very old wood carver, thin wrinkled skin, swollen knuckles, small healed knife cuts, wood dust in the creases` | 年邁的木雕匠，又薄又皺的皮膚，指節腫大，有癒合的小刀傷，皺紋裡有木屑 |
| 韓九 `han` | 1 | `a county constable in his thirties, strong callused fingers, a healed scar across the back of the hand, black official sleeve at the wrist` | 三十多歲的縣衙捕快，有力而長繭的手指，手背有一道舊疤，手腕是黑色公服袖口 |
| 秦嬸 `qin` | 1 | `a stout cook woman in her fifties, thick strong fingers, small burn scars and knife nicks, flour on the skin, dark sleeve at the wrist` | 五十多歲的壯實廚娘，粗壯有力的手指，有小燙疤和刀痕，皮膚沾著麵粉，手腕是深色袖口 |

> 「破綻要細微」是指臉；手的破綻是玩家要「看手」才找得到的線索，所以要畫到**仔細看一定看得出來**。

---

## 十、鎮上打工小遊戲（素材表＋背景）

小遊戲的測試版放在 `小遊戲/`。現在的物件都是程式畫的，可以玩，但比較陽春；有圖之後換上去。

**產圖小提醒**（跟手部素材表一樣）
- 素材表：背景要**純白**，物件**互不重疊、間隔平均**，不要有文字標號。我會用切手的那套程式切開、去背。
- 背景圖：16:9（1280×720 以上），風格前綴、負面提示詞照舊，跟鎮上地點背景同一套。
- 生好後存到 `素材/小遊戲/<遊戲>/`，檔名照下表。
- 物件上的顏色會保留一部分：銅錢要偏黃、紙錢要偏白、鬼火類的光我用程式畫，不用生。

### 素材表共用模板

**英文**（`{N}`＝幾個、`{排法}`＝例如 `2 rows of 4`、`{物件}`＝下表）
```
realistic photograph, Five Dynasties period northern China, 10th century, studio product photo of {N} separate objects arranged in {排法}, each object isolated and evenly spaced, pure white background, soft even light, clear outline, sharp focus, no overlap, {物件}
```
**中文**
```
寫實照片，中國五代十國時期，十世紀，{N} 個獨立物件的棚拍商品照，排成{排法}，每個物件分開、間隔平均，純白背景，柔和均勻光線，輪廓清楚，對焦清晰，互不重疊，{物件}
```
**負面提示詞**：共用的那串，再加 `overlapping objects, cropped objects, background scene, table, hands holding objects, people, text, numbers, labels`

### 清單（★ 先做；其他的程式畫的已經能用，有空再補）

| 遊戲 | 檔名 | 類型 | 英文 `{物件}`／內容 | 中文 |
|---|---|---|---|---|
| ✅ 渡口釣魚 | `fish_bg.jpg`（已完成：`素材/background/釣魚_早上.png`、`釣魚_晚上.png`） | 背景 16:9 | night river seen from an old wooden pier, black still water with raindrop ripples, a bamboo fishing rod reaching into the frame from the bottom, distant ferry lanterns reflected on the water, mist | 從老木碼頭往下看的夜晚河面，漆黑平靜的河水，雨點漣漪，一根竹釣竿從畫面下方伸出，遠處渡口燈籠倒映在水面，霧氣 |
| ★ 渡口釣魚 | `fish_sheet.png`＋`fish_hand.png` | 素材表（**像素風**） | 背景是像素風，這兩張不要用上面的寫實模板，改用下方「釣獲素材（像素風）」的提示詞 | 同左 |
| ★ 疊疊樂堆貨 | `stack_bg.jpg` | 背景 16:9 | side view of a rainy ferry dock at dusk, wooden jetty along the bottom, a moored cargo boat, wide empty dark sky in the upper two thirds | 雨中黃昏的渡口側面，畫面下緣是木棧橋，一艘停泊的貨船，上方三分之二是空曠的暗色天空 |
| ★ 疊疊樂堆貨 | `stack_sheet.jpg` | 素材表 2×3 | `straight side view, flat bottoms: a wooden cargo crate, a hemp rice sack, a sealed clay wine jar, a bundle of charcoal tied with rope, a salt sack, a rattan chest` | 正側面、底部平整：一個木貨箱、一袋麻布米袋、一個封口陶酒罈、一捆麻繩綁的木炭、一袋鹽包、一個藤箱 |
| 渡口接錢 | `coin_sheet.jpg` | 素材表 1×4 | `front view: one ancient Chinese bronze coin with a square hole, one sheet of yellow joss paper money with a red stamped seal, one silver ingot (yuanbao), an open cloth money pouch with a red drawstring` | 正面：一枚方孔青銅古錢、一張蓋紅印的黃色紙錢、一錠銀元寶、一個紅繩束口的布錢袋（袋口打開） |
| 夜市猜碗 | `bowl_sheet.jpg` | 素材表 1×2 | `side view: a coarse grey-green ceramic tea bowl turned upside down; the same bowl upright` | 側面：一只倒扣的灰青色粗瓷茶碗；同一只碗正放 |
| 夜市猜碗 | `bowl_bg.jpg` | 背景 16:9 | top-down view of an old wooden gambling table at a night market, a single oil lamp at the edge, worn wood grain, empty center | 俯瞰夜市的老木頭賭桌，桌邊一盞油燈，磨舊的木紋，桌面中央空著 |
| 亂葬崗鬼火 | `grave_sheet.jpg` | 素材表 1×4 | `front view: three different small grave mounds each with a weathered wooden grave marker, one lit red paper lantern on a short pole` | 正面：三座不同的小墳堆，各插一塊風化的木牌；一盞點亮的紅紙燈籠（短竿） |
| 藥櫃三消（還沒決定做） | `herb_sheet.jpg` | 素材表 2×4 | `top-down view, each on its own small square of paper: ginseng root, sliced angelica root, goji berries, licorice slices, cinnabar lump, mugwort bundle, peach wood twig, realgar crystals` | 俯視，每樣放在一小張方紙上：人參、當歸片、枸杞、甘草片、硃砂塊、艾草束、桃木枝、雄黃 |


### 釣獲素材（像素風，配合 `釣魚_早上／晚上`）

魚一律頭朝左；素材表 1600px 寬以上；純白背景、互不重疊、不要文字。生好放 `素材/小遊戲/渡口釣魚/`。

**`fish_sheet.png`（2×4）**
```
pixel art sprite sheet, 16-bit style matching a Chinese riverside town scene, 8 separate objects arranged in 2 rows of 4, each object isolated and evenly spaced, pure white background, side view, clear dark outline, no overlap, no text:
row 1: a carp, a catfish with long whiskers, a slim brown eel curled in an S shape, a small silver crucian carp
row 2: a worn straw sandal, a string of rusty green copper coins with square holes, a soggy stack of yellow joss paper with red stamps, a small red embroidered shoe
```
```
像素風素材表，16-bit 風格，配合中國河邊小鎮場景，8 個獨立物件排成上下兩排各 4 個，每個物件分開、間隔平均，純白背景，側面，清楚的深色輪廓，互不重疊，不要文字：
上排：一條鯉魚、一條長鬚鯰魚、一條彎成 S 形的褐色鱔魚、一條小銀色鯽魚
下排：一隻破草鞋、一串生綠鏽的方孔銅錢、一疊泡濕的蓋紅印黃紙錢、一隻紅色繡花小鞋
```

**`fish_hand.png`（單張）**
```
pixel art sprite, 16-bit style, a single pale swollen human hand hanging upside down from a fishing hook caught on its index finger, fingers curled, wet, grey-blue skin, torn dark sleeve at the wrist, no blood, isolated on pure white background, clear dark outline
```
```
像素風素材，16-bit 風格，一隻蒼白浮腫的人手，食指勾在魚鉤上、整隻手倒吊著，手指微彎，濕的，灰青色皮膚，手腕處是破爛的深色袖口，無血，純白背景，清楚的深色輪廓
```
