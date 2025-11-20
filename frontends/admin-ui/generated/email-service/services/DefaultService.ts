/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Email } from '../models/Email';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DefaultService {
    /**
     * Health check
     * @returns any Service is healthy
     * @throws ApiError
     */
    public static getHealth(): CancelablePromise<{
        status?: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/health',
        });
    }
    /**
     * Send email via Zoho
     * @param requestBody
     * @returns any Email queued for sending
     * @throws ApiError
     */
    public static postSend(
        requestBody: {
            to: string;
            template: 'interview_invite' | 'rejection' | 'status_update' | 'confirmation';
            variables?: Record<string, any>;
        },
    ): CancelablePromise<{
        status?: string;
        message_id?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/send',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid request`,
                500: `Server error`,
            },
        });
    }
    /**
     * Fetch new emails from Zoho inbox
     * @returns Email List of new emails
     * @throws ApiError
     */
    public static getInbox(): CancelablePromise<Array<Email>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/inbox',
        });
    }
    /**
     * Get email details
     * @param id
     * @returns Email Email details
     * @throws ApiError
     */
    public static getInbox1(
        id: string,
    ): CancelablePromise<Email> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/inbox/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Email not found`,
            },
        });
    }
    /**
     * Manual sync trigger
     * @returns any Sync started
     * @throws ApiError
     */
    public static postSync(): CancelablePromise<{
        status?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/sync',
        });
    }
}
