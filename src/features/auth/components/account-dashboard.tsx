import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  LogOut,
  Mail,
  PackageOpen,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import type { OrderStatus } from "@/db/schema";
import { formatEgp } from "@/lib/formatters";
import { logoutAction } from "../actions";
import type { AccountDashboardData } from "../types";

const ORDER_STATUS_DISPLAY: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending_review: {
    label: "قيد المراجعة",
    badgeClass:
      "border-(--status-pending-border) bg-(--status-pending-bg) text-(--status-pending-ink)",
  },
  payment_verified: {
    label: "تم تأكيد الدفع",
    badgeClass:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  invite_sent: {
    label: "تم إرسال الدعوة",
    badgeClass:
      "border-(--status-info-border) bg-(--status-info-bg) text-(--status-info-ink)",
  },
  active: {
    label: "نشط",
    badgeClass:
      "border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)",
  },
  rejected: {
    label: "مرفوض",
    badgeClass:
      "border-(--danger-border) bg-(--danger-bg) text-(--danger-ink)",
  },
  cancelled: {
    label: "ملغي",
    badgeClass:
      "border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)",
  },
};

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

interface AccountDashboardProps {
  data: AccountDashboardData;
}

export function AccountDashboard({ data }: AccountDashboardProps) {
  const { user, orders } = data;
  const activeOrdersCount = orders.filter((o) => o.status === "active").length;

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="pointer-events-none sticky top-0 z-30 px-3 pt-3 md:px-6 md:pt-4">
        <header className="qisma-glass-nav pointer-events-auto mx-auto flex min-h-[60px] max-w-[1120px] items-center justify-between gap-2 rounded-[22px] px-3 py-1.5 md:min-h-16 md:rounded-full md:ps-3.5 md:pe-2.5">
          <Link
            href="/"
            aria-label="قِسمة — الصفحة الرئيسية"
            className="inline-flex min-h-11 shrink-0 items-center rounded-full px-1"
          >
            <BrandLogo size="md" />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-primary) transition-colors hover:border-(--border-strong) md:text-sm"
            >
              <span>تصفح الباقات</span>
            </Link>

            <ThemeToggle />

            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-(--border-subtle) bg-(--surface-subtle) px-3.5 text-xs font-semibold text-(--ink-secondary) transition-colors hover:border-(--danger-border) hover:bg-(--danger-bg) hover:text-(--danger-ink) md:text-sm"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>خروج</span>
              </button>
            </form>
          </div>
        </header>
      </div>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[920px] flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:px-6 md:pt-8"
      >
        <section
          aria-labelledby="account-profile-heading"
          className="qisma-glass-featured rounded-(--qisma-radius-lg) p-5 md:p-7"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-(--mint-border) bg-(--mint-soft) text-(--mint-ink)">
                <UserCheck className="size-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-(--qisma-accent)">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    <span>حساب المشترك</span>
                  </span>
                  {user.emailConfirmed && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-(--mint-border) bg-(--mint-soft) px-2.5 py-0.5 text-[0.7rem] font-semibold text-(--mint-ink)">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                      <span>بريد موثق</span>
                    </span>
                  )}
                </div>

                <h1
                  id="account-profile-heading"
                  className="mt-1 mb-1 text-xl font-bold text-(--ink-primary)"
                >
                  أهلاً، {user.fullName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-(--ink-secondary)">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5 text-(--ink-muted)" aria-hidden="true" />
                    <span dir="ltr" className="font-[family-name:var(--font-num)]">
                      {user.email}
                    </span>
                  </span>

                  {user.whatsappE164 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone
                        className="size-3.5 text-(--ink-muted)"
                        aria-hidden="true"
                      />
                      <span dir="ltr" className="font-[family-name:var(--font-num)]">
                        {user.whatsappE164}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Compact 2-Metric Mini Summary */}
            <div className="grid grid-cols-2 gap-2.5 sm:shrink-0">
              <div className="qisma-glass-recessed flex flex-col gap-0.5 rounded-(--qisma-radius-sm) px-4 py-2.5 text-center">
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] text-xl font-bold text-(--ink-primary) tabular-nums"
                >
                  {orders.length}
                </span>
                <span className="text-[0.72rem] font-medium text-(--ink-muted)">
                  إجمالي الطلبات
                </span>
              </div>

              <div className="qisma-glass-recessed flex flex-col gap-0.5 rounded-(--qisma-radius-sm) px-4 py-2.5 text-center">
                <span
                  dir="ltr"
                  className="font-[family-name:var(--font-num)] text-xl font-bold text-(--qisma-accent) tabular-nums"
                >
                  {activeOrdersCount}
                </span>
                <span className="text-[0.72rem] font-medium text-(--ink-muted)">
                  اشتراكات نشطة
                </span>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="account-orders-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                id="account-orders-heading"
                className="m-0 text-lg font-bold text-(--ink-primary)"
              >
                طلباتي واشتراكاتي
              </h2>
              <p className="mt-0.5 mb-0 text-xs text-(--ink-muted)">
                تظهر هنا الطلبات المسجلة بحسابك أو المرتبطة ببريدك الإلكتروني الموثق.
              </p>
            </div>
            <Link
              href="/#catalog"
              className="qisma-btn-primary min-h-11 px-4 text-xs font-bold no-underline"
            >
              <span>اشتراك جديد</span>
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="qisma-glass-card flex flex-col items-center gap-3 rounded-(--qisma-radius-lg) p-8 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-(--border-subtle) bg-(--surface-subtle) text-(--ink-muted)">
                <PackageOpen className="size-6" aria-hidden="true" />
              </span>
              <h3 className="m-0 text-base font-bold text-(--ink-primary)">
                لا توجد طلبات مسجلة حتى الآن
              </h3>
              <p className="m-0 max-w-[380px] text-sm text-(--ink-muted)">
                اختر الباقة المناسبة لك وادفع بسهولة عبر إنستاباي أو فودافون كاش
                بدون مشاركة كلمة مرور.
              </p>
              <Link
                href="/#catalog"
                className="qisma-btn-primary mt-1 min-h-11 px-6 text-sm font-bold no-underline"
              >
                <span>تصفح الباقات</span>
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-3">
              {orders.map((order) => {
                const statusInfo = ORDER_STATUS_DISPLAY[order.status];
                return (
                  <article
                    key={order.id}
                    className="qisma-glass-card qisma-glass-card-hover flex flex-col gap-3 rounded-(--qisma-radius-md) p-4 sm:flex-row sm:items-center sm:justify-between md:p-5"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          dir="ltr"
                          className="rounded-md border border-(--border-subtle) bg-(--surface-subtle) px-2 py-0.5 font-[family-name:var(--font-num)] text-xs font-bold text-(--ink-primary)"
                        >
                          {order.orderCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
                        >
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-current"
                          />
                          <span>{statusInfo.label}</span>
                        </span>
                      </div>

                      <h3 className="m-0 text-base font-bold text-(--ink-primary)">
                        {order.planNameSnapshot}
                        <span className="ms-2 text-xs font-medium text-(--ink-muted)">
                          ({order.tierLabelSnapshot})
                        </span>
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-(--ink-muted)">
                        <span>تاريخ الطلب: {formatArabicDate(order.createdAt)}</span>
                        {order.expiresAt && (
                          <span className="inline-flex items-center gap-1 text-(--mint-ink)">
                            <CalendarClock
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <span>
                              ينتهي في: {formatArabicDate(order.expiresAt)}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-(--border-subtle) pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <div
                        dir="ltr"
                        className="font-[family-name:var(--font-num)] text-lg font-bold text-(--ink-primary) tabular-nums"
                      >
                        {formatEgp(order.amountEgp)}{" "}
                        <span className="text-xs font-semibold text-(--ink-muted)">
                          ج.م
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
