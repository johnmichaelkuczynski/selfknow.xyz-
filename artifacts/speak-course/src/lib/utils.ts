import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function kindLabel(kind: string | null | undefined): string {
  switch (kind) {
    case "homework":
      return "Session";
    case "test":
      return "Deep Dive";
    case "capstone":
      return "Capstone";
    default:
      return kind ?? "";
  }
}
