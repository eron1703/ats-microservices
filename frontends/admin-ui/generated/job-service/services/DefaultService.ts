/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Job } from '../models/Job';
import type { JobCreate } from '../models/JobCreate';
import type { JobPublic } from '../models/JobPublic';
import type { JobUpdate } from '../models/JobUpdate';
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
     * List jobs (internal)
     * @param status
     * @param page
     * @param limit
     * @returns any List of jobs
     * @throws ApiError
     */
    public static getJobs(
        status?: 'open' | 'closed' | 'draft',
        page: number = 1,
        limit: number = 20,
    ): CancelablePromise<{
        data?: Array<Job>;
        total?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/jobs',
            query: {
                'status': status,
                'page': page,
                'limit': limit,
            },
        });
    }
    /**
     * Create job
     * @param requestBody
     * @returns Job Job created
     * @throws ApiError
     */
    public static postJobs(
        requestBody: JobCreate,
    ): CancelablePromise<Job> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/jobs',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Public job listings
     * @param location
     * @param remotePolicy
     * @param jobType
     * @returns JobPublic Public job listings
     * @throws ApiError
     */
    public static getJobsPublic(
        location?: string,
        remotePolicy?: 'remote' | 'hybrid' | 'on-site',
        jobType?: string,
    ): CancelablePromise<Array<JobPublic>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/jobs/public',
            query: {
                'location': location,
                'remote_policy': remotePolicy,
                'job_type': jobType,
            },
        });
    }
    /**
     * Get job details
     * @param id
     * @returns Job Job details
     * @throws ApiError
     */
    public static getJobs1(
        id: number,
    ): CancelablePromise<Job> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/jobs/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Job not found`,
            },
        });
    }
    /**
     * Update job
     * @param id
     * @param requestBody
     * @returns Job Job updated
     * @throws ApiError
     */
    public static patchJobs(
        id: number,
        requestBody: JobUpdate,
    ): CancelablePromise<Job> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/jobs/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Delete job
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static deleteJobs(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/jobs/{id}',
            path: {
                'id': id,
            },
        });
    }
}
