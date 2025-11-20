/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type MatchScore = {
    candidate_id?: number;
    job_id?: number;
    overall_score?: number;
    semantic_score?: number;
    hard_requirements_score?: number;
    soft_requirements_score?: number;
    explanation?: {
        semantic_similarity?: number;
        hard_requirements_met?: number;
        hard_requirements_total?: number;
        soft_requirements_met?: number;
        soft_requirements_total?: number;
        matched_skills?: Array<string>;
        missing_skills?: Array<string>;
        strengths?: Array<string>;
        concerns?: Array<string>;
    };
    calculated_at?: string;
};

