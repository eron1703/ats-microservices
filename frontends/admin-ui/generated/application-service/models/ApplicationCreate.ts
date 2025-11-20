/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ApplicationCreate = {
    candidate_id: number;
    job_id: number;
    source: ApplicationCreate.source;
    cover_letter?: string;
    resume_id?: number;
};
export namespace ApplicationCreate {
    export enum source {
        EMAIL = 'email',
        WEBFORM = 'webform',
        MANUAL = 'manual',
    }
}

