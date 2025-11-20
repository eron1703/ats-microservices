'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080';

interface Job {
  id: number;
  title: string;
  description: string;
  location: string;
  job_type: string;
  remote_policy: string;
  salary_min: number;
  salary_max: number;
  salary_currency: string;
  hard_requirements: Record<string, any>;
  soft_requirements: Record<string, any>;
}

export default function JobDetail() {
  const params = useParams();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchJob(params.id as string);
    }
  }, [params.id]);

  const fetchJob = async (id: string) => {
    try {
      const response = await axios.get(`${API_BASE}/jobs/${id}`);
      setJob(response.data);
    } catch (error) {
      console.error('Error fetching job:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    setApplying(true);
    router.push(`/apply?job=${params.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Job not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => router.back()}
            className="text-blue-600 hover:text-blue-800 mb-4"
          >
            ← Back to Jobs
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>
          <div className="flex flex-wrap gap-2 mt-4">
            {job.location && (
              <span className="inline-block px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded-full">
                📍 {job.location}
              </span>
            )}
            {job.job_type && (
              <span className="inline-block px-3 py-1 text-sm bg-green-100 text-green-800 rounded-full">
                {job.job_type}
              </span>
            )}
            {job.remote_policy && (
              <span className="inline-block px-3 py-1 text-sm bg-purple-100 text-purple-800 rounded-full">
                {job.remote_policy}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow p-8 mb-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              {job.salary_min && job.salary_max && (
                <div className="text-2xl font-bold text-gray-900 mb-2">
                  {job.salary_currency} {job.salary_min.toLocaleString()} - {job.salary_max.toLocaleString()}
                </div>
              )}
            </div>
            <button
              onClick={handleApply}
              disabled={applying}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              {applying ? 'Redirecting...' : 'Apply Now'}
            </button>
          </div>

          <div className="prose max-w-none">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">About the Role</h2>
            <p className="text-gray-700 whitespace-pre-line">{job.description}</p>
          </div>
        </div>

        {job.hard_requirements && Object.keys(job.hard_requirements).length > 0 && (
          <div className="bg-white rounded-lg shadow p-8 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Required Qualifications</h2>
            <ul className="space-y-2">
              {Object.entries(job.hard_requirements).map(([key, value]) => (
                <li key={key} className="flex items-start">
                  <span className="text-red-600 mr-2">✓</span>
                  <span className="text-gray-700">
                    <strong className="capitalize">{key.replace(/_/g, ' ')}:</strong> {JSON.stringify(value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {job.soft_requirements && Object.keys(job.soft_requirements).length > 0 && (
          <div className="bg-white rounded-lg shadow p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Nice to Have</h2>
            <ul className="space-y-2">
              {Object.entries(job.soft_requirements).map(([key, value]) => (
                <li key={key} className="flex items-start">
                  <span className="text-green-600 mr-2">+</span>
                  <span className="text-gray-700">
                    <strong className="capitalize">{key.replace(/_/g, ' ')}:</strong> {JSON.stringify(value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={handleApply}
            disabled={applying}
            className="px-12 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg"
          >
            {applying ? 'Redirecting...' : 'Apply for this Position'}
          </button>
        </div>
      </main>

      <footer className="bg-white border-t mt-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-gray-600">© 2025 ATS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
