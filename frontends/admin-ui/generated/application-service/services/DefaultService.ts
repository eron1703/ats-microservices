/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Application } from '../models/Application';
import type { ApplicationCreate } from '../models/ApplicationCreate';
import type { ApplicationDetail } from '../models/ApplicationDetail';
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
     * List all applications
     * @param status
     * @param page
     * @param limit
     * @returns any List of applications
     * @throws ApiError
     */
    public static getApplications(
        status?: 'new' | 'reviewed' | 'interview' | 'offer' | 'rejected',
        page: number = 1,
        limit: number = 20,
    ): CancelablePromise<{
        data?: Array<Application>;
        total?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/applications',
            query: {
                'status': status,
                'page': page,
                'limit': limit,
            },
        });
    }
    /**
     * Create application
     * @param requestBody
     * @returns Application Application created
     * @throws ApiError
     */
    public static postApplications(
        requestBody: ApplicationCreate,
    ): CancelablePromise<Application> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/applications',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                409: `Duplicate application`,
            },
        });
    }
    /**
     * Get application details
     * @param id
     * @returns ApplicationDetail Application details
     * @throws ApiError
     */
    public static getApplications1(
        id: number,
    ): CancelablePromise<ApplicationDetail> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/applications/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Update application status
     * @param id
     * @param requestBody
     * @returns any Status updated
     * @throws ApiError
     */
    public static patchApplicationsStatus(
        id: number,
        requestBody: {
            status: 'reviewed' | 'interview' | 'offer' | 'rejected';
            rejection_reason?: string;
        },
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/applications/{id}/status',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid status transition`,
            },
        });
    }
    /**
     * Get applications for job
     * @param jobId
     * @returns ApplicationDetail Applications for job
     * @throws ApiError
     */
    public static getJobsApplications(
        jobId: number,
    ): CancelablePromise<Array<ApplicationDetail>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/jobs/{job_id}/applications',
            path: {
                'job_id': jobId,
            },
        });
    }
    /**
     * Get candidate's applications
     * @param candidateId
     * @returns Application Candidate's applications
     * @throws ApiError
     */
    public static getCandidatesApplications(
        candidateId: number,
    ): CancelablePromise<Array<Application>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/candidates/{candidate_id}/applications',
            path: {
                'candidate_id': candidateId,
            },
        });
    }
}
