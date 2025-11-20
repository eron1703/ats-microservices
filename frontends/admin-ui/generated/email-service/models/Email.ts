/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type Email = {
    id?: string;
    from?: string;
    to?: string;
    subject?: string;
    body?: string;
    html_body?: string;
    attachments?: Array<{
        filename?: string;
        size?: number;
        url?: string;
    }>;
    received_at?: string;
};

