import { requireCompletedOnboarding } from "@/lib/dal/auth";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireCompletedOnboarding();
  return children;
}
