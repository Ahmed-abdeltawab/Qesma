export const TEST_AUTH_EMAIL_DOMAIN = "@qesma.test" as const;

export interface TestAccountSpec {
  key: string;
  role: "subscriber" | "owner";
  email: string;
  fullName: string;
  whatsappE164: string;
}

export const TEST_ACCOUNTS: readonly TestAccountSpec[] = [
  {
    key: "subscriber-1",
    role: "subscriber",
    email: "subscriber-1@qesma.test",
    fullName: "أحمد المشترك (Test 1)",
    whatsappE164: "+201000000101",
  },
  {
    key: "subscriber-2",
    role: "subscriber",
    email: "subscriber-2@qesma.test",
    fullName: "سارة المشتركة (Test 2)",
    whatsappE164: "+201000000102",
  },
  {
    key: "subscriber-3",
    role: "subscriber",
    email: "subscriber-3@qesma.test",
    fullName: "يوسف المشترك (Test 3)",
    whatsappE164: "+201000000103",
  },
  {
    key: "owner-1",
    role: "owner",
    email: "owner-1@qesma.test",
    fullName: "كريم صاحب الباقة (Test 1)",
    whatsappE164: "+201000000201",
  },
  {
    key: "owner-2",
    role: "owner",
    email: "owner-2@qesma.test",
    fullName: "منى صاحبة الباقة (Test 2)",
    whatsappE164: "+201000000202",
  },
  {
    key: "owner-3",
    role: "owner",
    email: "owner-3@qesma.test",
    fullName: "عمر صاحب الباقة (Test 3)",
    whatsappE164: "+201000000203",
  },
] as const;

export function resolveTestAccount(raw: string): TestAccountSpec | null {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  return (
    TEST_ACCOUNTS.find(
      (account) => account.key === normalized || account.email === normalized
    ) ?? null
  );
}
