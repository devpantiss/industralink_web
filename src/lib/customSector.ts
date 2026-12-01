import type { Company, Sector } from "@/types";
import { SECTOR_LABEL } from "@/lib/labels";
import { t } from "@/lib/i18n";
import { cleanName, typedNameError } from "@/lib/typedName";

/** What is wrong with the industry typed for "Other", or undefined when it is fine. */
export const customSectorError = (text?: string) =>
  typedNameError(text, "Write your industry.", "Write only the name of your industry, like Textiles or Cement.");

/** The two industry fields to save: the text goes only with "other". */
export const sectorFields = (sector?: Sector, text?: string) =>
  ({ sector, customSector: sector === "other" ? cleanName(text) || undefined : undefined });

/** The industry of a company or job as people read it, in their language (typed text stays as written). */
export const tSector = (x: Partial<Pick<Company, "sector" | "customSector">>) =>
  x.sector === "other" && x.customSector ? x.customSector : x.sector ? t(SECTOR_LABEL[x.sector]) : t("Not given");
