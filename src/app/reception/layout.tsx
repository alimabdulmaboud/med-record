import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "شاشة الاستقبال والمواعيد — MySeha",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReceptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
