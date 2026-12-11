"use client";

import Image from "next/image";
import { useState } from "react";
import { secureAvatarUrl } from "@/utils/avatar";
import styles from "./home.module.css";

export default function ProfileAvatar({ name, url, large = false }: { name: string; url?: string | null; large?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const src = secureAvatarUrl(url);
  const initials = name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "A";
  return <span className={`${styles.avatar} ${large ? styles.avatarLarge : ""}`} aria-hidden="true">
    {src && src !== failedUrl ? (
      <Image src={src} alt="" width={52} height={52} unoptimized referrerPolicy="no-referrer"
        className={styles.avatarImage} onError={() => setFailedUrl(src)} />
    ) : <span className={styles.avatarFallback}>{initials}</span>}
  </span>;
}
