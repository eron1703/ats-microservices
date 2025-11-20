import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

export default function JobDetail() {
  const { id } = useParams();

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/jobs/${id}`);
      return response.data;
    }
  });

  const { data: applications } = useQuery({
    queryKey: ['job-applications', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/applications?job_id=${id}`);
      return response.data;
    }
  });

  const { data: matches } = useQuery({
    queryKey: ['job-matches', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/matching/job/${id}/matches`);
      return response.data;
    }
  });

  if (isLoading) return <div className="loading">Loading job...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>{job?.title || 'Job Details'}</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn">Edit</button>
          <button className="btn" style={{ background: job?.status === 'open' ? '#c62828' : '#388e3c' }}>
            {job?.status === 'open' ? 'Close Job' : 'Reopen Job'}
          </button>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Job Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Location</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>{job?.location || 'N/A'}</div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Job Type</div>
            <div style={{ fontWeight: 500, marginTop: '5px', textTransform: 'capitalize' }}>
              {job?.job_type || 'N/A'}
            </div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Remote Policy</div>
            <div style={{ fontWeight: 500, marginTop: '5px', textTransform: 'capitalize' }}>
              {job?.remote_policy || 'N/A'}
            </div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Salary Range</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>
              {job?.salary_min && job?.salary_max ? (
                `${job.salary_currency} ${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()}`
              ) : (
                'N/A'
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Description</h3>
        <div style={{ lineHeight: '1.6' }}>{job?.description}</div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Requirements</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '30px' }}>
          <div>
            <h4 style={{ color: '#c62828', marginBottom: '15px' }}>Hard Requirements (Must Have)</h4>
            {job?.hard_requirements ? (
              <ul style={{ paddingLeft: '20px' }}>
                {Object.entries(job.hard_requirements).map(([key, value]: [string, any]) => (
                  <li key={key} style={{ marginBottom: '8px' }}>
                    <strong>{key}:</strong> {JSON.stringify(value)}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ color: '#666' }}>No hard requirements specified</div>
            )}
          </div>
          <div>
            <h4 style={{ color: '#388e3c', marginBottom: '15px' }}>Soft Requirements (Nice to Have)</h4>
            {job?.soft_requirements ? (
              <ul style={{ paddingLeft: '20px' }}>
                {Object.entries(job.soft_requirements).map(([key, value]: [string, any]) => (
                  <li key={key} style={{ marginBottom: '8px' }}>
                    <strong>{key}:</strong> {JSON.stringify(value)}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ color: '#666' }}>No soft requirements specified</div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Applications ({applications?.length || 0})</h3>
        {applications && applications.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Status</th>
                <th>Match Score</th>
                <th>Applied</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app: any) => {
                const match = matches?.find((m: any) => m.candidate_id === app.candidate_id);
                return (
                  <tr key={app.id}>
                    <td>{app.candidate_id}</td>
                    <td>
                      <span className={`badge badge-${app.status}`}>
                        {app.status}
                      </span>
                    </td>
                    <td>
                      {match ? (
                        <span style={{
                          fontWeight: 'bold',
                          color: match.overall_score >= 80 ? '#388e3c' : match.overall_score >= 60 ? '#f57c00' : '#c62828'
                        }}>
                          {match.overall_score}%
                        </span>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                    <td>{app.source}</td>
                    <td>
                      <Link to={`/applications/${app.id}`} className="btn" style={{ padding: '5px 10px', fontSize: '12px' }}>
                        Review
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div style={{ color: '#666' }}>No applications yet</div>
        )}
      </div>

      {matches && matches.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '20px' }}>Top Matches</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Overall Score</th>
                <th>Semantic Match</th>
                <th>Hard Requirements</th>
                <th>Soft Requirements</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 10).map((match: any) => (
                <tr key={match.id}>
                  <td>
                    <Link to={`/candidates/${match.candidate_id}`} style={{ color: '#0f3460', fontWeight: 500 }}>
                      Candidate #{match.candidate_id}
                    </Link>
                  </td>
                  <td>
                    <span style={{
                      fontWeight: 'bold',
                      color: match.overall_score >= 80 ? '#388e3c' : match.overall_score >= 60 ? '#f57c00' : '#c62828'
                    }}>
                      {match.overall_score}%
                    </span>
                  </td>
                  <td>{match.semantic_score}%</td>
                  <td>{match.hard_requirements_score}%</td>
                  <td>{match.soft_requirements_score}%</td>
                  <td>
                    <button className="btn" style={{ padding: '5px 10px', fontSize: '12px' }}>
                      Invite to Apply
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
