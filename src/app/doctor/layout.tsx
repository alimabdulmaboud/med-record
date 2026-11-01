import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "لوحة تحكم الطبيب — بصحة",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
