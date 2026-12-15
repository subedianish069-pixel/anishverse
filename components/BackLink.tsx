"use client";

import { useRouter } from "next/navigation";

export default function BackLink({ className }: { className?: string }) {
  const router = useRouter();

  function goBack() {
    // Go back to the page you came from. If there is none, go to Discover.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  return (
    <button type="button" onClick={goBack} className={className}>
      ← Back
    </button>
  );
}