# Art Master Prompts — единая библия промптов арт-ассетов

> **Решения пользователя:** (1) Рита Реагентова внешне — архетип Алисы Селезнёвой из
> «Гостьи из будущего» (тёмное каштановое каре, тонкий ярко-красный ободок,
> серо-зелёные глаза, белая школьная блузка; академические аксессуары сохранены);
> (2) протагонист — только мальчик, Сыроежкин-архетип; выбор «мальчик/девочка» снят;
> (3) действующие лица (Герой, Рита, кот, Магистр, Параграф, Беспорядок — форма
> наизнанку, Гаврила) — по закону «форма Академии + одна химическая деталь-герб +
> один свет» (свет задаёт ЯДРО каждого промпта); (3а) боссы, элементали и живые
> приборы (Буря, Пустотный элементаль, Хаос — сломанная форма, Периодик — живой
> прибор Академии из мрамора и латуни Зала элементов, голем, страж, туман, Весы) —
> существо строится из материалов и «химии» своего региона по закону «босс = то,
> что пошло не так в химии региона»; школьная форма к ним не применяется;
> (4) железное правило: НИ ОДНОЙ буквы/цифры на артах — все надписи кладёт
> движок кодом поверх пустых гравировок/ярлыков.

Мастер-документ: здесь собраны ядро стиля, негатив, все промпты (фоны, герои, боссы,
UI-кит, иконки, плитки, титул, декор) и полный манифест файлов. Правило одного
источника правды: `08-art-audio-assets.md` §6 — только указатель на этот файл.

## §0. Ядро стиля (не менять ни на слово, приставлять к каждому промпту)

```text
Painterly children's storybook illustration, warm amber lantern glow against deep teal night, hand-painted oil texture with visible brushwork, soft rounded shapes, 2.5D storybook diorama feel, alchemical academy wonder: aged brass, blown glass, dust motes in light beams, cozy scholarly magic, friendly and safe for a child, master quality storybook art. Color palette strictly: warm amber #ffb347, parchment cream #f6e9cf, deep teal #041318 to #2f7f83, aged brass #c08a3e.
```

**НЕГАТИВ (добавлять во все генерации):**

```text
text, letters, numbers, words, captions, watermark, signature, logo, photorealism, 3d render, plastic, pixel art, flat vector, neon, harsh outlines, anime, robots, scary, gore, cluttered composition, oversaturated, blurry, cropped subjects, deformed faces, extra fingers
```

## §1. Правила серии

1. Ядро (§0) — без изменений в каждом промпте.
2. Серия ×4 → лучший вариант = reference-image для остальных файлов группы.
3. PNG с альфой для всего, кроме фонов и обложки.
4. Размеры: фоны 1600×900, портреты 512, боссы 1024, иконки 512 (даунскейл 256),
   плитки 512.
5. Эмоции — модификатором к промпту персонажа (модификаторы полного сета):
   - `curious` = `same character, bright curious eyes, eyebrows raised`;
   - `happy` = `same character, joyful grin, sparkling eyes`;
   - `surprised` = `same character, wide sparkling eyes, open-mouth delight`;
   - `skeptic` = `same character, one eyebrow raised, slight knowing smirk`;
   - `comic-scared` = `same character, huge wide eyes, small open mouth, hair standing on end`;
   - `thoughtful` = `same character, eyes looking up, chin resting on hand`.

## §2. Мир — 7 фонов

Ядро + добавка. Размер 1600×900, PNG (sRGB), без текста и UI.

