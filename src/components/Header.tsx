"use client";

import Image from "next/image";
import Link from "next/link";
import { primaryCta } from "@/lib/commercial";
import { navLogin } from "@/lib/siteNav";
import { SiteNav } from "./SiteNav";
import { StaggeredMegaMenu } from "./StaggeredMegaMenu";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={`site-header ${styles.transparentHeader}`}>
      <div className={`container nav-shell ${styles.shell}`}>
        <Link href="/" className={styles.wordmarkLink} aria-label="Dr. Tasks — início">
          <Image
              className={styles.wordmark}
              src="/brand/dr-tasks-wordmark.png"
              alt="Dr. Tasks"
              width={150}
              height={27}
              priority
          />
        </Link>

        <SiteNav />

        <div className={styles.actions}>
          <Link className={styles.login} href={navLogin.href}>{navLogin.label}</Link>
          {/* Eva is always one click away in the floating button; the header
              carries the other primary action. */}
          <Link className={`button button-primary button-small ${styles.demoButton}`} href={primaryCta.href}>
            {primaryCta.label}
          </Link>
          <span className={styles.mobileMenu}>
            <StaggeredMegaMenu />
          </span>
        </div>
      </div>
    </header>
  );
}
