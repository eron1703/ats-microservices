import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

export default function ApplicationDetail() {
  const { id } = useParams();

  const { data: application, isLoading } = useQuery({
    queryKey: ['application', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/applications/${id}`);
      return response.data;
    }
  });

  const { data: candidate } = useQuery({
    queryKey: ['candidate', application?.candidate_id],
    queryFn: async () => {
      if (!application?.candidate_id) return null;
      const response = await axios.get(`${API_BASE}/candidates/${application.candidate_id}`);
      return response.data;
    },
    enabled: !!application?.candidate_id
  });

  const { data: job } = useQuery({
    queryKey: ['job', application?.job_id],
    queryFn: async () => {
      if (!application?.job_id) return null;
      const response = await axios.get(`${API_BASE}/jobs/${application.job_id}`);
      return response.data;
    },
    enabled: !!application?.job_id
  });

  const { data: matchScore } = useQuery({
    queryKey: ['match-score', application?.candidate_id, application?.job_id],
    queryFn: async () => {
      if (!application?.candidate_id || !application?.job_id) return null;
      const response = await axios.get(
        `${API_BASE}/matching/candidate/${application.candidate_id}/job/${application.job_id}`
      );
      return response.data;
    },
    enabled: !!application?.candidate_id && !!application?.job_id
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE}/workflow/applications/${id}/reviews`);
      return response.data;
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      await axios.patch(`${API_BASE}/applications/${id}`, { status: newStatus });
    }
  });

  if (isLoading) return <div className="loading">Loading application...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Application #{application?.id}</h2>
        <span className={`badge badge-${application?.status}`} style={{ fontSize: '14px', padding: '8px 16px' }}>
          {application?.status}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        <div>
          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Candidate Information</h3>
            {candidate ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '20px' }}>
                  <div>
                    <div style={{ color: '#666', fontSize: '14px' }}>Name</div>
                    <div style={{ fontWeight: 500, marginTop: '5px' }}>
                      <Link to={`/candidates/${candidate.id}`} style={{ color: '#0f3460' }}>
                        {candidate.name}
                      </Link>
                    </div>
                  </div>
                  <div>
                    <div style={{ color: '#666', fontSize: '14px' }}>Email</div>
                    <div style={{ fontWeight: 500, marginTop: '5px' }}>{candidate.email}</div>
                  </div>
                  <div>
                    <div style={{ color: '#666', fontSize: '14px' }}>Phone</div>
                    <div style={{ fontWeight: 500, marginTop: '5px' }}>{candidate.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ color: '#666', fontSize: '14px' }}>Experience</div>
                    <div style={{ fontWeight: 500, marginTop: '5px' }}>
                      {candidate.experience_years ? `${candidate.experience_years} years` : 'N/A'}
                    </div>
                  </div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: '14px', marginBottom: '10px' }}>Skills</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {candidate.skills?.map((skill: string, idx: number) => (
                      <span key={idx} style={{
                        background: '#e3f2fd',
                        padding: '6px 12px',
                        borderRadius: '15px',
                        fontSize: '13px'
                      }}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="loading">Loading candidate...</div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Job Information</h3>
            {job ? (
              <>
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '10px' }}>
                    <Link to={`/jobs/${job.id}`} style={{ color: '#0f3460' }}>
                      {job.title}
                    </Link>
                  </div>
                  <div style={{ color: '#666' }}>{job.location} • {job.job_type} • {job.remote_policy}</div>
                </div>
                <div style={{ lineHeight: '1.6', color: '#444' }}>
                  {job.description?.substring(0, 300)}...
                </div>
              </>
            ) : (
              <div className="loading">Loading job...</div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Reviews ({reviews?.length || 0})</h3>
            {reviews && reviews.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {reviews.map((review: any) => (
                  <div key={review.id} style={{
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    padding: '15px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div>
                        <strong>{review.reviewer_name}</strong>
                        <span style={{ color: '#666', marginLeft: '10px' }}>
                          {review.review_type}
                        </span>
                      </div>
                      <div style={{ fontWeight: 'bold', fontSize: '18px', color: '#0f3460' }}>
                        {review.score}/10
                      </div>
                    </div>
                    <div style={{ color: '#666', marginBottom: '10px' }}>
                      {review.comments}
                    </div>
                    <div style={{ fontSize: '12px', color: '#999' }}>
                      {new Date(review.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#666' }}>No reviews yet</div>
            )}
          </div>
        </div>

        <div>
          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Match Score</h3>
            {matchScore ? (
              <>
                <div style={{
                  fontSize: '48px',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  marginBottom: '20px',
                  color: matchScore.overall_score >= 80 ? '#388e3c' : matchScore.overall_score >= 60 ? '#f57c00' : '#c62828'
                }}>
                  {matchScore.overall_score}%
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span>Semantic Match</span>
                    <strong>{matchScore.semantic_score}%</strong>
                  </div>
                  <div style={{ height: '8px', background: '#e0e0e0', borderRadius: '4px' }}>
                    <div style={{
                      width: `${matchScore.semantic_score}%`,
                      height: '100%',
                      background: '#2196f3',
                      borderRadius: '4px'
                    }} />
                  </div>
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span>Hard Requirements</span>
                    <strong>{matchScore.hard_requirements_score}%</strong>
                  </div>
                  <div style={{ height: '8px', background: '#e0e0e0', borderRadius: '4px' }}>
                    <div style={{
                      width: `${matchScore.hard_requirements_score}%`,
                      height: '100%',
                      background: '#c62828',
                      borderRadius: '4px'
                    }} />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span>Soft Requirements</span>
                    <strong>{matchScore.soft_requirements_score}%</strong>
                  </div>
                  <div style={{ height: '8px', background: '#e0e0e0', borderRadius: '4px' }}>
                    <div style={{
                      width: `${matchScore.soft_requirements_score}%`,
                      height: '100%',
                      background: '#388e3c',
                      borderRadius: '4px'
                    }} />
                  </div>
                </div>
              </>
            ) : (
              <div className="loading">Calculating match...</div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {application?.status === 'new' && (
                <>
                  <button className="btn" onClick={() => updateStatusMutation.mutate('reviewed')}>
                    Mark as Reviewed
                  </button>
                  <button className="btn" style={{ background: '#388e3c' }}>
                    Schedule Interview
                  </button>
                  <button className="btn" style={{ background: '#c62828' }}>
                    Reject
                  </button>
                </>
              )}
              {application?.status === 'reviewed' && (
                <>
                  <button className="btn" style={{ background: '#388e3c' }}>
                    Schedule Interview
                  </button>
                  <button className="btn" style={{ background: '#c62828' }}>
                    Reject
                  </button>
                </>
              )}
              {application?.status === 'interview' && (
                <>
                  <button className="btn" style={{ background: '#388e3c' }}>
                    Send Offer
                  </button>
                  <button className="btn" style={{ background: '#c62828' }}>
                    Reject
                  </button>
                </>
              )}
              <button className="btn">Send Email</button>
              <button className="btn">Add Review</button>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '20px' }}>Application Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', fontSize: '14px' }}>
              <div>
                <div style={{ color: '#666' }}>Source</div>
                <div style={{ fontWeight: 500, textTransform: 'capitalize' }}>{application?.source}</div>
              </div>
              <div>
                <div style={{ color: '#666' }}>Applied</div>
                <div style={{ fontWeight: 500 }}>{new Date(application?.applied_at).toLocaleString()}</div>
              </div>
              {application?.reviewed_at && (
                <div>
                  <div style={{ color: '#666' }}>Reviewed</div>
                  <div style={{ fontWeight: 500 }}>{new Date(application.reviewed_at).toLocaleString()}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
