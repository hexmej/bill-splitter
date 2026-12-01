"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/useUser";
import ThemeToggle from "./ThemeToggle";

export default function SiteNav() {
  const user = useUser();
  const pathname = usePathname();
  const router = useRouter();

  const logOut = async () => {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const link = (href: string, label: string) => (
    <Link href={href} className={pathname === href ? "nav-link current" : "nav-link"}>
      {label}
    </Link>
  );

  return (
    <nav className="site-nav">
      <div className="nav-links">
        {link("/", "Calculator")}
        {link("/history", "History")}
      </div>
      <div className="nav-right">
        {user === undefined ? null : user ? (
          <>
            <span className="nav-email" title={user.email}>{user.email}</span>
            <button type="button" onClick={logOut}>Log out</button>
          </>
        ) : (
          pathname !== "/login" && link("/login", "Log in")
        )}
        <ThemeToggle />
      </div>
    </nav>
  );
}
