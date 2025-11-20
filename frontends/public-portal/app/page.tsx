'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080';

interface Job {
  id: number;
  title: string;
  location: string;
  job_type: string;
  remote_policy: string;
  description: string;
}

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await axios.get(`${API_BASE}/jobs/public`);
      setJobs(response.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Careers</h1>
          <p className="mt-2 text-gray-600">Join our team and make a difference</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            <p className="mt-4 text-gray-600">Loading opportunities...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No open positions at the moment. Check back soon!</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="block p-6 bg-white rounded-lg shadow hover:shadow-lg transition-shadow"
              >
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{job.title}</h2>
                <div className="flex flex-wrap gap-2 mb-3">
                  {job.location && (
                    <span className="inline-block px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded-full">
                      {job.location}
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
                <p className="text-gray-600 line-clamp-3">{job.description}</p>
                <div className="mt-4 text-blue-600 font-medium">
                  View Details →
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-gray-600">© 2025 ATS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
