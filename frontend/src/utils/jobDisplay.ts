import type { Job } from "../types/job";

export const statuses = {
  saved: "Sparad",
  applied: "Ansökt",
  interviewed: "Intervju",
  rejected: "Avslag",
  offered: "Erbjudande",
};

export const place = (job: Job | null): string => {
  return job?.workplace_address?.city ||
  job?.workplace_address?.municipality ||
  job?.workplace_address?.region ||
  "Ort saknas";
};

export const date = (value: string | null | undefined): string => {
  if (!value) return "Ej angiven";
  const match = String(value).match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "Ej angiven";
};

export const externalUrl = (url: string | undefined): string | undefined => {
  if(url === undefined){
    return undefined;
  }
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
};
