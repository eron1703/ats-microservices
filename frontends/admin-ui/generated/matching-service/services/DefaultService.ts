/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { MatchScore } from '../models/MatchScore';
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
     * Calculate match score
     * @param requestBody
     * @returns MatchScore Match score calculated
     * @throws ApiError
     */
    public static postMatch(
        requestBody: {
            candidate_id: number;
            job_id: number;
        },
    ): CancelablePromise<MatchScore> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/match',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Get ranked candidates for job
     * @param jobId
     * @param minScore
     * @param limit
     * @returns any Ranked candidate matches
     * @throws ApiError
     */
    public static getJobsMatches(
        jobId: number,
        minScore: number = 0.7,
        limit: number = 100,
    ): CancelablePromise<Array<{
        candidate_id?: number;
        candidate_name?: string;
        candidate_email?: string;
        match_score?: MatchScore;
    }>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/jobs/{job_id}/matches',
            path: {
                'job_id': jobId,
            },
            query: {
                'min_score': minScore,
                'limit': limit,
            },
        });
    }
    /**
     * Generate candidate embedding
     * @param id
     * @returns any Embedding generated
     * @throws ApiError
     */
    public static postEmbeddingsCandidate(
        id: number,
    ): CancelablePromise<{
        candidate_id?: number;
        vector_dimension?: number;
        model?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/embeddings/candidate/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Generate job embedding
     * @param id
     * @returns any Embedding generated
     * @throws ApiError
     */
    public static postEmbeddingsJob(
        id: number,
    ): CancelablePromise<{
        job_id?: number;
        vector_dimension?: number;
        model?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/embeddings/job/{id}',
            path: {
                'id': id,
            },
        });
    }
}
