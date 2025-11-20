/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReviewCreate = {
    application_id: number;
    reviewer_id: number;
    reviewer_name?: string;
    score?: number;
    comments?: string;
    review_type?: ReviewCreate.review_type;
    decision?: ReviewCreate.decision;
};
export namespace ReviewCreate {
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

