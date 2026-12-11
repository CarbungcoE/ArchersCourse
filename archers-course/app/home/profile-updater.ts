"use client";

import { createContext } from "react";
import type { ProfileDetails } from "@/data/profile-details.client";

export type ProfileUpdater = (userId: string, profile: ProfileDetails) => void;

export const ProfileUpdaterContext = createContext<ProfileUpdater | null>(null);
