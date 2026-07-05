export type NavItem = {
  href: string;
  label: string;
  description: string;
};

export const marketingNav: NavItem[] = [
  {
    href: "/chat",
    label: "AI Chat",
    description: "Masuk ke antarmuka percakapan utama Jeevana.",
  },
  {
    href: "/life-feed",
    label: "Life Feed",
    description: "Lihat rangkaian aktivitas, finansial, dan insight terbaru.",
  },
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "Pantau ringkasan hidup, reminder, dan kesehatan kebiasaan.",
  },
];

export const appNav: NavItem[] = [
  {
    href: "/activities",
    label: "Activities",
    description: "Lihat, filter, dan analisis catatan aktivitas pengguna.",
  },
  {
    href: "/calendar",
    label: "Calendar",
    description: "Visualisasi timeline reminder dan aktivitas per tanggal.",
  },
  {
    href: "/finance",
    label: "Finance",
    description: "Pondasi untuk income, expense, dan tren keuangan.",
  },
  {
    href: "/habits",
    label: "Habits",
    description: "Bangun, lacak, dan pertahankan rutinitas kebiasaan harian.",
  },
  {
    href: "/insights",
    label: "Insights",
    description: "Analitik lintas domain untuk membaca kesehatan hidup holistik.",
  },
  {
    href: "/life-logs",
    label: "Life Logs",
    description: "Indeks data hidup lintas domain dari semua modul.",
  },
  {
    href: "/memory-center",
    label: "Memory Center",
    description: "Lihat konteks onboarding dan memori turunan dari chat AI.",
  },
  {
    href: "/reminders",
    label: "Reminders",
    description: "Kelola reminder, recurring task, dan automasi jadwal.",
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Kelola profil, export data, dan kontrol privasi akun.",
  },
  {
    href: "/admin",
    label: "Admin",
    description: "Area observability dan kontrol operasional internal.",
  },
];

const protectedPrefixes = [
  "/chat",
  "/life-feed",
  "/dashboard",
  "/life-logs",
  "/activities",
  "/habits",
  "/reminders",
  "/finance",
  "/insights",
  "/memory-center",
  "/calendar",
  "/settings",
  "/admin",
] as const;

export function isProtectedPath(pathname: string) {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
