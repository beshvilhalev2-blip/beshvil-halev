"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const AiAssistant = dynamic(() => import("@/app/components/ai-assistant/ai-assistant"), {
  ssr: false,
  loading: () => null,
});

export default function AiAssistantLazy() {
  const pathname = usePathname();

  // The floating button would cover the planner's form fields on phones.
  if (pathname === "/trip-planner") return null;

  return <AiAssistant />;
}
