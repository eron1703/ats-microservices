/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Application } from './Application';
export type ApplicationDetail = (Application & {
    candidate?: {
        id?: number;
        name?: string;
        email?: string;
    };
    job?: {
        id?: number;
        title?: string;
    };
    cover_letter?: string;
    match_score?: number;
});

