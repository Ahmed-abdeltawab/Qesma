# قِسمة | Qisma — Equal Split

## الفكرة
حرف Q مقسوم إلى قوسين متساويين هندسياً (140 درجة لكل قوس)، بفاصلين مائلين على محور 45 درجة. الذيل جزء من هوية الحرف. نصفا الحلقة يرمزان لتقاسم تكلفة الباقة. الضمان المالي يُعبّر عنه في واجهة المنتج وليس بإضافة درع إلى الرمز.

## الألوان
| اللون | HEX | الاستخدام |
|---|---|---|
| Deep Jade | #093D38 | اللون الرئيسي، النص، الخلفية الداكنة للشعار |
| Smart Emerald | #00B982 | لون العلامة والزخارف |
| Accessible Emerald | #008F68 | نصف الرمز على الخلفية الفاتحة |
| Bright Mint | #42E8B0 | نصف الرمز في الوضع الداكن |
| Fresh Mint | #C7F8DE | خلفية ثانوية |
| Soft White | #F5F9F7 | خلفية Light |
| Dark canvas | #092622 | خلفية Dark |
| Dark surface | #103B35 | البطاقات في Dark |

## الملفات والاستخدام
- logo-ar-light.svg / logo-ar-dark.svg: الشعار العربي الأفقي.
- logo-en-light.svg / logo-en-dark.svg: الشعار الإنجليزي الأفقي.
- mark-*.svg: الرمز المستقل، بخلفية شفافة.
- mono: لون Jade واحد؛ white: أبيض بالكامل.
- app-icon-primary.png و app-icon-light.png: 1024×1024، خلفية مصمتة؛ نظام التشغيل يطبق قناع الزوايا.
- favicon.svg: أيقونة المتصفح.
- qisma.css: متغيرات التصميم وقواعد تبديل الشعار.

## الدمج في Vue / HTML
انسخ SVG إلى public/brand و CSS إلى src/assets، ثم استورد CSS في main.js.

```js
import './assets/qisma.css'
```

```html
<img class="qisma-logo qisma-logo--light" src="/brand/logo-ar-light.svg" alt="قِسمة" />
<img class="qisma-logo qisma-logo--dark" src="/brand/logo-ar-dark.svg" alt="قِسمة" />
```

بدّل data-theme على عنصر html بين light و dark، أو استخدم dark class. اختر logo-en للواجهة الإنجليزية. ضع favicon في public/brand ثم أضف في index.html:

```html
<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg" />
```

استخدم --qisma-bg للخلفية، --qisma-surface للبطاقات، --qisma-text للنص، --qisma-primary للأزرار و--qisma-on-primary لنصها. اللون الزمردي الأصلي للزخارف وليس للنص الصغير على الأبيض؛ استخدم --qisma-link للروابط.

## قواعد الهوية
- مساحة أمان خارج الرسم لا تقل عن 20 وحدة من شبكة الرمز (سماكة الخط).
- حجم الرمز الموصى به 24px فأكثر؛ الشعار الأفقي 155px فأكثر. اختبر 16px في المتصفح قبل الاعتماد.
- لا تمدد الشعار أو تغير زاويته أو تضف ظلالاً أو تدرجات.
- الخط العربي Noto Sans Arabic Bold والإنجليزي DejaVu Sans Bold في هذه النسخة؛ النصوص في ملفات SVG محولة إلى مسارات لتجنب الاعتماد على خطوط الجهاز. يمكن تطوير wordmark مخصص مستقبلاً.
- الجملة التسويقية: اشتراك كامل. سعر مقسوم.

## حالة الإصدار
نسخة تنفيذية رقمية مبنية على التصور المختار؛ تم تعديل الفراغات لتظل القوسان منفصلين واختيار زمردي أغمق للشعار الفاتح. ليست شهادة تسجيل علامة تجارية، ولم تُختبر على التطبيق الفعلي أو جميع الأجهزة.
