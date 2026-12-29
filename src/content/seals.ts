/** The seven pictures, in the order they are pressed. */
const names = ['Güneş', 'Yaprak', 'Dalga', 'Lale', 'Dağ', 'Ay', 'Yıldız']

/** A line for each of the 28 places, one row of seven at a time. */
const lines = [
  'Her gün yeniden doğar, dünü sormadan.',
  'Büyümenin sesi çıkmaz.',
  'Çekilen dalga geri gelir.',
  'Toprağın altında geçen zaman da sayılır.',
  'Dağa bakarak değil, yürüyerek çıkılır.',
  'Yarımken de aydınlatır.',
  'Karanlık yıldızı söndürmez, gösterir.',

  'Bulutlu günde de oradadır.',
  'Rüzgârda eğilmek kırılmak değildir.',
  'Kıyıya şeklini tek bir dalga vermez.',
  'Açacağı günü takvimden öğrenmez.',
  'Zirve görünmese de adım yerini bulur.',
  'Her gece biraz değişir, yine de aydır.',
  'Yön bulmak için ona varmak gerekmez.',

  'Batmak bitmek değildir.',
  'Düşen yaprak toprağı besler.',
  'Dalga durmaz, ama üstünde durmak öğrenilir.',
  'Her bahar aynı soğandan yeni bir çiçek çıkar.',
  'Mola vermek inmek değildir.',
  'Görünmediği gece de yolundadır.',
  'Uzaktan küçük görünür, yakından kocamandır.',

  'Günü aydınlatan şey acele etmez.',
  'Koca ağaç tek tek yapraklardan olur.',
  'Küçük dalgalar da denizdir.',
  'Bir çiçek açınca bahçe değişir.',
  'Yolun uzunluğu geriye bakınca görünür.',
  'Dolunay bir gecede olmaz.',
  'Bu göğü tek tek sen aydınlattın.',
]

/** What a seal is called and says, counted from 0. After a full page it begins again. */
export const sealWords = (number: number) => ({ name: names[number % 7]!, line: lines[number % 28]! })
