'use strict';

/**
 * Menyu matnlarining ruscha va inglizcha tarjimalari.
 *
 * Asosiy (o'zbekcha) matn `menu.js` da. Bu yerdagi tarjimalar baza to'ldirilganda
 * yoziladi; admin panelda ham qo'lda tahrirlash mumkin. Tarjima topilmasa
 * o'zbekcha matn ko'rsatiladi (hech qachon bo'sh qolmaydi).
 */

const CATEGORY_TRANSLATIONS = {
  'hot-dog': {
    ru: { name: 'Хот-доги', description: 'Горячие и вкусные хот-доги' },
    en: { name: 'Hot dogs', description: 'Hot and tasty hot dogs' },
  },
  'xaggi-nonburger': {
    ru: { name: 'Хагги и Нонбургер', description: 'Сытные и плотные блюда' },
    en: { name: 'Haggi & Nonburger', description: 'Hearty, filling dishes' },
  },
  lavash: {
    ru: { name: 'Лаваш', description: 'Вкусные лаваши' },
    en: { name: 'Lavash', description: 'Tasty lavash wraps' },
  },
  burgerlar: {
    ru: { name: 'Бургеры', description: 'Сочные бургеры' },
    en: { name: 'Burgers', description: 'Juicy burgers' },
  },
  snaklar: {
    ru: { name: 'Снеки', description: 'Лёгкие закуски' },
    en: { name: 'Snacks', description: 'Light snacks' },
  },
  pizzalar: {
    ru: { name: 'Пиццы', description: 'Горячие и сочные пиццы — 4 размера' },
    en: { name: 'Pizzas', description: 'Hot, juicy pizzas — four sizes' },
  },
};

