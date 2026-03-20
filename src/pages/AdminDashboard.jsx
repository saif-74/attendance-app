import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { ShieldAlert, Users, Grid, List } from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [viewMode, setViewMode] = useState('grid'); // 'list' or 'grid'

  if (!user || user.email !== 'shaikmdsaif7@gmail.com') {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', marginTop: '2rem' }}>
        <ShieldAlert size={64} color="var(--danger)" style={{ margin: '0 auto 1rem' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-muted)' }}>You do not have permission to view this page.</p>
      </div>
    );
  }

  useEffect(() => {
    fetchRecords();
  }, [selectedMonth, selectedYear]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      // Calculate start and end UTC bounds for the chosen local month
      const startDate = new Date(selectedYear, selectedMonth, 1).toISOString();
      const endDate = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999).toISOString();

      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .gte('check_in_time', startDate)
        .lte('check_in_time', endDate)
        .order('check_in_time', { ascending: false });
        
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      console.error("Error fetching admin records:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString([], { 
      year: 'numeric', month: 'short', day: 'numeric', 
      hour: '2-digit', minute: '2-digit' 
    });
  };

  // Process data for grid view
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  
  const getDayOfWeek = (year, month, day) => {
    return new Date(year, month, day).toLocaleDateString('en-US', { weekday: 'short' }); 
  };

  const userAttendance = {}; 
  records.forEach(record => {
    if (!userAttendance[record.user_id]) {
      userAttendance[record.user_id] = {
        name: record.user_name || 'Legacy Record',
        email: record.user_email || record.user_id.substring(0,8),
        attendance: {}
      };
    }
    const day = new Date(record.check_in_time).getDate();
    if (!userAttendance[record.user_id].attendance[day]) {
      userAttendance[record.user_id].attendance[day] = record.status;
    }
  });

  const today = new Date();
  today.setHours(0,0,0,0);

  // Calculate totals and fill missing days
  Object.values(userAttendance).forEach(u => {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    daysArray.forEach(day => {
      const rowDate = new Date(selectedYear, selectedMonth, day);
      const status = u.attendance[day];

      if (status === 'Present') {
        presentCount++;
      } else if (status === 'Late') {
        lateCount++;
        presentCount++; // Late mathematically still means Present, but tagged late
      } else if (rowDate < today) {
        // If the day logic has passed and no check-in, they were absent
        u.attendance[day] = 'Absent';
        absentCount++;
      }
    });

    u.totals = { present: presentCount, absent: absentCount, late: lateCount };
  });

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginTop: '1rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem' }}>
        <h2 style={{ fontSize: '1.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <Users size={28} color="var(--primary)" /> Admin Dashboard
        </h2>
        
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-outline" 
            onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')} 
            style={{ padding: '0.5rem 1rem', background: 'var(--surface)', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)' }}
          >
            {viewMode === 'list' ? <Grid size={16} /> : <List size={16} />}
            {viewMode === 'list' ? 'Show Grid View' : 'Show List View'}
          </button>
          
          <select 
            className="input-field" 
            style={{ padding: '0.5rem 1rem', width: 'auto', marginBottom: 0 }}
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i} style={{ color: '#000' }}>
                {new Date(0, i).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
          <select 
            className="input-field" 
            style={{ padding: '0.5rem 1rem', width: 'auto', marginBottom: 0 }}
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {[...Array(5)].map((_, i) => {
              const year = new Date().getFullYear() - i;
              return <option key={year} value={year} style={{ color: '#000' }}>{year}</option>;
            })}
          </select>
        </div>
      </div>
      
      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading records...</p>
      ) : viewMode === 'list' ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Employee</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Email</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Check In Time</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Check Out Time</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Location (Lat, Lng)</th>
              </tr>
            </thead>
            <tbody>
              {records.length > 0 ? records.map((record) => (
                <tr key={record.id} style={{ borderBottom: '1px solid var(--inner-border)' }}>
                  <td style={{ padding: '1rem', fontWeight: '500' }}>{record.user_name || 'Legacy Record'}</td>
                  <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>{record.user_email || record.user_id.substring(0,8)}</td>
                  <td style={{ padding: '1rem' }}>{formatDate(record.check_in_time)}</td>
                  <td style={{ padding: '1rem' }}>{formatDate(record.check_out_time)}</td>
                  <td style={{ padding: '1rem' }}>
                    <span className={`badge ${record.status === 'Present' ? 'badge-present' : record.status === 'Late' ? 'badge-late' : 'badge-out'}`}>
                      {record.status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    {record.check_in_lat ? `${parseFloat(record.check_in_lat).toFixed(4)}, ${parseFloat(record.check_in_lng).toFixed(4)}` : '-'}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No attendance records found for this month.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', background: 'var(--surface)', borderRadius: '12px', border: '1px solid var(--surface-border)', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--surface-border)', background: 'rgba(255,255,255,0.6)' }}>
             <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               Monthly Register
             </h3>
          </div>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, textAlign: 'center', minWidth: '1000px' }}>
            <thead>
              <tr>
                <th rowSpan="2" style={{ padding: '1rem', textAlign: 'left', position: 'sticky', left: 0, background: 'var(--surface)', zIndex: 10, borderBottom: '1px solid var(--surface-border)', borderRight: '1px solid var(--surface-border)', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>Employee</th>
                {daysArray.map(day => (
                  <th key={`dow-${day}`} style={{ padding: '0.4rem 0.2rem', fontSize: '0.65rem', borderBottom: '1px solid var(--surface-border)', borderRight: '1px solid var(--surface-border)', background: 'var(--inner-bg)', color: 'var(--text-muted)', fontWeight: '500', textTransform: 'uppercase' }}>
                    {getDayOfWeek(selectedYear, selectedMonth, day)}
                  </th>
                ))}
                <th colSpan="3" style={{ padding: '0.4rem', borderBottom: '1px solid var(--surface-border)', background: 'var(--inner-bg)', color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.75rem', textTransform: 'uppercase' }}>Summary</th>
              </tr>
              <tr>
                {daysArray.map(day => {
                  return (
                    <th key={`date-${day}`} style={{ padding: '0.6rem 0.2rem', fontSize: '0.85rem', borderBottom: '1px solid var(--surface-border)', borderRight: '1px solid var(--surface-border)', background: 'rgba(255,255,255,0.4)', color: 'var(--text-main)', fontWeight: '600' }}>
                      {String(day).padStart(2, '0')}
                    </th>
                  );
                })}
                <th style={{ padding: '0.5rem', fontSize: '0.75rem', borderBottom: '1px solid var(--surface-border)', color: 'var(--success)' }}>Present</th>
                <th style={{ padding: '0.5rem', fontSize: '0.75rem', borderBottom: '1px solid var(--surface-border)', color: 'var(--danger)' }}>Absent</th>
                <th style={{ padding: '0.5rem', fontSize: '0.75rem', borderBottom: '1px solid var(--surface-border)', color: 'var(--warning)' }}>Late</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(userAttendance).length > 0 ? Object.values(userAttendance).map((user, idx) => (
                <tr key={user.email} style={{ transition: 'background 0.2s', background: idx % 2 === 0 ? 'var(--surface)' : 'rgba(255,255,255,0.4)' }}>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'left', position: 'sticky', left: 0, background: 'var(--surface)', zIndex: 10, borderBottom: '1px solid var(--surface-border)', borderRight: '1px solid var(--surface-border)' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-main)', fontSize: '0.9rem' }}>{user.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
                  </td>
                  {daysArray.map(day => {
                    const status = user.attendance[day];
                    let indicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--surface-border)', margin: '0 auto' }} />;
                    
                    if (status === 'Present') {
                      indicator = <div style={{ background: 'var(--success)', color: 'white', width: '22px', height: '22px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: '0.7rem', fontWeight: 'bold', boxShadow: '0 2px 4px rgba(16, 185, 129, 0.2)' }}>P</div>;
                    } else if (status === 'Late') {
                      indicator = <div style={{ background: 'var(--warning)', color: 'white', width: '22px', height: '22px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: '0.7rem', fontWeight: 'bold', boxShadow: '0 2px 4px rgba(245, 158, 11, 0.2)' }}>L</div>;
                    } else if (status === 'Absent') {
                      indicator = <div style={{ background: 'rgba(225, 29, 72, 0.15)', color: 'var(--danger)', width: '22px', height: '22px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: '0.7rem', fontWeight: 'bold' }}>A</div>;
                    }
                    
                    return (
                      <td key={day} style={{ padding: '0.3rem', borderBottom: '1px solid var(--surface-border)', borderRight: '1px solid var(--surface-border)', background: 'transparent' }}>
                        {indicator}
                      </td>
                    );
                  })}
                  <td style={{ padding: '0.5rem', fontWeight: '700', borderBottom: '1px solid var(--surface-border)', color: 'var(--success)', background: 'rgba(16, 185, 129, 0.05)', fontSize: '0.9rem' }}>{user.totals.present}</td>
                  <td style={{ padding: '0.5rem', fontWeight: '700', borderBottom: '1px solid var(--surface-border)', color: 'var(--danger)', background: 'rgba(225, 29, 72, 0.05)', fontSize: '0.9rem' }}>{user.totals.absent}</td>
                  <td style={{ padding: '0.5rem', fontWeight: '700', borderBottom: '1px solid var(--surface-border)', color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.05)', fontSize: '0.9rem' }}>{user.totals.late}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={daysInMonth + 4} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>No records for this month.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
