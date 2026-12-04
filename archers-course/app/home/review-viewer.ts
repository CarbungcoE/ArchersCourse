"use client";

import { createContext } from "react";

export const ReviewViewer = createContext<{ userId: string | null; isAdmin: boolean }>({
  userId: null,
  isAdmin: false,
});
