import { Square } from './types';

export const BOARD_SQUARES: Square[] = [
  // Bottom Row (Right to Left)
  { id: 0, name: 'BAŞLANGIÇ', type: 'corner', position: 0 },
  { id: 1, name: 'MEHMET AKİF ERSOY', type: 'property', color: 'bg-amber-900', price: 60, rent: 2, position: 1 },
  { id: 2, name: 'DÜĞÜN TAKISI', type: 'tax', position: 2 },
  { id: 3, name: 'SAADETDERE', type: 'property', color: 'bg-amber-900', price: 60, rent: 4, position: 3 },
  { id: 4, name: 'KDV', type: 'tax', position: 4 },
  { id: 5, name: 'ESENYURT GAR', type: 'railroad', price: 200, position: 5 },
  { id: 6, name: 'TURGUT ÖZAL', type: 'property', color: 'bg-sky-400', price: 100, rent: 6, position: 6 },
  { id: 7, name: 'KADER', type: 'chance', position: 7 },
  { id: 8, name: 'GÜZELYURT', type: 'property', color: 'bg-sky-400', price: 100, rent: 6, position: 8 },
  { id: 9, name: 'NAMIK KEMAL', type: 'property', color: 'bg-sky-400', price: 120, rent: 8, position: 9 },
  
  // Left Column (Bottom to Top)
  { id: 10, name: 'KIRAÇ POLİS MERKEZİ', type: 'corner', position: 10 },
  { id: 11, name: 'ZAFER', type: 'property', color: 'bg-pink-500', price: 140, rent: 10, position: 11 },
  { id: 12, name: 'BEDAŞ', type: 'utility', price: 150, position: 12 },
  { id: 13, name: 'PİRİ REİS', type: 'property', color: 'bg-pink-500', price: 140, rent: 10, position: 13 },
  { id: 14, name: 'BARBAROS HAYRETTİN', type: 'property', color: 'bg-pink-500', price: 160, rent: 12, position: 14 },
  { id: 15, name: 'METROBÜS', type: 'railroad', price: 200, position: 15 },
  { id: 16, name: 'CUMHURİYET', type: 'property', color: 'bg-orange-500', price: 180, rent: 14, position: 16 },
  { id: 17, name: 'HAZİNE', type: 'chest', position: 17 },
  { id: 18, name: 'ATATÜRK', type: 'property', color: 'bg-orange-500', price: 180, rent: 14, position: 18 },
  { id: 19, name: 'YEŞİLKENT', type: 'property', color: 'bg-orange-500', price: 200, rent: 16, position: 19 },
  
  // Top Row (Left to Right)
  { id: 20, name: 'EVİN', type: 'corner', position: 20 },
  { id: 21, name: 'FATİH', type: 'property', color: 'bg-red-600', price: 220, rent: 18, position: 21 },
  { id: 22, name: 'KADER', type: 'chance', position: 22 },
  { id: 23, name: 'ÖRNEK', type: 'property', color: 'bg-red-600', price: 220, rent: 18, position: 23 },
  { id: 24, name: 'TALATPAŞA', type: 'property', color: 'bg-red-600', price: 240, rent: 20, position: 24 },
  { id: 25, name: 'ESENYURT TERMİNAL', type: 'railroad', price: 200, position: 25 },
  { id: 26, name: 'İNCİRTEPE', type: 'property', color: 'bg-yellow-400', price: 260, rent: 22, position: 26 },
  { id: 27, name: 'BAĞLARÇEŞME', type: 'property', color: 'bg-yellow-400', price: 260, rent: 22, position: 27 },
  { id: 28, name: 'HAMİDİYE', type: 'utility', price: 150, position: 28 },
  { id: 29, name: 'AKÇABURGAZ', type: 'property', color: 'bg-yellow-400', price: 280, rent: 24, position: 29 },
  
  // Right Column (Top to Bottom)
  { id: 30, name: 'KIRAÇ POLİS MERKEZİ\'NE GİT', type: 'corner', position: 30 },
  { id: 31, name: 'MEHTERÇEŞME', type: 'property', color: 'bg-green-600', price: 300, rent: 26, position: 31 },
  { id: 32, name: 'BALIKYOLU', type: 'property', color: 'bg-green-600', price: 300, rent: 26, position: 32 },
  { id: 33, name: 'HAZİNE', type: 'chest', position: 33 },
  { id: 34, name: 'SÜLEYMANİYE', type: 'property', color: 'bg-green-600', price: 320, rent: 28, position: 34 },
  { id: 35, name: 'TEM OTOYOLU', type: 'railroad', price: 200, position: 35 },
  { id: 36, name: 'KADER', type: 'chance', position: 36 },
  { id: 37, name: 'KOZA', type: 'property', color: 'bg-blue-700', price: 350, rent: 35, position: 37 },
  { id: 38, name: 'ÖTV', type: 'tax', position: 38 },
  { id: 39, name: 'ESENKENT', type: 'property', color: 'bg-blue-700', price: 400, rent: 50, position: 39 },
];