1. **Ворота (`gate`):** `Alchemical academy on a hill at night: crooked towers with warm amber windows, a giant slightly-open brass gate, a winding path, a loaded cart with glass jars, a full moon, drifting dust motes in lantern beams.`
2. **Зал элементов (`hall`):** `Marble hall with a giant living periodic-table wall of golden-framed cells, some softly glowing amber, statues of elements holding glowing orbs, cool moonlight from above, warm lamps below.`
3. **Полигон (`polygon`):** `Rusty testing ground at dusk: huge gears, a tower of giant balance scales, storm clouds with amber lightning flashes, scattered brass weights.`
4. **Кузницы (`forges`):** `Mountain forge hall: bellows breathing, orange fire glows, glass spheres hanging like moons, soot marks on brass pipes.`
5. **Копи (`mines`):** `Crystal mines: turquoise water pools, glowing hydrogen lanterns on posts, salt crystal walls sparkling, an echoing corridor.`
6. **Затонувший храм (`temple`):** `Flooded temple hall: half-sunken columns, sun rays through water, drifting algae, ancient frescoes of flasks, small fish everywhere.`
7. **Чертог Весов (`scales`):** `Cosmic chamber with a parchment-colored sky full of stars, giant golden balance scales floating in the center, codex pages wheeling around like birds.`

## §3. Герои — 8 портретов (512×512, PNG alpha)

Минимум по фактическим эмоциям канона — 14 картинок: `rita`×3 (`neutral`, `curious`,
`happy`), `cat`×3, `master`×2 (`neutral`, `happy`), `disorder`×2 (`neutral`,
`curious`), `hero`/`paragraph`/`periodic`/`gavrila`×1 (`neutral`). Опционально +34
до полного сета 8 персонажей × 6 эмоций = 48. Эмоции — модификаторами из §1.

1. **Герой (`hero`):** `Portrait of a soviet schoolboy of about 13 in the spirit of a kind 1980s coming-of-age film: tousled chestnut forelock sticking up, freckles, snub nose, cheeky warm grin, dark teal academy jacket with brass buttons, white shirt collar popping out, a small glowing water-drop brooch on the collar, canvas backpack with test tubes peeking out.`
2. **Рита (`rita`), НОВЫЙ канон — Алиса-архетип:** `Portrait of a brave soviet schoolgirl of about 13: dark chestnut bob haircut with a thin bright-red headband, large grey-green eyes, open clever face with a stubborn little smile, white school blouse, round glasses pushed up onto the headband, green laboratory apron with a litmus test-strip pattern on the hem, yellow rubber gloves, holding a glass jar with murky green liquid.`
3. **Кот Лакмус (`cat`):** `Portrait of a plump philosophical cream cat with darker tabby stripes like blotting paper, tail held up like a chimney, half-closed amber eyes with a knowing smirk, a deep-blue collar with a small glass bead glowing teal like a tiny lamp, sitting like a loaf.`
4. **Магистр (`master`):** `Portrait of a tall kindly absent-minded headmaster: wild grey tousled hair, thick raised eyebrows, round glasses pushed up on his forehead, midnight-blue bell-shaped robe with small brass weight-buttons, a long brass ruler staff, ink-stained fingers.`
5. **Беспорядок (`disorder`):** `Portrait of a charming schemer: neat dark stubble, sly warm grin, wearing his academy robe inside-out with a bright violet jacket over it, brass buttons fastened crookedly, pockets overflowing with blank paper tags on strings, chalk behind his ear.`
6. **Параграф (`paragraph`):** `Portrait of a living scroll: a parchment scroll with thin arms, glasses perched low, a beard made of colorful bookmark ribbons, ink-stained fingers, a red ribbon seal with an abstract ink-blob emblem, a thin amber academy scarf with a brass clip around his scroll body.`
7. **Периодик (`periodic`):** `Portrait of a living periodic table: a marble slab on short brass legs, kind ember eyes, a grid of golden cell frames — some glowing warm amber, others empty and waiting, tiny sparks of a soft hum.`
8. **Гаврила-повар (`gavrila`):** `Portrait of a good-natured plump academy cook: white chef hat, ginger mustache, rosy nose, apron with a soup stain shaped like three round water-molecule blotches, a big wooden spoon held like a scepter.`

## §4. Боссы — 7 боссов + 2 кадра превращений (1024×1024, PNG alpha)

