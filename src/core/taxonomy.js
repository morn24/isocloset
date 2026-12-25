// 옷 분류표. prompts는 AI 모델이 사진과 비교하는 영어 설명이다.
// prompts를 바꾸면 `npm run labels`로 src/data/label-embeddings.json을 다시 만들어야 한다.

export const SLOTS = [
  { id: 'onepiece', name: '한벌옷' },
  { id: 'top', name: '상의' },
  { id: 'bottom', name: '하의' },
  { id: 'outer', name: '겉옷' },
  { id: 'head', name: '모자' },
  { id: 'feet', name: '양말' },
  { id: 'shoes', name: '신발' },
  { id: 'acc', name: '소품' },
];

// warmth: 0(한여름) ~ 4(한겨울)
export const TYPES = [
  { id: 'tshirt', name: '반팔티', slot: 'top', warmth: 1, prompts: ['a short sleeve t-shirt', 'a kids short sleeve tee'] },
  { id: 'longsleeve', name: '긴팔티', slot: 'top', warmth: 2, prompts: ['a long sleeve t-shirt', 'a kids long sleeve top'] },
  { id: 'sleeveless', name: '민소매', slot: 'top', warmth: 0, prompts: ['a sleeveless tank top', 'a kids sleeveless undershirt'] },
  { id: 'shirt', name: '셔츠·블라우스', slot: 'top', warmth: 2, prompts: ['a button-up collared shirt', 'a kids blouse'] },
  { id: 'sweatshirt', name: '맨투맨·후드', slot: 'top', warmth: 3, prompts: ['a sweatshirt', 'a kids hoodie'] },
  { id: 'sweater', name: '니트', slot: 'top', warmth: 3, prompts: ['a knitted pullover sweater', 'a kids knit jumper'] },
  { id: 'bodysuit', name: '바디수트', slot: 'top', warmth: 1, prompts: ['an infant onesie bodysuit with snap crotch', 'a baby bodysuit vest with bare leg openings'] },
  { id: 'romper', name: '우주복·롬퍼', slot: 'onepiece', warmth: 2, prompts: ['baby footed pajamas one-piece', 'a baby sleepsuit coverall with trouser legs', 'a baby jumpsuit', 'a short-legged baby romper playsuit'] },
  { id: 'dress', name: '원피스', slot: 'onepiece', warmth: 2, prompts: ['a girls dress', 'a baby dress with a skirt', 'a long t-shirt dress nightgown'] },
  { id: 'overalls', name: '멜빵옷', slot: 'onepiece', warmth: 2, prompts: ['dungarees bib overalls with shoulder straps', 'kids denim overalls'] },
  { id: 'pants', name: '긴바지', slot: 'bottom', warmth: 2, prompts: ['a pair of long pants', 'kids trousers', 'kids jeans', 'baby pajama bottoms', 'baby pants with elastic waist'] },
  { id: 'leggings', name: '레깅스', slot: 'bottom', warmth: 2, prompts: ['a pair of tight leggings', 'baby leggings', 'baby footed pants'] },
  { id: 'shorts', name: '반바지', slot: 'bottom', warmth: 0, prompts: ['a pair of shorts', 'kids short pants above the knee', 'girls summer shorts with elastic waist'] },
  { id: 'bloomers', name: '블루머', slot: 'bottom', warmth: 1, prompts: ['a ruffled baby diaper cover'] },
  { id: 'skirt', name: '치마', slot: 'bottom', warmth: 1, prompts: ['a skirt', 'a girls tutu skirt'] },
  { id: 'cardigan', name: '가디건', slot: 'outer', warmth: 2, prompts: ['a knitted cardigan with buttons open front', 'a baby cardigan'] },
  { id: 'jacket', name: '자켓·점퍼', slot: 'outer', warmth: 3, prompts: ['a zip-up jacket', 'a kids coat', 'a kids windbreaker'] },
  { id: 'padding', name: '패딩', slot: 'outer', warmth: 4, prompts: ['a puffer down jacket', 'a quilted padded baby snowsuit'] },
  { id: 'vest', name: '조끼', slot: 'outer', warmth: 2, prompts: ['a sleeveless vest waistcoat', 'a padded gilet'] },
  { id: 'hat', name: '모자', slot: 'head', warmth: 1, prompts: ['a baby sun hat with brim', 'a baseball cap', 'a baby bonnet'] },
  { id: 'beanie', name: '비니·털모자', slot: 'head', warmth: 4, prompts: ['a knitted beanie hat', 'a baby cotton beanie cap without brim', 'a warm winter hat with ear flaps'] },
  { id: 'headband', name: '헤어밴드', slot: 'head', warmth: 1, prompts: ['a baby headband with a bow', 'hair clips'] },
  { id: 'socks', name: '양말', slot: 'feet', warmth: 2, prompts: ['a pair of socks', 'baby socks'] },
  { id: 'tights', name: '타이츠', slot: 'feet', warmth: 3, prompts: ['baby tights stockings with feet'] },
  { id: 'shoes', name: '신발', slot: 'shoes', warmth: 2, prompts: ['a pair of shoes', 'kids sneakers', 'baby booties slippers', 'girls velcro shoes'] },
  { id: 'sandals', name: '샌들', slot: 'shoes', warmth: 0, prompts: ['open toe kids sandals with straps', 'kids flip flops'] },
  { id: 'boots', name: '부츠', slot: 'shoes', warmth: 4, prompts: ['a pair of winter boots', 'kids rain boots'] },
  { id: 'bib', name: '턱받이', slot: 'acc', warmth: 2, prompts: ['a baby bib', 'a bandana drool bib'] },
  { id: 'mittens', name: '손싸개·장갑', slot: 'acc', warmth: 4, prompts: ['a pair of baby mittens', 'kids gloves'] },
  { id: 'scarf', name: '목도리', slot: 'acc', warmth: 4, prompts: ['a scarf', 'a neck warmer'] },
];

