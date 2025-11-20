import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

interface Stats {
  totalCandidates: number;
  totalJobs: number;
  totalApplications: number;
  recentApplications: number;
}

export default function Dashboard() {
  const { data: candidates } = useQuery({
    queryKey: ['candidates'],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/candidates`);
      return response.data;
    }
  });

  const { data: jobs } = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/jobs`);
      return response.data;
    }
  });

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/applications`);
      return response.data;
    }
  });

  const stats: Stats = {
    totalCandidates: candidates?.length || 0,
    totalJobs: jobs?.filter((j: any) => j.status === 'open').length || 0,
    totalApplications: applications?.length || 0,
    recentApplications: applications?.filter((a: any) => {
      const appliedAt = new Date(a.applied_at);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return appliedAt > weekAgo;
    }).length || 0
  };

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#0f3460' }}>{stats.totalCandidates}</div>
          <div style={{ color: '#666', marginTop: '10px' }}>Total Candidates</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#0f3460' }}>{stats.totalJobs}</div>
          <div style={{ color: '#666', marginTop: '10px' }}>Open Jobs</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#0f3460' }}>{stats.totalApplications}</div>
          <div style={{ color: '#666', marginTop: '10px' }}>Total Applications</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#0f3460' }}>{stats.recentApplications}</div>
          <div style={{ color: '#666', marginTop: '10px' }}>This Week</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Recent Applications</h3>
        {applications && applications.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Job</th>
                <th>Status</th>
                <th>Applied</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {applications.slice(0, 10).map((app: any) => (
                <tr key={app.id}>
                  <td>{app.candidate_id}</td>
                  <td>{app.job_id}</td>
                  <td>
                    <span className={`badge badge-${app.status}`}>
                      {app.status}
                    </span>
                  </td>
                  <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                  <td>{app.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="loading">No applications yet</div>
        )}
      </div>
    </div>
  );
}
