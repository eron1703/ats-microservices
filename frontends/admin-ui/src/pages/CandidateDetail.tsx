import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

export default function CandidateDetail() {
  const { id } = useParams();

  const { data: candidate, isLoading } = useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/candidates/${id}`);
      return response.data;
    }
  });

  const { data: applications } = useQuery({
    queryKey: ['candidate-applications', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/applications?candidate_id=${id}`);
      return response.data;
    }
  });

  if (isLoading) return <div className="loading">Loading candidate...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>{candidate?.name || 'Candidate Details'}</h2>
        <button className="btn">Edit</button>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Contact Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Email</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>{candidate?.email}</div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Phone</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>{candidate?.phone || 'N/A'}</div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Location</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>{candidate?.location || 'N/A'}</div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: '14px' }}>Experience</div>
            <div style={{ fontWeight: 500, marginTop: '5px' }}>
              {candidate?.experience_years ? `${candidate.experience_years} years` : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Skills</h3>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {candidate?.skills && candidate.skills.length > 0 ? (
            candidate.skills.map((skill: string, idx: number) => (
              <span key={idx} style={{
                background: '#e3f2fd',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 500
              }}>
                {skill}
              </span>
            ))
          ) : (
            <div style={{ color: '#666' }}>No skills listed</div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Links</h3>
        <div style={{ display: 'flex', gap: '20px' }}>
          {candidate?.github_url && (
            <a href={candidate.github_url} target="_blank" rel="noopener noreferrer" className="btn">
              GitHub Profile
            </a>
          )}
          {candidate?.linkedin_url && (
            <a href={candidate.linkedin_url} target="_blank" rel="noopener noreferrer" className="btn">
              LinkedIn Profile
            </a>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Applications</h3>
        {applications && applications.length > 0 ? (
          <table className="table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Status</th>
                <th>Applied</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app: any) => (
                <tr key={app.id}>
                  <td>{app.job_id}</td>
                  <td>
                    <span className={`badge badge-${app.status}`}>
                      {app.status}
                    </span>
                  </td>
                  <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                  <td>{app.source}</td>
                  <td>
                    <Link to={`/applications/${app.id}`} className="btn" style={{ padding: '5px 10px', fontSize: '12px' }}>
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: '#666' }}>No applications yet</div>
        )}
      </div>
    </div>
  );
}
