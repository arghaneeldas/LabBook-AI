import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import RecordEditor from './RecordEditor.jsx';
import ReviewRecord from './ReviewRecord.jsx';

// /records/:id – teachers get the review screen, students get the editor
export default function RecordPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    return api(`/records/${id}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  if (error) return <div className="center-screen"><div className="error">{error}</div></div>;
  if (!data) return <div className="center-screen">Loading…</div>;

  return data.canReview ? (
    <ReviewRecord key={id} record={data.record} reload={load} />
  ) : (
    <RecordEditor key={id} record={data.record} canEdit={data.canEdit} reload={load} />
  );
}
