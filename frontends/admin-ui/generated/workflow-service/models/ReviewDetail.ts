/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Review } from './Review';
export type ReviewDetail = (Review & {
    application?: {
        id?: number;
        candidate?: {
            id?: number;
            name?: string;
            email?: string;
        };
        job?: {
            id?: number;
            title?: string;
        };
        match_score?: number;
    };
});

