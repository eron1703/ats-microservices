/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ParsedResume } from '../models/ParsedResume';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DefaultService {
    /**
     * Health check
     * @returns any Service is healthy
     * @throws ApiError
     */
    public static getHealth(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/health',
        });
    }
    /**
     * Parse resume file
     * @param formData
     * @returns any Parsing started
     * @throws ApiError
     */
    public static postParse(
        formData: {
            file: Blob;
            candidate_id?: number;
        },
    ): CancelablePromise<{
        job_id?: string;
        status?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/parse',
            formData: formData,
            mediaType: 'multipart/form-data',
            errors: {
                400: `Invalid file`,
            },
        });
    }
    /**
     * Get parsing status
     * @param jobId
     * @returns any Parse status
     * @throws ApiError
     */
    public static getParseStatus(
        jobId: string,
    ): CancelablePromise<{
        status?: 'pending' | 'parsing' | 'completed' | 'failed';
        progress?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/parse/{job_id}/status',
            path: {
                'job_id': jobId,
            },
        });
    }
    /**
     * Get parsed data
     * @param jobId
     * @returns ParsedResume Parsed resume data
     * @throws ApiError
     */
    public static getParseResult(
        jobId: string,
    ): CancelablePromise<ParsedResume> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/parse/{job_id}/result',
            path: {
                'job_id': jobId,
            },
            errors: {
                404: `Job not found`,
            },
        });
    }
}