import { Card, Player } from './types';

export const CHANCE_CARDS: Card[] = [
  {
    id: 1,
    type: 'chance',
    text: "Akşamki maçlardan güzel bir vurgun yaptın, bankadan 150 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 150 }, message: "150 TL kazandın!" })
  },
  {
    id: 2,
    type: 'chance',
    text: "Mahalledeki düğünde sana çeyrek altın takıldı, bankadan 100 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 100 }, message: "100 TL kazandın!" })
  },
  {
    id: 3,
    type: 'chance',
    text: "Haramidere'de mucizevi bir şekilde yeşil ışığı yakaladın, doğrudan Başlangıç noktasına git ve 200 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, position: 0, money: player.money + 200 }, move: 0, message: "Başlangıca gittin ve 200 TL aldın!" })
  },
  {
    id: 4,
    type: 'chance',
    text: "Kentsel dönüşüm piyangosu senin binaya vurdu, sahip olduğun her mülk için bankadan 50 TL değer artışı al.",
    action: (player) => {
      const bonus = player.properties.length * 50;
      return { updatedPlayer: { ...player, money: player.money + bonus }, message: `${bonus} TL değer artışı aldın!` };
    }
  },
  {
    id: 5,
    type: 'chance',
    text: "Bir abi araya girdi ve olayı tatlıya bağladınız; bu kartı sakla, hapse girersen ücretsiz çıkmak için kullanırsın.",
    action: (player) => ({ updatedPlayer: { ...player, getOutOfJailCards: player.getOutOfJailCards + 1 }, message: "Hapisten ücretsiz çıkış kartı aldın!" })
  },
  {
    id: 55,
    type: 'chance',
    text: "Eski bir dostun emniyet müdürü olmuş, sana bir kıyak geçiyor; bu kartı hapse girersen kullanabilirsin.",
    action: (player) => ({ updatedPlayer: { ...player, getOutOfJailCards: player.getOutOfJailCards + 1 }, message: "Hapisten ücretsiz çıkış kartı aldın!" })
  },
  {
    id: 6,
    type: 'chance',
    text: "Emlakçıdan sağlam bir tüyo aldın, bir sonraki mülk satın alımında banka sana 100 TL indirim yapsın.",
    action: (player) => ({ updatedPlayer: { ...player, nextPurchaseDiscount: player.nextPurchaseDiscount + 100 }, message: "Bir sonraki alımda 100 TL indirim kazandın!" })
  },
  {
    id: 7,
    type: 'chance',
    text: "Torium'da büyük indirime denk geldin, bir sonraki kira ödemende banka senin yerine 150 TL ödesin.",
    action: (player) => ({ updatedPlayer: { ...player, nextRentSubsidy: player.nextRentSubsidy + 150 }, message: "Bir sonraki kiranda 150 TL destek kazandın!" })
  },
  {
    id: 8,
    type: 'chance',
    text: "Meydanda tam kapının önünde boş park yeri buldun, bu keyif için bankadan 50 TL huzur primi al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 50 }, message: "50 TL huzur primi aldın!" })
  },
  {
    id: 9,
    type: 'chance',
    text: "doğruca Kıraç Polis Merkezi'ne ilerle başlangıçtan geçme ve 150 alma",
    action: (player) => ({ updatedPlayer: { ...player, position: 10, isInJail: true }, move: 10, message: "Hapse atıldın!" })
  },
  {
    id: 10,
    type: 'chance',
    text: "Birisi \"yan baktın.\" diyerek senin üzerine geldi, kaçmak için 3 hamle geri git.",
    action: (player) => {
      const newPos = (player.position - 3 + 40) % 40;
      return { updatedPlayer: { ...player, position: newPos }, move: newPos, message: "3 hamle geri gittin!" };
    }
  },
  {
    id: 11,
    type: 'chance',
    text: "Esenyurt'ta kiralar uçtu ve ev sahibi kapıya dayandı, bankaya 100 TL ek ödeme yap.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 100 }, forceDebt: 100, message: "100 TL ek ödeme yaptın." })
  },
  {
    id: 12,
    type: 'chance',
    text: "Navigasyon çıldırdı ve seni yanlışlıkla haritanın en pahalı mülküne (Esenkent) soktu; oraya git, sahibi varsa kirasını öde.",
    action: (player) => ({ updatedPlayer: { ...player, position: 39 }, move: 39, message: "Esenkent'e ışınlandın!" })
  },
  {
    id: 13,
    type: 'chance',
    text: "Rezidansın asansörü bozuldu, 30. kata yürüyerek çıkarken yorgunluktan bir tur bekle.",
    action: (player) => ({ updatedPlayer: { ...player, skipNextTurn: true }, message: "Bir tur bekleyeceksin." })
  },
  {
    id: 14,
    type: 'chance',
    text: "Arabanı kaldırıma çektin ve çekici anında götürdü, bankaya 60 TL ceza öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 60 }, forceDebt: 60, message: "60 TL ceza ödedin." })
  },
  {
    id: 15,
    type: 'chance',
    text: "Yan binadaki inşaat gürültüsü yüzünden müşteri kaçtı, sahip olduğun her mülk için 40 TL zarar öde.",
    action: (player) => {
      const loss = player.properties.length * 40;
      return { updatedPlayer: { ...player, money: player.money - loss }, forceDebt: loss, message: `${loss} TL zarar ödedin.` };
    }
  },
  {
    id: 16,
    type: 'chance',
    text: "Tesisat patladı ve acil tamirci çağırdın, bankaya 80 TL masraf öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 80 }, forceDebt: 80, message: "80 TL masraf ödedin." })
  }
];

