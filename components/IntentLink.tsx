"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps, type FocusEvent, type PointerEvent, type ReactNode } from "react";

type IntentLinkProps = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: string;
  children: ReactNode;
};

export default function IntentLink({ href, children, onFocus, onPointerEnter, ...props }: IntentLinkProps) {
  const router = useRouter();
  const prefetched = useRef(false);
  const prefetch = () => {
    if (prefetched.current) return;
    prefetched.current = true;
    router.prefetch(href);
  };
  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    onFocus?.(event);
    prefetch();
  };
  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    onPointerEnter?.(event);
    prefetch();
  };

  return (
    <Link {...props} href={href} prefetch={false} onFocus={handleFocus} onPointerEnter={handlePointerEnter}>
      {children}
    </Link>
  );
}
