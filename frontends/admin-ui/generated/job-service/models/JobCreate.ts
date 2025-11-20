/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type JobCreate = {
    title: string;
    description: string;
    location?: string;
    job_type?: string;
    remote_policy?: string;
    salary_min?: number;
    salary_max?: number;
    hard_requirements: Array<string>;
    soft_requirements?: Array<string>;
    status?: string;
};

