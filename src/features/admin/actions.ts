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
  type ToggleOwnerListingStatusInput,
  type ToggleWaitlistContactedInput,
  type TransitionOrderStatusInput,
  type UpdateOrderMetadataInput,
} from "./schemas";
import {
  AdminServiceError,
  setAdminOwnerListingStatus,
  setOwnerWaitlistContacted,
  transitionAdminOrderStatus,
  updateAdminOrderMetadata,
} from "./service";
import type { AdminOrderDetail } from "./types";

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

export type AdminWaitlistActionResult =
  | { ok: true; id: string; contactedAt: string | null }
  | { ok: false; error: string };

export async function toggleWaitlistContactedAction(
  input: ToggleWaitlistContactedInput
): Promise<AdminWaitlistActionResult> {
  try {
    await assertAdminSession();
    const result = await setOwnerWaitlistContacted(input.id, input.contacted);
    revalidatePath("/admin");
    return { ok: true, id: result.id, contactedAt: result.contactedAt };
  } catch (err) {
    if (err instanceof AdminAuthError || err instanceof AdminServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("toggleWaitlistContactedAction failed:", err);
    return {
      ok: false,
      error: "تعذر تحديث حالة التواصل. يرجى المحاولة مجدداً.",
    };
  }
}

export type AdminOwnerListingActionResult =
  | {
      ok: true;
      id: string;
      status: "active" | "paused" | "full" | "pending_review";
    }
  | { ok: false; error: string };

export async function toggleOwnerListingStatusAction(
  input: ToggleOwnerListingStatusInput
): Promise<AdminOwnerListingActionResult> {
  try {
    await assertAdminSession();
    const result = await setAdminOwnerListingStatus(input.id, input.status);
    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath("/admin");
    return { ok: true, id: result.id, status: result.status };
  } catch (err) {
    if (err instanceof AdminAuthError || err instanceof AdminServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("toggleOwnerListingStatusAction failed:", err);
    return {
      ok: false,
      error: "تعذر تحديث حالة العرض. يرجى المحاولة مجدداً.",
    };
  }
}
