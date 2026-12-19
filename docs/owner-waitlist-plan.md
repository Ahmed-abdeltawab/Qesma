# الخطة المنفّذة: قائمة انتظار المُلاك (Owner Supply Waitlist — «شارك باقتك واكسب») — مشروع «قِسمة»

- **الفرع (Branch):** `feat/owner-waitlist`
- **المرجع المواصفاتي:** `qisma-mvp.md` (الميزة **#6**: اختبار جانب المُلاك — Owner Supply Waitlist، دون أي ميزات مؤجلة لـ V2)
- **مرجع الهوية البصرية:** `.impeccable.md` (Luminous Deep-Jade Glassmorphism UI + RTL Arabic + Light/Dark Mode)
- **التزام الحدود المعمارية:** `AGENTS.md` (عدم وجود أي استيرادات متقاطعة بين `src/features/catalog` و`src/features/owner-waitlist`، وإبقاء `src/app/` نحيفاً، وعدم تعديل `src/db/schema.ts`)

---

## 1. سياق النافذة المشترك (`src/components/shared/owner-sheet-context.tsx`)

لربط نقاط الدخول في الكتالوج والتنقل (`FloatingNav`، `OwnerBanner`، `MobileDock`) مع نافذة `OwnerWaitlistSheet` بدون أي استيراد متقاطع بين وحدات الميزات:

- **`OwnerSheetProvider`**: يوفّر الحالة `{ open, openSheet, closeSheet, setOpen }` عبر React Context (`useOwnerSheet`، و`useOptionalOwnerSheet`).
- **دعم الرابط المباشر `?owner=1` مع `cacheComponents: true`**:
  - يفحص `window.location.search` داخل `useEffect` (بدلاً من `useSearchParams()` لتجنب prerender bailout على الصفحة الرئيسية).
  - عند وجود `?owner=1`، يفتح النافذة تلقائياً عبر `setOpen(true)` ويزيل معامل `owner` فقط باستخدام `window.history.replaceState` مع الحفاظ على باقي المعاملات (مثل `?track=...`) و`window.location.hash`.

---

## 2. وحدة قائمة انتظار المُلاك (`src/features/owner-waitlist/`)

تم حذف `src/features/owner-waitlist/.gitkeep` وبناء الملفات التالية:

1. **`src/features/owner-waitlist/types.ts`**
   - `OWNER_SERVICE_PRESETS`: قائمة الاقتراحات السريعة للباقات الشائعة (`YouTube Premium Family`، `Spotify Family`، `Google One (2TB)`، `Microsoft 365 Family`، `Shahid VIP`، `Apple One Family`).
   - أنواع `OwnerWaitlistFieldErrors`، `OwnerWaitlistEntryDto` (`{ serviceName, availableSeats, maskedWhatsapp, notes }` فقط دون تعريض رقم الواتساب الخام أو معرّفات قاعدة البيانات)، `OwnerWaitlistErrorCode`، والاتحاد المميّز `OwnerWaitlistSubmitResult`.
2. **`src/features/owner-waitlist/schemas.ts`**
   - يعتمد على **Zod v4** بصيغة `{ error: "..." }` ويعيد استخدام `normalizeEgyptPhone` من `@/lib/formatters`.
   - `normalizeServiceName`: تقليم المسافات الزائدة وتوحيدها، مع `ownerServiceNameSchema` (من 2 إلى 80 حرفاً).
   - `ownerAvailableSeatsSchema`: تحويل رقمي والتحقق من نطاق المقاعد الصحيح `1..5` (متوافق مع قيد `BETWEEN 1 AND 5` في جدول `owner_waitlist`).
   - `ownerWhatsappSchema`: قبول الأرقام المصرية (بما في ذلك الأرقام العربية الهندية) والتحقق عبر `normalizeEgyptPhone`.
   - `ownerNotesSchema`: اختياري بحد أقصى 300 حرفاً مع تحويل النصوص الفارغة إلى `null`.
   - دوال التحقق في الواجهة (`validateOwnerServiceNameClient`، `validateOwnerPhoneClient`، `validateOwnerNotesClient`) ودالة تنسيق العدد بالعربية `formatArabicSeatsCount`.
3. **`src/features/owner-waitlist/service.ts`** (`"server-only"`)
   - **`OwnerWaitlistServiceError`**: فئة أخطاء منظمة (`status`, `code`, `message`, `fieldErrors`).
   - **محددات المعدل بالنافذة المنزلقة (Sliding-Window Rate Limiters)** مع تنظيف المفاتيح المنتهية عند `store.size > 1000`:
     - حد عنوان الـ IP / العميل (`checkOwnerWaitlistIpRateLimit`): **5 محاولات كل 15 دقيقة**.
     - حد رقم الواتساب (`checkOwnerWaitlistPhoneRateLimit`): **3 محاولات كل 60 دقيقة**.
   - **حقل Honeypot (`website`)**: عند تعبئة الحقل المخفي، يعيد استجابة نجاح اصطناعية دون لمس PostgreSQL أو تسجيل حدث في `funnel_events`.
   - **منع التكرار خلال 24 ساعة + المعاملة الذرية (`db.transaction`)**:
     - يستحوذ أولاً على قفل استشاري على مستوى المعاملة (`pg_advisory_xact_lock(hashtext(...))`) لمفتاح `whatsappE164:lowercase(serviceName)` لمنع التسابق المتزامن تحت مستوى عزل `READ COMMITTED`.
     - يتحقق من وجود سجل لنفس `whatsappE164` ونفس `lower(service_name)` خلال آخر 24 ساعة؛ إن وُجد يعيد `{ alreadyRegistered: true, entry }` ببيانات الطلب الحالي المنقّحة (`notes: null` و`maskedWhatsapp` فقط) دون تسريب أي حقول مخزنة من القاعدة ودون تكرار الصف أو الحدث.
     - وإلا يُدرج السجل في `owner_waitlist` ويسجل حدث `owner_waitlist_submitted` في `funnel_events` (مع `sessionId` أو `anon-<nanoid(12)>` و`metadata: { serviceName, availableSeats }`)، ويعيد `maskedWhatsapp` باستخدام `maskPhone`.
4. **`src/features/owner-waitlist/actions.ts`** (`"use server"`)
   - `submitOwnerWaitlistAction`: يتحقق من الأصل عبر `isAllowedRequestOrigin(await headers())`، ويستخرج مفتاح المعدل عبر `extractClientRateLimitKey`، ويستدعي `createOwnerWaitlistEntry` مع إرجاع استجابات عربية مهيكلة دون رمي أخطاء غير معالجة.
5. **`src/features/owner-waitlist/components/owner-waitlist-sheet.tsx`** (`"use client"`)
   - مبني على `ResponsiveGlassSheet` ويتصل بـ `useOptionalOwnerSheet()` مع دعم `open` / `onOpenChange` الاختيارية.
   - يحفظ/يقرأ `qisma_session_id` في `window.sessionStorage` مع التحقق من أن الطول بين 4 و128 حرفاً.
   - واجهة النموذج بالهوية الزجاجية المتكيفة مع الوضعين الفاتح والداكن وRTL:
     - رسالة ثقة واضحة (*بدون مشاركة كلمة المرور*).
     - شرائح اختيار سريعة (`OWNER_SERVICE_PRESETS`) بأهداف لمس لا تقل عن `44px` على الموبايل (`min-h-11 md:min-h-9`) + حقل اسم الباقة مع التحقق الفوري.
     - محدد بصري للمقاعد (`1..5`) بـ `aria-labelledby="ownerSeatsLabel"` وroving `tabIndex` وأزرار لا يقل ارتفاعها عن `44px` (`min-h-11`) ودعم الأسهم و`Home`/`End` بلوحة المفاتيح مع مراعاة RTL.
     - حقل رقم الواتساب (`dir="ltr"`) وحقل ملاحظات اختياري بعداد أحرف حي (`0 / 300`) وحقل honeypot مخفي (`sr-only`).
   - شاشة تأكيد داخل نفس النافذة بعد الإرسال مع إشعار `sonner`، تعرض حالة السجل (جديد أو مسجّل مسبقاً)، ملخص البيانات مع رقم واتساب مقنّع، وأزرار «إغلاق» و«تسجيل باقة أخرى».

---

## 3. مسار الـ API (`src/app/api/owner-waitlist/route.ts`)

- نقطة `POST /api/owner-waitlist` مع ترويسة `Cache-Control: no-store`:
  1. التحقق من الأصل via `isAllowedRequestOrigin(request.headers, request.url)` ← `403 FORBIDDEN_ORIGIN`.
  2. فحص `Content-Length` وحجم جسم الطلب (`<= 8192` بايت) ← `413 PAYLOAD_TOO_LARGE`.
  3. تحليل JSON بأمان ← `400 INVALID_JSON`.
  4. استدعاء `createOwnerWaitlistEntry` وإرجاع `201 Created` للسجل الجديد أو `200 OK` عند التكرار خلال 24 ساعة، أو ترجمة `OwnerWaitlistServiceError` إلى `400`/`429`.

---

## 4. ربط الصفحة الرئيسية ومكونات الكتالوج

- **`src/features/catalog/components/catalog-shell.tsx`**: إزالة النموذج التجريبي المؤقت وربط `FloatingNav` و`OwnerBanner` و`MobileDock` بدالة `openSheet` من `useOwnerSheet()`.
- **`src/app/page.tsx`**: تغليف `CatalogShell` و`OwnerWaitlistSheet` داخل `OwnerSheetProvider` مع بقاء المسار خفيفاً ومتوافقاً مع `Partial Prerender`.
- **`src/components/shared/floating-nav.tsx`** و **`src/components/shared/mobile-dock.tsx`**: توجيه روابط «شارك باقتك» في المسارات الثانوية (مثل `/track`) إلى `/?owner=1` لفتح نافذة المُلاك مباشرة عند الانتقال للصفحة الرئيسية.
- **`src/features/catalog/components/owner-banner.tsx`**: التحقق من بقاء `id="owner-banner"` والنصوص التسويقية متوافقة مع التسجيل الفعلي.

---

## 5. نتائج التحقق الآلي

تم تشغيل أوامر التحقق التالية بعد التعديلات النهائية ونجحت جميعها بدون أي أخطاء:
- `npx tsc --noEmit`: نجاح بـ **0 أخطاء**.
- `npm run lint`: نجاح بـ **0 أخطاء**.
- `npm run build`: نجاح كامل (`Next.js 16.4.6 Turbopack` مع `Cache Components` و`Partial Prefetching`، وبقاء `/` بوضع `Partial Prerender` وظهور `/api/owner-waitlist` ضمن المسارات الديناميكية).

---

## 6. قائمة الاختبار اليدوي (Manual QA Checklist)

1. **نقاط الفتح والرابط المباشر:**
   - افتح `/` واضغط على زر **«شارك باقتك»** في الشريط العلوي، و**«سجّل مقاعدك»** في `#owner-banner`، وزر **«شارك باقتك»** في شريط الموبايل السفلي.
   - افتح `/?track=family&owner=1#catalog` وتأكد من فتح النافذة تلقائياً وإزالة `owner=1` فقط مع بقاء `track=family` و`#catalog`.
2. **التحقق والإرسال والحفظ في القاعدة:**
   - اختبر إرسال حقول ناقصة أو رقم غير مصري وتأكد من رسائل الخطأ العربية والتركيز على أول حقل خاطئ.
   - اختر باقة من الاقتراحات السريعة، وحدد المقاعد (`1..5`)، وأدخل رقم واتساب مصري (أو بأرقام عربية هندية `٠١٠...`) وملاحظات اختيارية، ثم أرسل وتأكد من شاشة التأكيد وإخفاء الرقم جزئياً (`+2010*****...`) وظهور السجل في لوحة الأدمن (`/admin` ← تبويب «قائمة المُلاك») وتسجيل `owner_waitlist_submitted` في `funnel_events`.
3. **منع التكرار ومحدّدات المعدل والواجهة:**
   - أعد إرسال نفس الباقة والرقم وتأكد من ظهور رسالة «باقتك مسجّلة لدينا بالفعل» دون إنشاء صف مكرر.
   - اختبر `POST /api/owner-waitlist` بحمولة صحيحة (`201`)، ومكررة (`200`)، وحمولة تتجاوز 8KB (`413`)، وتجاوز معدل المحاولات (`429`).
   - راجع العرض على شاشة الموبايل (`390px`) وفي الوضع الداكن (`Dark Mode`).
