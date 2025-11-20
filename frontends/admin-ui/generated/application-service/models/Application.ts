/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type Application = {
    id?: number;
    candidate_id?: number;
    job_id?: number;
    source?: Application.source;
    status?: Application.status;
    applied_at?: string;
    reviewed_at?: string;
};
export namespace Application {
    export enum source {
        EMAIL = 'email',
        WEBFORM = 'webform',
        MANUAL = 'manual',
    }
    export enum status {
        NEW = 'new',
        REVIEWED = 'reviewed',
        INTERVIEW = 'interview',
        OFFER = 'offer',
        REJECTED = 'rejected',
        WITHDRAWN = 'withdrawn',
    }
}

