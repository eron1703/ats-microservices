export interface Job {
  id: number;
  title: string;
  description: string;
  department: string;
  location: string;
  employment_type: string;
  salary_range?: string;
  hard_requirements: string[];
  soft_requirements: string[];
  status: string;
  posted_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface Candidate {
  id: number;
  name: string;
  email: string;
  phone?: string;
  resume_url?: string;
  skills: string[];
  experience_years: number;
  created_at?: string;
  updated_at?: string;
}

export interface Application {
  id: number;
  candidate_id: number;
  job_id: number;
  status: string;
  match_score?: number;
  cover_letter?: string;
  created_at?: string;
  updated_at?: string;
}

export interface JobFormData {
  title: string;
  description: string;
  department: string;
  location: string;
  employment_type: string;
  salary_range: string;
  hard_requirements: string;
  soft_requirements: string;
  status: string;
}

export interface CandidateFormData {
  name: string;
  email: string;
  phone: string;
  resume_url: string;
  skills: string;
  experience_years: number | string;
}
