import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatPoints(points) {
  return typeof points === "number" ? points.toLocaleString() : "0";
}

export function truncateText(text, length = 100) {
  if (!text) return "";
  if (text.length <= length) return text;
  return text.slice(0, length) + "...";
}
