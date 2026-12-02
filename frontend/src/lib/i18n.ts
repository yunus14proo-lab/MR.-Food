/**
 * Uch tilli interfeys: UZ (asosiy), RU, EN.
 *
 * Menyu matnlari backend'dan `i18n` maydonida keladi (bazada saqlanadi),
 * interfeys matnlari esa shu lug'atda. Tarjima topilmasa o'zbekcha matn
 * ko'rsatiladi — hech qanday joy bo'sh qolmaydi.
 */

export const LANGUAGES = [
  { code: 'uz', label: "O'zbekcha", short: 'UZ' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' },
] as const;

export type Lang = (typeof LANGUAGES)[number]['code'];

export const DEFAULT_LANG: Lang = 'uz';

export function isLang(value: unknown): value is Lang {
  return value === 'uz' || value === 'ru' || value === 'en';
}

type Dict = Record<string, string>;

const uz: Dict = {
  // Umumiy
  'common.currency': "so'm",
  'common.back': 'Orqaga',
  'common.close': 'Yopish',
  'common.cancel': 'Bekor qilish',
  'common.save': 'Saqlash',
  'common.retry': 'Qayta urinish',
  'common.loading': 'Yuklanmoqda...',
  'common.free': 'Bepul',
  'common.from': 'dan',
  'common.all': 'Hammasi',
  'a11y.remove': 'O‘chirish',
  'a11y.decrease': 'Kamaytirish',
  'a11y.increase': 'Ko‘paytirish',

  // Navigatsiya
  'nav.home': 'Bosh',
  'nav.catalog': 'Menyu',
  'nav.cart': 'Savat',
  'nav.profile': 'Profil',

  // TopBar
  'top.greeting': 'Salom',
  'top.brandNote': 'Yetkazib berish',

  // Bosh sahifa
  'home.welcome': 'XUSH KELIBSIZ!',
  'home.heroTitle': 'Issiq pizzalar, sersuv burgerlar',
  'home.heroText': 'Issiq pizzalar, sersuv burgerlar va mazali lavashlar — bir necha bosishda buyurtma qiling.',
  'home.openMenu': 'Menyuni ochish',
  'home.categories': 'Kategoriyalar',
  'home.categoriesSub': 'Nimadan boshlaymiz?',
  'home.popular': 'Ommabop taomlar',
  'home.popularSub': 'Eng ko‘p buyurtma qilinadiganlar',
  'home.seeAll': 'Barchasi',
  'product.sizesBadge': '{count} o‘lcham',
  'home.workHours': 'Ish vaqti',

  // Katalog
  'catalog.searchPlaceholder': 'Taom qidirish: pizza, lavash, burger...',
  'catalog.nothingFound': 'Hech narsa topilmadi',
  'catalog.nothingFoundSub': 'Boshqa so‘z bilan qidirib ko‘ring',
  'catalog.add': 'Qo‘shish',

  // Mahsulot oynasi
  'product.size': 'O‘lchamni tanlang',
  'product.extras': 'Qo‘shimchalar',
  'product.note': 'Izoh (ixtiyoriy)',
  'product.notePlaceholder': 'Masalan: piyozsiz',
  'product.addToCart': 'Savatga qo‘shish',
  'product.unavailable': 'Hozir mavjud emas',

  // Savat
  'cart.title': 'Savat',
  'cart.empty': 'Savat bo‘sh',
  'cart.emptyText': 'Issiq pizzalar, sersuv burgerlar va mazali lavashlar sizni kutmoqda.',
  'cart.toMenu': 'Menyuga o‘tish',
  'cart.items': 'Taomlar',
  'cart.delivery': 'Yetkazib berish',
  'cart.total': 'Jami',
  'cart.checkout': 'Buyurtma berish',
  'cart.clear': 'Savatni tozalash',
  'cart.freeDeliveryReached': 'Yetkazib berish BEPUL 🎉',
  'cart.freeDeliveryLeft': 'Bepul yetkazishga {amount} qoldi',

  // Order bump
  'bump.title': 'Buyurtmangizga qo‘shimcha qo‘shamizmi?',
  'bump.subtitle': 'Faqat hozir — chegirmali narxda',
  'bump.add': 'Qo‘shish',
  'bump.added': 'Qo‘shildi',

  // Checkout
  'checkout.title': 'Buyurtma ma’lumotlari',
  'checkout.subtitle': 'Ma’lumotlarni to‘ldiring',
  'checkout.yourDetails': 'Ma’lumotlaringiz',
  'checkout.howToGet': 'Qanday olmoqchisiz?',
  'checkout.addressPh': 'Bo‘ston, ko‘cha va uy raqami',
  'checkout.landmarkPh': 'Masalan: do‘kon yonida, 2-qavat',
  'checkout.commentPh': 'Kuryerga yoki oshxonaga xabar',
  'checkout.phonePh': '90 123 45 67',
  'payment.cash': 'Naqd pul',
  'payment.card': 'Karta (kuryerga)',
  'payment.click': 'Click / Payme',
  'checkout.name': 'Ismingiz',
  'checkout.namePlaceholder': 'Ism familiya',
  'checkout.phone': 'Telefon',
  'checkout.address': 'Manzil',
  'checkout.addressPlaceholder': 'Ko‘cha, uy, kvartira',
  'checkout.landmark': 'Mo‘ljal (ixtiyoriy)',
  'checkout.comment': 'Izoh (ixtiyoriy)',
  'checkout.deliveryType': 'Yetkazib berish turi',
  'checkout.delivery': 'Yetkazib berish',
  'checkout.pickup': 'Olib ketish',
  'checkout.payment': 'To‘lov usuli',
  'checkout.submit': 'Buyurtmani tasdiqlash',
  'checkout.sending': 'Yuborilmoqda...',

  // Buyurtma qabul qilindi
  'success.title': 'Buyurtmangiz qabul qilindi!',
  'success.number': 'Raqam',
  'success.total': 'Jami',
  'success.delivery': 'Yetkazib berish',
  'success.willCall': 'Operatorlarimiz tez orada siz bilan bog‘lanadi. Rahmat!',
  'success.newOrder': 'Yangi buyurtma',

  // Profil
  'profile.title': 'Profil',
  'profile.language': 'Til',
  'profile.delivery': 'Yetkazib berish',
  'profile.workHours': 'Ish vaqti',
  'profile.phone': 'Aloqa',
  'profile.replayOnboarding': 'Tanishtiruvni qayta ko‘rish',
  'profile.demoMode': 'Demo rejimi',

  // Onboarding
  'onb.skip': 'O‘tkazib yuborish',
  'onb.next': 'Keyingisi',
  'onb.later': 'Keyinroq',
  'onb.start': 'Boshlash',

  // Mualliflik
  'footer.madeBy': 'Yaratuvchi:',
};

const ru: Dict = {
  'common.currency': 'сум',
  'common.back': 'Назад',
  'common.close': 'Закрыть',
  'common.cancel': 'Отмена',
  'common.save': 'Сохранить',
  'common.retry': 'Повторить',
  'common.loading': 'Загрузка...',
  'common.free': 'Бесплатно',
  'common.from': 'от',
  'common.all': 'Все',
  'a11y.remove': 'Удалить',
  'a11y.decrease': 'Уменьшить',
  'a11y.increase': 'Увеличить',

  'nav.home': 'Главная',
  'nav.catalog': 'Меню',
  'nav.cart': 'Корзина',
  'nav.profile': 'Профиль',

  'top.greeting': 'Привет',
  'top.brandNote': 'Доставка',

  'home.welcome': 'ДОБРО ПОЖАЛОВАТЬ!',
  'home.heroTitle': 'Горячая пицца, сочные бургеры',
  'home.heroText': 'Горячая пицца, сочные бургеры и вкусные лаваши — закажите в пару нажатий.',
  'home.openMenu': 'Открыть меню',
  'home.categories': 'Категории',
  'home.categoriesSub': 'С чего начнём?',
  'home.popular': 'Популярные блюда',
  'home.popularSub': 'Заказывают чаще всего',
  'home.seeAll': 'Все',
  'product.sizesBadge': '{count} размера',
  'home.workHours': 'Время работы',

  'catalog.searchPlaceholder': 'Поиск: пицца, лаваш, бургер...',
  'catalog.nothingFound': 'Ничего не найдено',
  'catalog.nothingFoundSub': 'Попробуйте другой запрос',
  'catalog.add': 'Добавить',

  'product.size': 'Выберите размер',
  'product.extras': 'Дополнительно',
  'product.note': 'Комментарий (необязательно)',
  'product.notePlaceholder': 'Например: без лука',
  'product.addToCart': 'В корзину',
  'product.unavailable': 'Сейчас недоступно',

  'cart.title': 'Корзина',
  'cart.empty': 'Корзина пуста',
  'cart.emptyText': 'Горячая пицца, сочные бургеры и вкусные лаваши ждут вас.',
  'cart.toMenu': 'Перейти в меню',
  'cart.items': 'Блюда',
  'cart.delivery': 'Доставка',
  'cart.total': 'Итого',
  'cart.checkout': 'Оформить заказ',
  'cart.clear': 'Очистить корзину',
  'cart.freeDeliveryReached': 'Доставка БЕСПЛАТНО 🎉',
  'cart.freeDeliveryLeft': 'До бесплатной доставки {amount}',

  'bump.title': 'Добавим кое-что к заказу?',
  'bump.subtitle': 'Только сейчас — со скидкой',
  'bump.add': 'Добавить',
  'bump.added': 'Добавлено',

  'checkout.title': 'Данные заказа',
  'checkout.subtitle': 'Заполните данные',
  'checkout.yourDetails': 'Ваши данные',
  'checkout.howToGet': 'Как получить заказ?',
  'checkout.addressPh': 'Улица и номер дома',
  'checkout.landmarkPh': 'Например: рядом с магазином, 2 этаж',
  'checkout.commentPh': 'Сообщение курьеру или на кухню',
  'checkout.phonePh': '90 123 45 67',
  'payment.cash': 'Наличные',
  'payment.card': 'Карта (курьеру)',
  'payment.click': 'Click / Payme',
  'checkout.name': 'Ваше имя',
  'checkout.namePlaceholder': 'Имя и фамилия',
  'checkout.phone': 'Телефон',
  'checkout.address': 'Адрес',
  'checkout.addressPlaceholder': 'Улица, дом, квартира',
  'checkout.landmark': 'Ориентир (необязательно)',
  'checkout.comment': 'Комментарий (необязательно)',
  'checkout.deliveryType': 'Способ получения',
  'checkout.delivery': 'Доставка',
  'checkout.pickup': 'Самовывоз',
  'checkout.payment': 'Способ оплаты',
  'checkout.submit': 'Подтвердить заказ',
  'checkout.sending': 'Отправляем...',

  'success.title': 'Заказ принят!',
  'success.number': 'Номер',
  'success.total': 'Итого',
  'success.delivery': 'Доставка',
  'success.willCall': 'Наши операторы скоро свяжутся с вами. Спасибо!',
  'success.newOrder': 'Новый заказ',

  'profile.title': 'Профиль',
  'profile.language': 'Язык',
  'profile.delivery': 'Доставка',
  'profile.workHours': 'Время работы',
  'profile.phone': 'Контакт',
  'profile.replayOnboarding': 'Посмотреть знакомство снова',
  'profile.demoMode': 'Демо-режим',

  'onb.skip': 'Пропустить',
  'onb.next': 'Далее',
  'onb.later': 'Позже',
  'onb.start': 'Начать',

  'footer.madeBy': 'Создано:',
};

const en: Dict = {
  'common.currency': 'UZS',
  'common.back': 'Back',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.retry': 'Try again',
  'common.loading': 'Loading...',
  'common.free': 'Free',
  'common.from': 'from',
  'common.all': 'All',
  'a11y.remove': 'Remove',
  'a11y.decrease': 'Decrease',
  'a11y.increase': 'Increase',

  'nav.home': 'Home',
  'nav.catalog': 'Menu',
  'nav.cart': 'Cart',
  'nav.profile': 'Profile',

  'top.greeting': 'Hi',
  'top.brandNote': 'Delivery',

  'home.welcome': 'WELCOME!',
  'home.heroTitle': 'Hot pizzas, juicy burgers',
  'home.heroText': 'Hot pizzas, juicy burgers and tasty lavash — order in a couple of taps.',
  'home.openMenu': 'Open the menu',
  'home.categories': 'Categories',
  'home.categoriesSub': 'Where shall we start?',
  'home.popular': 'Popular dishes',
  'home.popularSub': 'Ordered most often',
  'home.seeAll': 'See all',
  'product.sizesBadge': '{count} sizes',
  'home.workHours': 'Opening hours',

  'catalog.searchPlaceholder': 'Search: pizza, lavash, burger...',
  'catalog.nothingFound': 'Nothing found',
  'catalog.nothingFoundSub': 'Try a different search',
  'catalog.add': 'Add',

  'product.size': 'Choose a size',
  'product.extras': 'Extras',
  'product.note': 'Note (optional)',
  'product.notePlaceholder': 'For example: no onion',
  'product.addToCart': 'Add to cart',
  'product.unavailable': 'Currently unavailable',

  'cart.title': 'Cart',
  'cart.empty': 'Your cart is empty',
  'cart.emptyText': 'Hot pizzas, juicy burgers and tasty lavash are waiting.',
  'cart.toMenu': 'Go to the menu',
  'cart.items': 'Items',
  'cart.delivery': 'Delivery',
  'cart.total': 'Total',
  'cart.checkout': 'Checkout',
  'cart.clear': 'Clear cart',
  'cart.freeDeliveryReached': 'Delivery is FREE 🎉',
  'cart.freeDeliveryLeft': '{amount} to free delivery',

  'bump.title': 'Add something to your order?',
  'bump.subtitle': 'Right now — at a discount',
  'bump.add': 'Add',
  'bump.added': 'Added',

  'checkout.title': 'Order details',
  'checkout.subtitle': 'Fill in your details',
  'checkout.yourDetails': 'Your details',
  'checkout.howToGet': 'How would you like it?',
  'checkout.addressPh': 'Street and house number',
  'checkout.landmarkPh': 'For example: next to the shop, 2nd floor',
  'checkout.commentPh': 'A note for the courier or kitchen',
  'checkout.phonePh': '90 123 45 67',
  'payment.cash': 'Cash',
  'payment.card': 'Card (to the courier)',
  'payment.click': 'Click / Payme',
  'checkout.name': 'Your name',
  'checkout.namePlaceholder': 'First and last name',
  'checkout.phone': 'Phone',
  'checkout.address': 'Address',
  'checkout.addressPlaceholder': 'Street, building, flat',
  'checkout.landmark': 'Landmark (optional)',
  'checkout.comment': 'Note (optional)',
  'checkout.deliveryType': 'How to receive',
  'checkout.delivery': 'Delivery',
  'checkout.pickup': 'Pickup',
  'checkout.payment': 'Payment method',
  'checkout.submit': 'Confirm order',
  'checkout.sending': 'Sending...',

  'success.title': 'Order received!',
  'success.number': 'Number',
  'success.total': 'Total',
  'success.delivery': 'Delivery',
  'success.willCall': 'Our team will call you shortly. Thank you!',
  'success.newOrder': 'New order',

  'profile.title': 'Profile',
  'profile.language': 'Language',
  'profile.delivery': 'Delivery',
  'profile.workHours': 'Opening hours',
  'profile.phone': 'Contact',
  'profile.replayOnboarding': 'Watch the intro again',
  'profile.demoMode': 'Demo mode',

  'onb.skip': 'Skip',
  'onb.next': 'Next',
  'onb.later': 'Later',
  'onb.start': 'Get started',

  'footer.madeBy': 'Made by',
};

const DICTIONARIES: Record<Lang, Dict> = { uz, ru, en };

/**
 * Matnni tanlangan tilda qaytaradi.
 * `vars` — matndagi {placeholder} larni almashtirish uchun.
 */
export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const value = DICTIONARIES[lang]?.[key] ?? DICTIONARIES.uz[key] ?? key;
  if (!vars) return value;
  return Object.keys(vars).reduce((text, name) => text.split(`{${name}}`).join(String(vars[name])), value);
}

/** Backend'dan kelgan `i18n` maydonidan matnni tanlaydi (bo'sh bo'lsa — asl matn). */
export function pickI18n(
  lang: Lang,
  base: string,
  i18n?: { ru?: { name?: string; description?: string }; en?: { ru?: string } } | null,
  field: 'name' | 'description' = 'name'
): string {
  if (lang === 'uz' || !i18n) return base;
  const entry = (i18n as Record<string, Record<string, string> | undefined>)[lang];
  const value = entry?.[field];
  return value && value.trim() ? value : base;
}
