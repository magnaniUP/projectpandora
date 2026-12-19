import { BUILTIN_HELP_CATEGORIES } from "./catalog-categories";
import { CATALOG_PART_1A } from "./catalog-part1a";
import { CATALOG_PART_1B } from "./catalog-part1b";
import { CATALOG_PART_2A } from "./catalog-part2a";
import { CATALOG_PART_2B } from "./catalog-part2b";
import { CATALOG_PART_3A } from "./catalog-part3a";
import { CATALOG_PART_3B } from "./catalog-part3b";
import { HelpArticleItem } from "./types";

export { BUILTIN_HELP_CATEGORIES };

export const BUILTIN_HELP_ARTICLES: HelpArticleItem[] = [
  ...CATALOG_PART_1A,
  ...CATALOG_PART_1B,
  ...CATALOG_PART_2A,
  ...CATALOG_PART_2B,
  ...CATALOG_PART_3A,
  ...CATALOG_PART_3B,
];
