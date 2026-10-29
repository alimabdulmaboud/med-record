import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "إنشاء حساب عائلي — MySeha",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
