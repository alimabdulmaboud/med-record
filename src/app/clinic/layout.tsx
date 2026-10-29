import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "بوابة العيادات والمراكز الطبية — MySeha",
  description: "بوابة إدارة العيادات والمراكز الطبية: تنظيم المواعيد، الطابور اللحظي، الكشوفات التخصصية والروشتات الإلكترونية.",
  alternates: {
    canonical: canonicalUrl("/clinic"),
  },
};

export default function ClinicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