export const MATERIALS = [
  { id: 'cotton', name: '면', warmth: 0, prompts: ['clothing made of smooth cotton jersey fabric'] },
  { id: 'gauze', name: '거즈·모슬린', warmth: -1, prompts: ['clothing made of crinkled muslin gauze fabric'] },
  { id: 'linen', name: '린넨', warmth: -1, prompts: ['clothing made of linen fabric'] },
  { id: 'rib', name: '골지', warmth: 0, prompts: ['clothing made of ribbed knit cotton fabric'] },
  { id: 'terry', name: '쭈리·테리', warmth: 0.5, prompts: ['clothing made of french terry sweatshirt fabric'] },
  { id: 'denim', name: '데님', warmth: 0.5, prompts: ['clothing made of denim'] },
  { id: 'corduroy', name: '코듀로이', warmth: 1, prompts: ['clothing made of corduroy'] },
  { id: 'knit', name: '니트', warmth: 1, prompts: ['clothing made of chunky knitted wool yarn'] },
  { id: 'fleece', name: '플리스·기모', warmth: 1.5, prompts: ['clothing made of fluffy fleece', 'clothing made of sherpa'] },
  { id: 'nylon', name: '나일론·폴리', warmth: 0, prompts: ['clothing made of shiny nylon windbreaker fabric', 'sportswear made of polyester'] },
  { id: 'down', name: '패딩 충전재', warmth: 2, prompts: ['quilted puffer clothing filled with down'] },
  { id: 'tulle', name: '망사·레이스', warmth: -0.5, prompts: ['clothing made of tulle mesh', 'clothing made of lace'] },
  { id: 'leather', name: '가죽·스웨이드', warmth: 0.5, prompts: ['leather or suede'] },
];

export const PATTERNS = [
  { id: 'solid', name: '무지', loud: 0, prompts: ['a plain solid color garment with no print'] },
  { id: 'stripe', name: '줄무늬', loud: 1, prompts: ['a striped garment'] },
  { id: 'check', name: '체크', loud: 1, prompts: ['a plaid checkered gingham garment'] },
  { id: 'dot', name: '도트', loud: 1, prompts: ['a polka dot garment'] },
  { id: 'floral', name: '꽃무늬', loud: 1, prompts: ['a floral print garment'] },
  { id: 'character', name: '캐릭터·동물', loud: 1, prompts: ['a garment with a cartoon animal character print'] },
  { id: 'graphic', name: '글자·그림', loud: 0.7, prompts: ['a garment with a text logo graphic print'] },
  { id: 'allover', name: '전체 무늬', loud: 1, prompts: ['a garment with an all-over repeating pattern print'] },
];

export const MOODS = [
  { id: 'casual', name: '편한', prompts: ['casual everyday kids clothing'] },
  { id: 'dressy', name: '단정한', prompts: ['formal dressy kids party clothing'] },
  { id: 'sporty', name: '활동적인', prompts: ['sporty athletic kids clothing'] },
  { id: 'sleep', name: '잠옷', prompts: ['kids pajamas sleepwear'] },
];

// 옷이 아니라 라벨 사진인지 구분한다.
export const KINDS = [
  { id: 'garment', prompts: ['a photo of clothing laid flat', 'a photo of a garment', 'a photo of shoes or an accessory'] },
  { id: 'label', prompts: ['a close-up of a clothing care label tag with washing symbols and text', 'a close-up of a clothing size tag with letters'] },
];

export const GROUPS = { type: TYPES, material: MATERIALS, pattern: PATTERNS, mood: MOODS, kind: KINDS };

export const typeOf = (id) => TYPES.find((t) => t.id === id);
export const slotOf = (item) => typeOf(item.type)?.slot;
export const nameIn = (list, id) => list.find((x) => x.id === id)?.name ?? '';
