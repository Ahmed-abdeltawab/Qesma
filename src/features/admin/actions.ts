"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AdminAuthError,
  assertAdminSession,
  checkAdminLoginRateLimit,
  clearAdminLoginFailures,
  clearAdminSessionCookie,
  createAdminSessionCookie,
  getRequestClientIp,
  recordAdminLoginFailure,
  verifyAdminPassword,
} from "./auth";
import {
  adminLoginSchema,
  type ReviewOwnerListingInput,
  type TransitionOrderStatusInput,
  type UpdateOrderMetadataInput,
} from "./schemas";
import {
  AdminServiceError,
  reviewAdminOwnerListing,
  transitionAdminOrderStatus,
  updateAdminOrderMetadata,
} from "./service";
import type { AdminOrderDetail, AdminOwnerListingItem } from "./types";

export interface AdminLoginState {
  error: string | null;
}

export async function adminLoginAction(
  _prevState: AdminLoginState,
  formData: FormData
): Promise<AdminLoginState> {
  const ip = await getRequestClientIp();
  if (!checkAdminLoginRateLimit(ip)) {
    return {
      error:
        "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.",
    };
  }

  const rawPassword = formData.get("password");
  const parsed = adminLoginSchema.safeParse({
    password: typeof rawPassword === "string" ? rawPassword : "",
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message || "يرجى إدخال كلمة مرور الأدمن.",
    };
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    recordAdminLoginFailure(ip);
    return {
      error: "كلمة المرور غير صحيحة.",
    };
  }

  clearAdminLoginFailures(ip);
  await createAdminSessionCookie();
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}

export type AdminOrderActionResult =
  | { ok: true; order: AdminOrderDetail }
  | { ok: false; error: string };

export async function transitionOrderStatusAction(
  input: TransitionOrderStatusInput
): Promise<AdminOrderActionResult> {
  try {
    await assertAdminSession();
    const order = await transitionAdminOrderStatus(input);
    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath("/account");
    revalidatePath("/admin");
    return { ok: true, order };
  } catch (err) {
    if (err instanceof AdminAuthError || err instanceof AdminServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("transitionOrderStatusAction failed:", err);
    return { ok: false, error: "تعذر تحديث حالة الطلب. يرجى المحاولة مجدداً." };
  }
}

export async function updateOrderMetadataAction(
  input: UpdateOrderMetadataInput
): Promise<AdminOrderActionResult> {
  try {
    await assertAdminSession();
    const order = await updateAdminOrderMetadata(input);
    revalidatePath("/admin");
    return { ok: true, order };
  } catch (err) {
    if (err instanceof AdminAuthError || err instanceof AdminServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("updateOrderMetadataAction failed:", err);
    return {
      ok: false,
      error: "تعذر حفظ بيانات التشغيل. يرجى المحاولة مجدداً.",
    };
  }
}

export type AdminReviewListingActionResult =
  | { ok: true; listing: AdminOwnerListingItem }
  | { ok: false; error: string };

export async function reviewOwnerListingAction(
  input: ReviewOwnerListingInput
): Promise<AdminReviewListingActionResult> {
  try {
    await assertAdminSession();
    const listing = await reviewAdminOwnerListing(input);
    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${listing.planSlug}`);
    revalidatePath("/account");
    revalidatePath("/admin");
    return { ok: true, listing };
  } catch (err) {
    if (err instanceof AdminAuthError || err instanceof AdminServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("reviewOwnerListingAction failed:", err);
    return {
      ok: false,
      error: "تعذر حفظ قرار المراجعة. يرجى المحاولة مجدداً.",
    };
  }
}
