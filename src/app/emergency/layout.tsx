import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "بطاقة الطوارئ الطبية — MySeha",
  robots: {
    index: false,
    follow: false,
  },
};

export default function EmergencyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
