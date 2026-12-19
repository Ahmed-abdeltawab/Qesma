"use server";

import { revalidatePath } from "next/cache";
import {
  ensureUserProfile,
  getVerifiedSupabaseUser,
  mapSupabaseUserToAuthUser,
} from "@/features/auth/session";
import {
  OwnerListingServiceError,
  createOwnerListing,
  updateOwnerListing,
} from "./service";
import type {
  CreateOwnerListingResult,
  UpdateOwnerListingResult,
} from "./types";

async function requireAuthenticatedAuthUser() {
  const user = await getVerifiedSupabaseUser();
  if (!user || !user.email) {
    return null;
  }
  return (
    (await ensureUserProfile(user).catch(() => null)) ??
    mapSupabaseUserToAuthUser(user)
  );
}

export async function createOwnerListingAction(
  input: unknown
): Promise<CreateOwnerListingResult> {
  try {
    const authUser = await requireAuthenticatedAuthUser();
    if (!authUser) {
      return { ok: false, error: "يجب تسجيل الدخول أولاً لمشاركة باقتك." };
    }

    const listing = await createOwnerListing(authUser, input);
    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${listing.planSlug}`);
    revalidatePath("/account");
    revalidatePath("/admin");

    return { ok: true, listing };
  } catch (err) {
    if (err instanceof OwnerListingServiceError) {
      return {
        ok: false,
        error: err.message,
        fieldErrors: err.fieldErrors,
      };
    }
    console.error("createOwnerListingAction failed:", err);
    return {
      ok: false,
      error: "تعذر نشر الباقة حالياً. حاول مرة أخرى.",
    };
  }
}

export async function updateOwnerListingAction(
  input: unknown
): Promise<UpdateOwnerListingResult> {
  try {
    const authUser = await requireAuthenticatedAuthUser();
    if (!authUser) {
      return { ok: false, error: "يجب تسجيل الدخول أولاً." };
    }

    const listing = await updateOwnerListing(authUser.id, input);
    revalidatePath("/");
    revalidatePath("/plans");
    revalidatePath(`/plans/${listing.planSlug}`);
    revalidatePath("/account");
    revalidatePath("/admin");

    return { ok: true, listing };
  } catch (err) {
    if (err instanceof OwnerListingServiceError) {
      return { ok: false, error: err.message };
    }
    console.error("updateOwnerListingAction failed:", err);
    return {
      ok: false,
      error: "تعذر تحديث الباقة حالياً. حاول مرة أخرى.",
    };
  }
}
