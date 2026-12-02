# MR. FooD — mahsulot rasmlari

Rasmlarni shu papkaga **mahsulot slug'i** nomi bilan tashlang:

```
public/images/mr-food/pizza-margarita.jpg
public/images/mr-food/cheeze-burger.jpg
public/images/mr-food/lavash-tandir.jpg
```

`.jpg` va `.png` qo'llab-quvvatlanadi. Kategoriya bo'yicha
papkalar ham ishlaydi (backend tuzilmasi bilan bir xil):

```
public/images/mr-food/pizzalar/pizza-margarita.jpg
```

`SafeImage` komponenti manzillarni ketma-ket sinaydi:

1. `/images/mr-food/<slug>.jpg` -> `.png` -> `.webp`
2. `/images/mr-food/<kategoriya>/<slug>.jpg` -> `.png`
3. `NEXT_PUBLIC_IMAGE_BASE_URL` (yoki `NEXT_PUBLIC_API_URL`) + yuqoridagi yo'llar

Hech biri topilmasa — kategoriya emojisi va iliq gradient bilan chiroyli
fallback ko'rsatiladi. Rasm qo'yilgandan keyin hech narsani o'zgartirish
shart emas, avtomatik chiqadi.

## Mahsulot slug'lari

### Hot-dog
- xotdog-canada-oddiy
- xotdog-canada-ikktali
- xotdog-oddiy
- xotdog-ikktali
- xotdog-sirli
- big-xotdog

### Xaggi va Nonburger
- xaggi-kichkina
- xaggi-katta
- nonburger-katta
- nonburger-kichik
- nonburger-sirli

### Lavash
- lavash-katta
- lavash-kichik
- lavash-sirli
- lavash-tandir

### Burgerlar
- gamburger-oddiy
- cheeze-burger
- big-burger
- bigburger-cheeze

### Sneklar
- kartoshka-fri

### Pizzalar
- pizza-peperoni
- pizza-miyasnoy
- pizza-margarita
- pizza-indeyka
- pizza-assarti
