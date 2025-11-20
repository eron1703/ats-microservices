/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Review } from '../models/Review';
import type { ReviewCreate } from '../models/ReviewCreate';
import type { ReviewDetail } from '../models/ReviewDetail';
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
     * List reviews
     * @param status
     * @param reviewerId
     * @param page
     * @param limit
     * @returns any List of reviews
     * @throws ApiError
     */
    public static getReviews(
        status?: 'pending' | 'completed',
        reviewerId?: number,
        page: number = 1,
        limit: number = 20,
    ): CancelablePromise<{
        data?: Array<Review>;
        total?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/reviews',
            query: {
                'status': status,
                'reviewer_id': reviewerId,
                'page': page,
                'limit': limit,
            },
        });
    }
    /**
     * Create review
     * @param requestBody
     * @returns Review Review created
     * @throws ApiError
     */
    public static postReviews(
        requestBody: ReviewCreate,
    ): CancelablePromise<Review> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/reviews',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Get review details
     * @param id
     * @returns ReviewDetail Review details
     * @throws ApiError
     */
    public static getReviews1(
        id: number,
    ): CancelablePromise<ReviewDetail> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/reviews/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Update review
     * @param id
     * @param requestBody
     * @returns Review Review updated
     * @throws ApiError
     */
    public static patchReviews(
        id: number,
        requestBody: {
            score?: number;
            comments?: string;
            decision?: 'proceed' | 'reject' | 'hold';
        },
    ): CancelablePromise<Review> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/reviews/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Take action on review
     * @param id
     * @param requestBody
     * @returns any Action queued
     * @throws ApiError
     */
    public static postReviewsAction(
        id: number,
        requestBody: {
            action_type: 'send_email' | 'update_status' | 'schedule_interview';
            email_template?: string;
            email_variables?: Record<string, any>;
            new_status?: 'reviewed' | 'interview' | 'offer' | 'rejected';
            interview_date?: string;
        },
    ): CancelablePromise<{
        status?: string;
        action_id?: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/reviews/{id}/action',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Get pending reviews for current user
     * @returns ReviewDetail Pending reviews
     * @throws ApiError
     */
    public static getReviewsPending(): CancelablePromise<Array<ReviewDetail>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/reviews/pending',
        });
    }
}