Закон: «босс = то, что пошло не так в химии региона».

1. **Буря в колбе (`foam`):** `A giant laboratory flask in a hand-forged brass stand: inside it a living miniature storm — foaming teal waves, tiny amber lightning bolts, drifting foam clouds, the moonlit academy gate reflected in the foam, glass fogged from inside, night shelves in soft bokeh.`
2. **Пустотный элементаль (`void`):** `A marble periodic-table slab on short brass legs: most golden cell frames are empty HOLES with starry void showing through, two hollow frame-shaped eyes look sad, a few borrowed cells hold softly glowing abstract medallion-shapes, faint night-blue glow inside.`
   - **Кадр победы (`void_filled`):** `same creature, all cells softly glowing warm amber, ember eyes bright, standing proud — transformed into a living periodic table.`
3. **Хаос (`chaos`):** `A boy-shaped silhouette about 13 assembled WRONG like a rushed collage: hovering pieces of brass equation-tiles with abstract unreadable glyph shapes, rusty gears and mercury drops slightly out of place, a smudged horizontal smudge where the face should be, torn remnants of a dark teal academy jacket fluttering on the silhouette, storm ground behind.`
   - **Кадр победы (`chaos_fixed`):** `same boy-shape now assembled neatly, calm and softly glowing.`
4. **Пепельный голем (`ash`):** `A big shaggy giant of soot and ash: round grumpy-huggable body, glowing coal eyes with orange sparks, deep chest cracks revealing a warm ember heart glowing through, soot drizzling from its shoulders like dark snow, forge-light from below.`
5. **Соляной страж (`salt`):** `A tall guardian of translucent salt crystals stacked like filing pages: brass joints and rivets, faceted crystal eyes, a thick folder under one arm, a brass seal-stamp with an abstract cubic emblem, faint blue glow inside the crystals, echoing mine corridor behind.`
6. **Кислотный туман (`fog`):** `A huge translucent spirit over a dark lake: a faceless silhouette of violet-red acid mist with drifting streaks, deep inside its chest one warm amber ember-core glows like a heart, small fish below blowing little bubbles, moonlight on water.`
7. **Разрыв Равновесия (`balance`):** `A colossal living balance scale in a parchment sky: the brass beam curves like a sleeping dragon's spine, two kind ink-drop eyes on the beam, the left pan glows warm amber, the right pan glows deep teal, codex pages wheeling around like a flock of birds.`

## §5. UI-кит — 10 элементов

Шаблон: `Alchemical academy interface element, 2.5D, softly worn brass and parchment, isolated on transparent background` + предмет.

1. **primary-кнопка (`button-primary`, 512×160):** `rounded button: warm amber glass dome over aged brass base, engraved flame-line ornaments, soft glow edge`.
2. **ghost-кнопка (`button-ghost`):** `thin brass-line rounded frame, barely-there parchment tint`.
3. **чип (`chip`, 256×96):** `small oval parchment tag, thin brass rim`.
4. **панель (`panel`, 1024×1024):** `large parchment page, curled corners, brass corner brackets, faint watercolor stains, empty center`.
5. **шкала босса (`meter`, 512×128):** `horizontal glass tube, brass end-caps, abstract tick marks (no numbers), soft teal liquid`.
6. **рамка хотспота (`hotspot-frame`, 512×512):** `circular magnifying-glass rim of aged brass, faint amber glint, empty glass`.
7. **звезда (`star`, 256×256):** `five-pointed alchemical spark-star, warm amber, tiny trailing sparks`.
8. **звезда пустая (`star-empty`):** `same star as faint brass outline only`.
9. **тост (`toast`, 512×256):** `small unrolled parchment note, brass ends, empty`.
10. **разделитель (`divider`, 512×32):** `thin brass rule with a tiny flame ornament at each end`.

## §6. Иконки — 32 (16 функциональных + 16 химических)

