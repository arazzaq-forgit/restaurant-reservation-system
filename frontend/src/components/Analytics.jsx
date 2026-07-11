import { useState, useEffect } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import api from '../api/axios';
import Skeleton from './Skeleton';

const wine = '#6b1f2a';
const brass = '#a97f3f';

const formatShortDate = (iso) => {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/analytics', { params: { days: 14 } })
      .then((res) => setData(res.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton rows={2} />;
  if (!data) return null;

  const dayData = data.byDay.map((d) => ({ ...d, label: formatShortDate(d.date) }));
  const slotData = data.byTimeSlot;

  return (
    <div className="analytics-grid fade-in">
      <div className="card chart-card">
        <h3>Reservations, last 14 days</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={dayData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
            <Tooltip
              contentStyle={{ fontFamily: 'var(--font-body)', fontSize: '0.82rem', borderRadius: 8, border: '1px solid var(--line)' }}
            />
            <Line type="monotone" dataKey="reservations" stroke={wine} strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card chart-card">
        <h3>Popular time slots</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={slotData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="timeSlot" tick={{ fontSize: 10, fontFamily: 'var(--font-mono)' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
            <Tooltip
              contentStyle={{ fontFamily: 'var(--font-body)', fontSize: '0.82rem', borderRadius: 8, border: '1px solid var(--line)' }}
            />
            <Bar dataKey="count" fill={brass} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
