/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type Review = {
    id?: number;
    application_id?: number;
    reviewer_id?: number;
    reviewer_name?: string;
    score?: number;
    comments?: string;
    review_type?: Review.review_type;
    decision?: Review.decision;
    created_at?: string;
    updated_at?: string;
};
export namespace Review {
    export enum review_type {
        INITIAL_SCREEN = 'initial_screen',
        TECHNICAL = 'technical',
        FINAL = 'final',
    }
    export enum decision {
        PROCEED = 'proceed',
        REJECT = 'reject',
        HOLD = 'hold',
    }
}

