import { ARCHIVE_REVIEWS_PART_1 } from "./archiveReviewsPart1.js";
import { ARCHIVE_REVIEWS_PART_2 } from "./archiveReviewsPart2.js";

export const CORE_CATEGORIES = [
  "All",
  "Smart Tech & Charging",
  "Kitchen & Coffee",
  "EDC & Multi-Tools",
  "Outdoor & Travel",
  "Workspace & Hobby",
];

export const ARCHIVE_REVIEWS = [...ARCHIVE_REVIEWS_PART_1, ...ARCHIVE_REVIEWS_PART_2];

export function findArchiveReviewBySlug(slug) {
  return ARCHIVE_REVIEWS.find((item) => item.slug === slug) || null;
}