Шаблон: `Single alchemical game icon, 2.5D hand-painted aged brass and glass, softly glowing, isolated on transparent background, centered`. Размер 512, даунскейл до 256.

**Функциональные (16):**

| Имя | Предмет |
|---|---|
| `map` | свиток с компасом |
| `codex` | книга с латунным замком |
| `party` | три жетона-силуэта |
| `spark` | лабораторная искра |
| `sound-on` | маленький колокол |
| `sound-off` | колокол с трещинкой |
| `music` | колокольчик с волной звука |
| `save` | чернильница с пером |
| `next` | латунная стрелка-компас |
| `back` | та же стрелка зеркально |
| `offline` | спящая лампа |
| `update` | латунная стрелка-круговращение |
| `install` | аламбик со звездой |
| `close` | две скрещённые латунные линейки |
| `reset` | стеклянные песочные часы |
| `help` | маленький фонарь |

**Химические (16):**

| Имя | Предмет |
|---|---|
| `flask` | колба Эрленмейера |
| `test-tube` | пробирка с пробкой |
| `burner` | спиртовка с пламенем |
| `funnel-filter` | воронка с фильтровальной бумагой |
| `scales` | весы-чашки |
| `drop` | крупная капля с бликом |
| `bubbles` | три пузырька |
| `steam` | волна пара |
| `molecule` | шарики со связями |
| `crystal` | кристалл |
| `splint` | тлеющая лучинка с угольком |
| `litmus-red` | лакмус-полоска красная |
| `litmus-blue` | лакмус-полоска синяя |
| `litmus-violet` | лакмус-полоска фиолетовая |
| `alembic` | перегонный куб |
| `tag` | пустая бирка-ярлык на верёвочке |

Три лакмус-полоски — три ОТДЕЛЬНЫЕ иконки.

## §7. Плитки элементов — 14 (512×512, PNG alpha)

Шаблон: `A single square alchemical element tile, 2.5D: aged parchment plate in a hand-hammered brass frame with four rivets, a softly glowing EMPTY engraving area in the center (no symbols), tiny corner doodles of [ВИНЬЕТКА], soft inner shadow, centered`.

| Элемент | Файл | Виньетка |
|---|---|---|
| H | `element_h.png` | мыльный пузырь |
| O | `element_o.png` | маленькое пламя |
| C | `element_c.png` | блестящий уголёк |
| N | `element_n.png` | облачко тумана |
| Na | `element_na.png` | кристаллик соли |
| Mg | `element_mg.png` | яркая искра |
| Al | `element_al.png` | серебристый слиток |
| S | `element_s.png` | жёлтый порошок |
| Cl | `element_cl.png` | зелёная колбочка с газом |
| K | `element_k.png` | фиолетовое пламя |
| Ca | `element_ca.png` | белый камешек |
| Fe | `element_fe.png` | ржавый гвоздь |
| Cu | `element_cu.png` | медная монетка |
| Zn | `element_zn.png` | серо-синяя пластина |

Буквы элементов движок кладёт КОДОМ поверх пустой гравировки.

## §8. Титул + иконка приложения

- **Обложка (`cover`, 1600×900):** `Wide title-screen hero art: an alchemical academy on a cliff at night — crooked towers with glowing amber windows, a giant brass gate slightly open, a winding path, a small boy with a backpack and a ginger cat with a glowing teal collar walking toward the gate, full moon, floating codex pages, generous empty sky in the upper third for a title.`
- **Иконка приложения (`icon-1024`, 1024×1024, маскируемая):** `App icon: an alchemical alembic still in aged brass with one warm amber spark rising inside, on a deep teal-night rounded-square field, no text, centered, generous safe margins.`

## §9. Декор — 9