export const CHEST_CARDS: Card[] = [
  {
    id: 17,
    type: 'chest',
    text: "Alt komşunun düğününde takı topladın, bankadan 100 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 100 }, message: "100 TL kazandın!" })
  },
  {
    id: 18,
    type: 'chest',
    text: "Birikmiş KYK kredisi borcun için vergi affı geldi, bankadan 50 TL iade al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 50 }, message: "50 TL iade aldın!" })
  },
  {
    id: 19,
    type: 'chest',
    text: "Pazarda tezgah açtın ve beklediğinden çok satış yaptın, bankadan 150 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 150 }, message: "150 TL kazandın!" })
  },
  {
    id: 20,
    type: 'chest',
    text: "Belediye festivalinde bir yarışmaya katılıp kazandın, bankadan 200 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 200 }, message: "200 TL kazandın!" })
  },
  {
    id: 21,
    type: 'chest',
    text: "Mahalle maçında bahisleri sen topladın, bankadan 120 TL komisyon al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 120 }, message: "120 TL kazandın!" })
  },
  {
    id: 22,
    type: 'chest',
    text: "Akrabalarından biri sürpriz yapıp harçlık gönderdi, bankadan 80 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 80 }, message: "80 TL kazandın!" })
  },
  {
    id: 23,
    type: 'chest',
    text: "Birikmiş kağıt ve hurdaları sattın, bankadan 40 TL ek gelir al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 40 }, message: "40 TL kazandın!" })
  },
  {
    id: 24,
    type: 'chest',
    text: "Mahalledeki esnaf abiler aralarında para toplamış sana destek oluyor, bankadan 110 TL al.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money + 110 }, message: "110 TL kazandın!" })
  },
  {
    id: 25,
    type: 'chest',
    text: "Metrobüste cüzdanını düşürdün, bankaya 100 TL zarar yaz.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 100 }, forceDebt: 100, message: "100 TL zarar ettin." })
  },
  {
    id: 26,
    type: 'chest',
    text: "Apartman dairesinin aidat günü geldi ve gecikme faizi binmiş, bankaya 150 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 150 }, forceDebt: 150, message: "150 TL ödedin." })
  },
  {
    id: 27,
    type: 'chest',
    text: "Sokak düğününde yanlışlıkla damada takman gereken parayı havaya saçtın, bankaya 60 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 60 }, forceDebt: 60, message: "60 TL ödedin." })
  },
  {
    id: 28,
    type: 'chest',
    text: "Yanlışlıkla birisinin aracına sürttün ve aranızda anlaştınız, bankaya 200 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 200 }, forceDebt: 200, message: "200 TL ödedin." })
  },
  {
    id: 29,
    type: 'chest',
    text: "Eve gelen tesisatçı \"abi buralar komple değişecek\" dedi, tamirat için bankaya 80 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 80 }, forceDebt: 80, message: "80 TL ödedin." })
  },
  {
    id: 30,
    type: 'chest',
    text: "Mahallenin çocukları top oynarken senin camı kırdı, camcı parası sana patladı; bankaya 50 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 50 }, forceDebt: 50, message: "50 TL ödedin." })
  },
  {
    id: 31,
    type: 'chest',
    text: "Telefonun ekranı yere düştü ve tuzla buz oldu, tamir için bankaya 120 TL öde.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 120 }, forceDebt: 120, message: "120 TL ödedin." })
  },
  {
    id: 32,
    type: 'chest',
    text: "Bakkala olan eski veresiye borcun gün yüzüne çıktı, bankaya 70 TL kapatma ödemesi yap.",
    action: (player) => ({ updatedPlayer: { ...player, money: player.money - 70 }, forceDebt: 70, message: "70 TL ödedin." })
  },
  {
    id: 33,
    type: 'chest',
    text: "Avukatın bir boşluk buldu ve dosyanı kapattırdı; bu kartı hapse girersen ücretsiz çıkmak için kullanabilirsin.",
    action: (player) => ({ updatedPlayer: { ...player, getOutOfJailCards: player.getOutOfJailCards + 1 }, message: "Hapisten ücretsiz çıkış kartı aldın!" })
  }
];
