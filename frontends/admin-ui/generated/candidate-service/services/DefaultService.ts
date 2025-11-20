/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Candidate } from '../models/Candidate';
import type { CandidateCreate } from '../models/CandidateCreate';
import type { CandidateUpdate } from '../models/CandidateUpdate';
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
     * List candidates
     * @param page
     * @param limit
     * @param location
     * @param skills
     * @returns any List of candidates
     * @throws ApiError
     */
    public static getCandidates(
        page: number = 1,
        limit: number = 20,
        location?: string,
        skills?: string,
    ): CancelablePromise<{
        data?: Array<Candidate>;
        total?: number;
        page?: number;
        limit?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/candidates',
            query: {
                'page': page,
                'limit': limit,
                'location': location,
                'skills': skills,
            },
        });
    }
    /**
     * Create candidate
     * @param requestBody
     * @returns Candidate Candidate created
     * @throws ApiError
     */
    public static postCandidates(
        requestBody: CandidateCreate,
    ): CancelablePromise<Candidate> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/candidates',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Validation error`,
                409: `Candidate with email already exists`,
            },
        });
    }
    /**
     * Get candidate details
     * @param id
     * @returns Candidate Candidate details
     * @throws ApiError
     */
    public static getCandidates1(
        id: number,
    ): CancelablePromise<Candidate> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/candidates/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Candidate not found`,
            },
        });
    }
    /**
     * Update candidate
     * @param id
     * @param requestBody
     * @returns Candidate Candidate updated
     * @throws ApiError
     */
    public static patchCandidates(
        id: number,
        requestBody: CandidateUpdate,
    ): CancelablePromise<Candidate> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/candidates/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Delete candidate
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static deleteCandidates(
        id: number,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/candidates/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Semantic search candidates
     * @param requestBody
     * @returns any Search results
     * @throws ApiError
     */
    public static postCandidatesSearch(
        requestBody: {
            query: string;
            limit?: number;
        },
    ): CancelablePromise<Array<{
        candidate?: Candidate;
        similarity_score?: number;
    }>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/candidates/search',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
