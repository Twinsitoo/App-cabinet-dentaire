import type { Metadata } from "next";
import { DemoShell } from "@/components/demo/shell";

export const metadata: Metadata = {
  title: "Démo interactive",
  robots: { index: false },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <DemoShell>{children}</DemoShell>;
}
