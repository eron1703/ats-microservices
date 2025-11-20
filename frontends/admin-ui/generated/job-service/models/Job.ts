/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type Job = {
    id?: number;
    title?: string;
    description?: string;
    location?: string;
    job_type?: Job.job_type;
    remote_policy?: Job.remote_policy;
    salary_min?: number;
    salary_max?: number;
    salary_currency?: string;
    hard_requirements?: Array<string>;
    soft_requirements?: Array<string>;
    status?: Job.status;
    created_at?: string;
    updated_at?: string;
};
export namespace Job {
    export enum job_type {
        FULL_TIME = 'full-time',
        PART_TIME = 'part-time',
        CONTRACT = 'contract',
        INTERNSHIP = 'internship',
    }
    export enum remote_policy {
        REMOTE = 'remote',
        HYBRID = 'hybrid',
        ON_SITE = 'on-site',
    }
    export enum status {
        OPEN = 'open',
        CLOSED = 'closed',
        DRAFT = 'draft',
    }
}

