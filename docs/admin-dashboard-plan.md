# الخطة المنفّذة: لوحة تحكم الأدمن (Admin Concierge Dashboard) — مشروع «قِسمة»

- **الفرع (Branch):** `feat/admin-dashboard` (مُفرّع ومُعاد ترتيبه على أحدث `master` عند `fa845a1`)
- **مسار الـ Worktree:** `f:\projects\Qesma\qesma-dev\.worktrees\feat-admin-dashboard`
- **المرجع المواصفاتي:** `qisma-mvp.md` (الميزة **#5**: Admin Concierge Dashboard، دون أي ميزات مؤجلة لـ V2)
- **مرجع الهوية البصرية:** `.impeccable.md` (Calm Fintech Glassmorphism UI + RTL Arabic + Light/Dark Mode)

---

## 1. إعداد بيئة العمل المعزولة (Git Worktree)

تم عزل العمل تماماً عن فرع `feat/checkout-flow` في المجلد الرئيسي للمشروع:
1. إضافة `.worktrees/` إلى `.git/info/exclude` وإلى `.gitignore` في فرع `feat/admin-dashboard`.
2. إنشاء الـ worktree من `master` على فرع `feat/admin-dashboard`:
   ```powershell
   git worktree add .worktrees/feat-admin-dashboard -b feat/admin-dashboard master
   ```
3. نسخ `.env.local` إلى داخل الـ worktree وتشغيل `npm ci` و`npx next typegen` و`npx tsc --noEmit` و`npm run lint` للتحقق من نظافة خط الأساس.
4. حذف ملف `.gitkeep` من `src/features/admin/`.

---

## 2. توحيد متغيرات الألوان في `src/app/globals.css`

بما أن فرع `master` لم يكن يحتوي على متغيرات حالات التنبيه والرفض، أُضيفت بنفس التسمية والقيم المعتمدة في المشروع لضمان عدم حدوث تعارض عند الدمج، مع إضافة متغيرات `--status-info-*` لحالات التحقق وإرسال الدعوة:

- **الوضع الفاتح (`:root, .light, [data-theme="light"]`):**
  - `--danger-ink`, `--danger-bg`, `--danger-border`
  - `--status-pending-bg`, `--status-pending-border`, `--status-pending-ink`
  - `--status-info-bg`, `--status-info-border`, `--status-info-ink`
- **الوضع الداكن (`.dark, [data-theme="dark"]`):**
  - القيم الداكنة المقابلة للمتغيرات نفسها.

---

## 3. المصادقة وحماية المسارات (Next.js 16 `proxy.ts` + `cacheComponents: true`)

نظراً لتفعيل `cacheComponents: true` في `next.config.ts` واعتماد Next.js 16 لملف `src/proxy.ts` بدلاً من `middleware.ts`:

```text
الطلب إلى /admin/* أو /api/admin/*
  └── src/proxy.ts (فحص تفاؤلي لتوقيع الكوكي + X-Robots-Tag: noindex, nofollow)
        ├── غير مصرح: تحويل إلى /admin/login أو إرجاع 401 JSON لـ /api/admin/*
        └── مصرح: يمر إلى Route Handler / Server Action / Page داخل <Suspense>
              └── assertAdminSession() / requireAdminSession() (تحقق عميق في DAL)
```

### الملفات المنشأة:
1. **`src/features/admin/session-token.ts`**
   - كوكي الجلسة: `qisma_admin_session` بصلاحية 7 أيام (`60 * 60 * 24 * 7` ثانية).
   - توقيع وتحقق عبر Web Crypto API (`HMAC-SHA256`) بصيغة `<base64url(payload)>.<base64url(signature)>` ليعمل بسلاسة في كل من `src/proxy.ts` وبيئة Node.js.
2. **`src/features/admin/auth.ts`** (`"server-only"`)
   - `verifyAdminPassword`: مقارنة بزمن ثابت عبر `SHA-256` و`crypto.timingSafeEqual` مع `ADMIN_PASSWORD`.
   - Rate Limiter في الذاكرة لمحاولات تسجيل الدخول: حد أقصى **5 محاولات فاشلة** لكل عميل خلال **15 دقيقة** باستخدام `extractClientRateLimitKey` من `src/lib/request-ip.ts` (تفضيل ترويسات البروكسي الموثوقة ومنع تزوير `X-Forwarded-For`).
   - إدارة كوكي `HttpOnly` (`sameSite: "lax"`, `secure` في الإنتاج).
   - دوال DAL: `getAdminSession()`, `requireAdminSession()`, `assertAdminSession()`, و`AdminAuthError` (`401`).
3. **`src/proxy.ts`**
   - `matcher: ["/admin/:path*", "/api/admin/:path*"]`.
   - يحمي جميع مسارات `/admin/*` و`/api/admin/*` ويحقن `X-Robots-Tag: noindex, nofollow`.

---

## 4. المنطق التجاري، آلة الحالات، الإيصالات، وواتساب

1. **`src/features/admin/types.ts`**
   - أنواع `AdminTab` (`orders` | `waitlist` | `metrics`)، `AdminOrderListItem`، `AdminOrderDetail`، `AdminOrdersKpi`، `AdminWaitlistItem`، `AdminMvpMetrics`، و`AdminDashboardPayload`.
2. **`src/features/admin/status-transitions.ts`**
   - `ALLOWED_STATUS_TRANSITIONS`:
     - `pending_review` ← `payment_verified`, `invite_sent`, `active`, `rejected`, `cancelled`
     - `payment_verified` ← `invite_sent`, `active`, `rejected`, `cancelled`
     - `invite_sent` ← `active`, `rejected`, `cancelled`
     - `active` ← `cancelled`
     - `rejected` ← `pending_review`, `cancelled`
     - `cancelled` ← `pending_review`
   - `ORDER_STATUS_META` (التسميات والأزرار والألوان الدلالية بالعربية)، `REJECTION_REASON_PRESETS`، و`computeDefaultExpiresAt(activatedAt, durationDays)`.
3. **`src/features/admin/schemas.ts`**
   - مخططات Zod v4: `adminLoginSchema`, `orderIdSchema`, `transitionOrderStatusSchema` (مع إلزام `rejectionReason` عند الانتقال إلى `rejected`), `updateOrderMetadataSchema`, و`toggleWaitlistContactedSchema`.
4. **`src/features/admin/whatsapp-templates.ts`**
   - `buildOrderWhatsAppUrl`: يولّد روابط `https://wa.me/<digits>?text=...` جاهزة لقوالب: `invite_sent`، `active`، `renewal_reminder`، `rejected`، و`general` متضمنة رقم الطلب والباقة والإيميل ورابط التتبع `/track/<token>`.
   - `buildWaitlistWhatsAppUrl`: رسالة تواصل أولية مع أصحاب الباقات في قائمة الانتظار.
5. **`src/features/admin/metrics-calculator.ts`** و **`src/features/admin/queries.ts`** (`"server-only"`)
   - `metrics-calculator.ts`: دوال نقية مشتركة (`computeAdminKpi`، `computeAdminMetrics`) لضمان تطابق مؤشرات السيرفر مع التحديث الفوري في الواجهة، وحساب نسبة التجديد على مستوى العملاء الفريدين.
   - قراءات Drizzle مباشرة غير مخبأة في الكاش بعد التحقق من `assertAdminSession()`:
     - `getAdminDashboardPayload()`: يجلب الطلبات وقائمة المُلاك وأحداث `funnel_events`، ويحسب مؤشرات الشريط العلوي ومؤشرات الفرضيات الأربع للـ MVP.
     - `getAdminOrderDetail(orderId)`: يجلب تفاصيل الطلب الكاملة مع رقم الطلب الأصلي للتجديد وسجل `order_status_events`.
     - `getAdminOrderReceipt(orderId)`: يجلب ملف الإيصال من حاوية `receipts` الخاصة مع فحص الصلاحية ونوع الملف.
6. **`src/features/admin/service.ts`** (`"server-only"`)
   - `transitionAdminOrderStatus`: ينفذ التحديث داخل `db.transaction()` مع قفل تفاؤلي على الحالة (`and(eq(orders.id, ...), eq(orders.status, ...))` وإرجاع `409 Conflict` عند التزامن) وضبط/تنظيف الطوابع الزمنية المطلوبة وإدراج سجل في `order_status_events`.
   - `updateAdminOrderMetadata`: تحديث `fulfillmentAccountLabel` و`adminNote` وتعديل `expiresAt` للطلبات النشطة.
   - `setOwnerWaitlistContacted`: تحديث `contactedAt` في جدول `owner_waitlist`.
7. **`src/features/admin/actions.ts`** (`"use server"`)
   - `adminLoginAction`, `adminLogoutAction`, `transitionOrderStatusAction`, `updateOrderMetadataAction`, و`toggleWaitlistContactedAction`.
8. **مسارات الـ API المحمية:**
   - `src/app/api/admin/orders/[id]/route.ts`: إرجاع تفاصيل الطلب الكاملة (`GET`).
   - `src/app/api/admin/orders/[id]/receipt/route.ts`: بث صورة الإيصال عبر `getAdminOrderReceipt` مع ترويسات `Cache-Control: private, no-store, max-age=0`، `X-Content-Type-Options: nosniff`، و`Content-Security-Policy: default-src 'none'; sandbox` دون كشف أي روابط موقّعة أو مفاتيح للمتصفح.

---

## 5. واجهة لوحة التحكم وصفحات App Router

### مكوّنات الواجهة (`src/features/admin/components/`)
- أداة النسخ المشتركة `src/lib/clipboard.ts`: نسخ نص إلى الحافظة مع بديل `execCommand` المتوافق مع iOS وSafari.
- `admin-status-badge.tsx`: شارات الحالة الدلالية + تنبيه `ينتهي قريباً` / `منتهي`.
- `admin-login-form.tsx`: بطاقة زجاجية بسيطة لتسجيل الدخول مع إظهار/إخفاء كلمة المرور و`useActionState`.
- `admin-nav.tsx`: شريط تنقل زجاجي عائم (Floating Glass Pill) بشعار قِسمة، تبويبات (`الطلبات`، `قائمة المُلاك`، `المؤشرات`)، زر تحديث، مبدّل الوضع الليلي/النهاري، وزر تسجيل الخروج.
- `admin-kpi-strip.tsx`: 4 بطاقات KPI بأرقام `Instrument Sans` (`tabular-nums`) قابلة للضغط لتصفية الطلبات (بما في ذلك فلتر `in_progress` لقيد التفعيل).
- `admin-orders-panel.tsx`: شريط بحث وفلاتر الحالة (بما فيها `قيد التفعيل`) والمسار، مع جدول للديسكتوب وبطاقات للموبايل، وأزرار نسخ الإيميل وواتساب سريعة على كلا العرضين.
- `admin-order-sheet.tsx`: نافذة Concierge مبنية على `ResponsiveGlassSheet` تضم:
  - معاينة صورة الإيصال مع Lightbox متداخل (Base UI `DialogPrimitive`) يغلق بـ `Esc` بشكل مستقل.
  - أزرار نسخ سريعة (الإيميل، الواتساب، رابط التتبع `/track/<token>`).
  - حقول `حساب التفعيل` (`fulfillmentAccountLabel`)، `تاريخ انتهاء الاشتراك`، و`ملاحظة داخلية للأدمن`.
  - أزرار تحديث الحالة وواجهة سبب الرفض باقتراحات جاهزة.
  - أزرار قوالب `wa.me` وسجل تغييرات الحالة (`order_status_events`).
- `admin-waitlist-panel.tsx`: عرض سجلات `owner_waitlist` مع زر `تم التواصل` ورابط واتساب مباشر.
- `admin-metrics-panel.tsx`: 4 بطاقات لقياس فرضيات الـ MVP (الإيرادات والهامش، توزيع المسارات العائلي vs AI الشهري vs AI المؤقت، التجديد وقائمة المُلاك، ومسار `funnel_events`).
- `admin-dashboard-shell.tsx`: المنسق الرئيسي للتبويبات والتحديثات الفورية.
- `admin-dashboard-skeleton.tsx`: واجهة التحميل الزجاجية أثناء البث داخل `<Suspense>`.

### صفحات App Router (`src/app/admin/`)
- `src/app/admin/layout.tsx`: تخطيط اللوحة مع `robots: { index: false, follow: false }` (بدون استدعاء `cookies()` في المستوى الأعلى).
- `src/app/admin/page.tsx`: يغلف `AdminDashboardLoader` بـ `<React.Suspense fallback={<AdminDashboardSkeleton />}>`.
- `src/app/admin/loading.tsx` و`src/app/admin/error.tsx`.
- `src/app/admin/login/page.tsx`: يغلف `AdminLoginGate` بـ `<React.Suspense>` ويعرض `AdminLoginForm`.

---

## 6. نتائج التحقق والاختبار الآلي

داخل `f:\projects\Qesma\qesma-dev\.worktrees\feat-admin-dashboard`:
- `npx tsc --noEmit`: نجاح بـ **0 أخطاء**.
- `npm run lint`: نجاح بـ **0 أخطاء**.
- `npm run build`: نجاح كامل (`Next.js 16.4.6 Turbopack` مع `Cache Components` و`Partial Prefetching` و`Proxy`).
- فحص نقاط النهاية على السيرفر المحلي `http://localhost:4828`:
  - `GET /admin` بدون كوكي ← `307` (تحويل إلى `/admin/login`) مع `X-Robots-Tag: noindex, nofollow`.
  - `GET /api/admin/orders/00000000-0000-0000-0000-000000000000/receipt` بدون كوكي ← `401` مع `X-Robots-Tag: noindex, nofollow`.
  - `GET /admin/login` ← `200` مع `X-Robots-Tag: noindex, nofollow`.

---

## 7. قائمة الاختبار اليدوي (Manual QA Checklist)

1. **تسجيل الدخول والحماية:**
   - افتح `http://localhost:4828/admin` وتأكد من التحويل إلى `/admin/login`.
   - أدخل كلمة مرور خاطئة وتأكد من ظهور رسالة الخطأ العربية.
   - سجّل الدخول بكلمة المرور الصحيحة (`ADMIN_PASSWORD` من `.env.local`).
2. **إدارة الطلبات:**
   - اختبر بطاقات الـ KPI، وفلاتر الحالة والمسار، والبحث بكود الطلب أو الإيميل.
   - افتح أي طلب وتأكد من تحميل صورة الإيصال وإمكانية تكبيرها وإغلاقها بـ `Esc`.
   - حدّث `حساب التفعيل` والملاحظات واحفظها، ثم اختبر انتقال الحالة (`تأكيد الدفع` ← `تم إرسال الدعوة` ← `تفعيل الاشتراك`) وتحقق من حساب `تاريخ انتهاء الاشتراك` وظهور السجل في `سجل تغييرات الحالة`.
   - جرّب **رفض الطلب** مع اختيار سبب رفض، وجرّب أزرار `wa.me` للتأكد من نص الرسالة ورابط التتبع.
3. **التبويبات والتجاوب:**
   - راجع تبويب **قائمة المُلاك** (تبديل `تم التواصل` وفتح واتساب) وتبويب **المؤشرات**.
   - تأكد من سلامة العرض على الموبايل (`390px`) والوضع الليلي (`Dark Mode`) ثم اختبر زر **خروج**.