| Имя | Описание | Размер |
|---|---|---|
| `spark-1` | одиночная искра | 128×128 |
| `spark-3` | тройная вспышка | 128×128 |
| `spark-comet` | искра-комета | 128×128 |
| `smoke` | мягкий сизый клуб | 512×512 |
| `dust-rays` | тёплые пылинки в луче, оверлей | 1600×900 |
| `parchment-tile` | бесшовный пергамент | 512×512 |
| `ink-splat` | чернильная клякса | 256×256 |
| `codex-corner` | латунная виноградная лоза с каплей | 512×512 |
| `keeper-seal` | круглая латунная печать с мини-весами на красной ленте; место вокруг пустое — текст кодом | 512×512 |

## §10. Манифест файлов (обязательные — 97 + 34 опциональных)

Корень ассетов — `game/assets/`. Все PNG; альфа для всего, кроме фонов и обложки.

| Группа | Кол-во | Имена | Размер | Альфа |
|---|---|---|---|---|
| Фоны | 7 | `backgrounds/{gate,hall,polygon,forges,mines,temple,scales}.png` | 1600×900 | нет |
| Портреты (минимум) | 14 | `portraits/{rita,cat}×{neutral,curious,happy}`, `master×{neutral,happy}`, `disorder×{neutral,curious}`, `hero,paragraph,periodic,gavrila×neutral` | 512×512 | да |
| Боссы | 9 | `bosses/{foam,void,chaos,ash,salt,fog,balance}.png`, `bosses/void_filled.png`, `bosses/chaos_fixed.png` | 1024×1024 | да |
| UI-кит | 10 | `ui/{button-primary,button-ghost,chip,panel,meter,hotspot-frame,star,star-empty,toast,divider}.png` | по §5 (512/256/1024) | да (кроме `dust-rays`) |
| Иконки | 32 | `icons/` — 16 функциональных (`map,codex,party,spark,sound-on,sound-off,music,save,next,back,offline,update,install,close,reset,help`) + 16 химических (`flask,test-tube,burner,funnel-filter,scales,drop,bubbles,steam,molecule,crystal,splint,litmus-red,litmus-blue,litmus-violet,alembic,tag`) | 512 (даунскейл 256) | да |
| Плитки | 14 | `tiles/element_{h,o,c,n,na,mg,al,s,cl,k,ca,fe,cu,zn}.png` | 512×512 | да |
| Титул + иконка | 2 | `title/cover.png`; `app/icon-1024.png` (маскируемая) | 1600×900; 1024×1024 | нет; — |
| Декор | 9 | `decor/{spark-1,spark-3,spark-comet,smoke,dust-rays,parchment-tile,ink-splat,codex-corner,keeper-seal}.png` | 128/512/256/1600×900 (по §9) | да (кроме `dust-rays`) |

**ИТОГО обязательных:** 7 + 14 + 9 + 10 + 32 + 14 + 2 + 9 = **97 файлов**.
**Опционально:** +34 портрета до полного сета 8 персонажей × 6 эмоций = 48.

### Соответствие region-id движка → файлы фонов

| `act.region` / контекст | Файл |
|---|---|
| `academy_gate` | `backgrounds/gate.png` |
| `hall` (Акт I) | `backgrounds/hall.png` |
| `polygon` (Акт II) | `backgrounds/polygon.png` |
| `forges` (Акт III) | `backgrounds/forges.png` |
| `mines` (Акт IV) | `backgrounds/mines.png` |
| `temple` (Акт V) | `backgrounds/temple.png` |
| финал, region `hall` | `backgrounds/scales.png` (маппинг при подключении артов) |

## §11. Как генерить

1. Ядро (§0) + добавка из нужной секции + негатив (§0).
2. Серия ×4 → выбираем лучший вариант.
3. Лучший = reference-image для остальных файлов группы.
4. Сохранить PNG в `game/assets/...` по имени из манифеста (§10).
5. Проверки: нет букв/цифр; чистые края; палитра та же (amber #ffb347, cream
   #f6e9cf, teal #041318–#2f7f83, brass #c08a3e).
6. Буквы элементов на плитках — только кодом движка поверх пустой гравировки.