const PRODUCT_TRANSLATIONS = {
  // ----------------------------- Hot-dog -----------------------------
  'xotdog-canada-oddiy': {
    ru: { name: 'Хот-дог «Канада»', description: 'Сосиска Canada, мягкая булочка и фирменный соус' },
    en: { name: 'Canada hot dog', description: 'Canada sausage, soft bun and our signature sauce' },
  },
  'xotdog-canada-ikktali': {
    ru: { name: 'Хот-дог «Канада» двойной', description: 'Две сосиски — вдвое вкуснее' },
    en: { name: 'Canada hot dog, double', description: 'Two sausages, twice the flavour' },
  },
  'xotdog-oddiy': {
    ru: { name: 'Хот-дог классический', description: 'Классический хот-дог — быстро и сытно' },
    en: { name: 'Classic hot dog', description: 'The classic — quick and filling' },
  },
  'xotdog-ikktali': {
    ru: { name: 'Хот-дог двойной', description: 'С двумя сосисками' },
    en: { name: 'Double hot dog', description: 'Packed with two sausages' },
  },
  'xotdog-sirli': {
    ru: { name: 'Хот-дог с сыром', description: 'Со слоем расплавленного сыра' },
    en: { name: 'Cheese hot dog', description: 'With a layer of melted cheese' },
  },
  'big-xotdog': {
    ru: { name: 'Биг хот-дог', description: 'Большой размер для хорошего аппетита' },
    en: { name: 'Big hot dog', description: 'Extra large, for a serious appetite' },
  },

  // ------------------------ Xaggi va Nonburger ------------------------
  'xaggi-kichkina': {
    ru: { name: 'Хагги маленький', description: 'Идеально для лёгкого обеда' },
    en: { name: 'Small haggi', description: 'Just right for a light lunch' },
  },
  'xaggi-katta': {
    ru: { name: 'Хагги большой', description: 'Сытный хагги — хватит на двоих' },
    en: { name: 'Large haggi', description: 'Filling enough for two' },
  },
  'nonburger-katta': {
    ru: { name: 'Нонбургер большой', description: 'Сочная котлета в тандырной лепёшке' },
    en: { name: 'Large nonburger', description: 'Juicy patty in tandoor flatbread' },
  },
  'nonburger-kichik': {
    ru: { name: 'Нонбургер маленький', description: 'Небольшой, но сытный нонбургер' },
    en: { name: 'Small nonburger', description: 'Small but satisfying' },
  },
  'nonburger-sirli': {
    ru: { name: 'Нонбургер с сыром', description: 'С дополнительным сыром' },
    en: { name: 'Cheese nonburger', description: 'With extra cheese' },
  },

  // ------------------------------ Lavash ------------------------------
  'lavash-katta': {
    ru: { name: 'Лаваш большой', description: 'С мясом, картофелем фри и соусом' },
    en: { name: 'Large lavash', description: 'With meat, french fries and sauce' },
  },
  'lavash-kichik': {
    ru: { name: 'Лаваш маленький', description: 'Компактный лаваш для быстрого обеда' },
    en: { name: 'Small lavash', description: 'A compact wrap for a quick lunch' },
  },
  'lavash-sirli': {
    ru: { name: 'Лаваш с сыром', description: 'Лаваш с расплавленным сыром' },
    en: { name: 'Cheese lavash', description: 'Lavash with melted cheese' },
  },
  'lavash-tandir': {
    ru: { name: 'Лаваш тандыр', description: 'Особый лаваш, приготовленный в тандыре' },
    en: { name: 'Tandoor lavash', description: 'A special lavash baked in the tandoor' },
  },

  // ----------------------------- Burgerlar ----------------------------
  'gamburger-oddiy': {
    ru: { name: 'Гамбургер классический', description: 'Классический гамбургер со свежими овощами' },
    en: { name: 'Classic hamburger', description: 'The classic, with fresh vegetables' },
  },
  'cheeze-burger': {
    ru: { name: 'Чизбургер', description: 'Чеддер, расплавленный прямо на котлете' },
    en: { name: 'Cheeseburger', description: 'Cheddar melted right onto the patty' },
  },
  'big-burger': {
    ru: { name: 'Биг бургер', description: 'Два слоя котлет — настоящий аппетит' },
    en: { name: 'Big burger', description: 'Two patties for a real appetite' },
  },
  'bigburger-cheeze': {
    ru: { name: 'Биг бургер с сыром', description: 'Две котлеты, два сыра, фирменный соус' },
    en: { name: 'Big cheeseburger', description: 'Two patties, two cheeses, signature sauce' },
  },

  // ------------------------------ Snaklar -----------------------------
  'kartoshka-fri': {
    ru: { name: 'Картофель фри', description: 'Хрустящий, горячий и солёный' },
    en: { name: 'French fries', description: 'Crispy, hot and salted' },
  },

  // ------------------------------ Pizzalar ----------------------------
  'pizza-peperoni': {
    ru: { name: 'Пицца пепперони', description: 'Острая пепперони и моцарелла' },
    en: { name: 'Pepperoni pizza', description: 'Spicy pepperoni and mozzarella' },
  },
  'pizza-miyasnoy': {
    ru: { name: 'Пицца мясная', description: 'Щедрая мясная начинка' },
    en: { name: 'Meat pizza', description: 'A generous meat topping' },
  },
  'pizza-margarita': {
    ru: { name: 'Пицца «Маргарита»', description: 'Классика: томаты, моцарелла, базилик' },
    en: { name: 'Margherita pizza', description: 'The classic: tomato, mozzarella, basil' },
  },
  'pizza-indeyka': {
    ru: { name: 'Пицца с индейкой', description: 'Мясо индейки и нежный сыр' },
    en: { name: 'Turkey pizza', description: 'Turkey breast and mild cheese' },
  },
  'pizza-assarti': {
    ru: { name: 'Пицца ассорти', description: 'Понемногу всего — самый популярный выбор' },
    en: { name: 'Assorted pizza', description: 'A bit of everything — our most popular' },
  },
};

/** Order Bump (qo'shimcha taklif) matnlari. */
const BUMP_TRANSLATIONS = {
  _title: {
    ru: { title: 'Добавим кое-что к заказу?', subtitle: 'Только сейчас — со скидкой' },
    en: { title: 'Add something to your order?', subtitle: 'Right now — at a discount' },
  },
  'bump-kartoshka-fri': {
    ru: { label: 'Добавить картофель фри', description: 'Хрустящий картофель фри — со скидкой' },
    en: { label: 'Add french fries', description: 'Crispy french fries — at a discount' },
  },
  'bump-xotdog-oddiy': {
    ru: { label: 'Добавить хот-дог', description: 'Горячий хот-дог — со скидкой' },
    en: { label: 'Add a hot dog', description: 'A hot dog — at a discount' },
  },
};

/** Pizza o'lchamlari uchun tarjimalar. */
const SIZE_TRANSLATIONS = {
  kichik: { ru: 'Маленькая', en: 'Small' },
  orta: { ru: 'Средняя', en: 'Medium' },
  katta: { ru: 'Большая', en: 'Large' },
  family: { ru: 'Семейная', en: 'Family' },
};

module.exports = { CATEGORY_TRANSLATIONS, PRODUCT_TRANSLATIONS, SIZE_TRANSLATIONS, BUMP_TRANSLATIONS };
