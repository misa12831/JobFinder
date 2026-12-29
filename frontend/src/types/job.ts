
export interface Job {
  id: string;
  headline?: string;
  experience_required?: boolean;
  application_deadline?: string;
  employment_type?: string;
  occupation?: Occupation;
  employer?: Employer;
  workplace_address?: WorkplaceAddress;
  description?: Description;
  webpage_url?: string;
}

export interface WorkplaceAddress {
  city?: string;
  municipality?: string;
  region?: string;
  coordinates?: number[];
}

export interface Employer {
  name?: string;
  workplace?: string;
  website?: string;
}

export interface Occupation {
  code: string;
  label?: string;
}

export interface Description {
  text?: string;
  html?: string;
}

export interface SavedJob {
  id: string;
  job: Job;
  status: JobStatus;
}

export type JobStatus = "saved" | "applied" | "interviewed" | "rejected" | "offered";

export interface SearchResult {
  hits: Job[];
  total: number;
  demo: boolean;
}

