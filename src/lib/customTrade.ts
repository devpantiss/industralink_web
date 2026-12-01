import type { Trade, WorkerProfile } from "@/types";
import { TRADE_LABEL } from "@/lib/labels";
import { t } from "@/lib/i18n";
import { cleanName, typedNameError } from "@/lib/typedName";

/** What is wrong with the text typed for "Other", or undefined when it is fine. */
export const customTradeError = (text?: string) =>
  typedNameError(text, "Write what work you do.", "Write only the name of your work, like Plumber or Painter.");

/** The two trade fields to save: the text goes only with "other". */
export const tradeFields = (trade?: Trade, text?: string) =>
  trade === "other" ? { trade, customTrade: cleanName(text) || undefined } : { trade, customTrade: undefined };

type WithTrade = Pick<WorkerProfile, "trade" | "customTrade">;

/** The worker's trade as people read it: what they typed for "Other", else the list name in English. */
export const workerTrade = (w: WithTrade) =>
  w.trade === "other" && w.customTrade ? w.customTrade : w.trade && TRADE_LABEL[w.trade];

/** The same, in the worker's language (the typed text stays as they wrote it). */
export const tWorkerTrade = (w: WithTrade) =>
  w.trade === "other" && w.customTrade ? w.customTrade : w.trade && t(TRADE_LABEL[w.trade]);

/** Job search for a worker: the typed work is searched as words, since no job has it as its trade. */
export const jobsForTrade = (w?: WithTrade) =>
  w?.trade === "other" && w.customTrade ? { q: w.customTrade } : { trade: w?.trade };
