import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { Clock, MapPin, CheckCircle, LogOut as LogOutIcon, AlertCircle } from 'lucide-react';

const OFFICE_LAT =15.827767804742733;
const OFFICE_LNG = 78.0346087498544;
const MAX_DISTANCE_KM = 0.1;

// Helper to format date
const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

const Dashboard = () => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [history, setHistory] = useState([]);
  const [todayRecord, setTodayRecord] = useState(null);
  
  const [location, setLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Real-time clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch History from Supabase
  const fetchHistory = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .order('check_in_time', { ascending: false });
        
      if (error) throw error;
      
      setHistory(data || []);
      
      // Find today's record
      const startOfDay = new Date();
      startOfDay.setHours(0,0,0,0);
      const today = (data || []).find(record => new Date(record.check_in_time) >= startOfDay);
      setTodayRecord(today || null);
    } catch (err) {
      console.error("Error fetching history:", err.message);
    }
  };

  useEffect(() => {
    fetchHistory();
    getCurrentLocation();
  }, [user]);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        const dist = calculateDistance(latitude, longitude, OFFICE_LAT, OFFICE_LNG);
        setDistance(dist);
      },
      (error) => {
        setStatusMsg("Unable to retrieve your location. Please enable GPS and allow location access.");
      }
    );
  };

  const handleAttendance = async (type) => {
    setLoading(true);
    setStatusMsg('');

    if (!location) {
      setStatusMsg("Waiting for location data... Please ensure location permissions are granted.");
      getCurrentLocation();
      setLoading(false);
      return;
    }

    if (distance > MAX_DISTANCE_KM) {
      setStatusMsg(`You are ${distance.toFixed(2)}km away. You must be within 100m of the office.`);
      setLoading(false);
      return;
    }

    try {
      if (type === 'check-in') {
        const currentHour = new Date().getHours();
        const status = currentHour >= 10 ? 'Late' : 'Present';

        const { error } = await supabase.from('attendance').insert([{
          user_id: user.id,
          user_name: user?.user_metadata?.full_name || 'Unknown User',
          user_email: user?.email || '',
          check_in_time: new Date().toISOString(),
          check_in_lat: location.lat,
          check_in_lng: location.lng,
          status: status
        }]);

        if (error) throw error;
        setStatusMsg('Successfully checked in!');
      } else {
        // Check out update
        if (!todayRecord) throw new Error("No check-in record found for today");
        
        const { error } = await supabase.from('attendance')
          .update({
            check_out_time: new Date().toISOString(),
            check_out_lat: location.lat,
            check_out_lng: location.lng,
            status: 'Checked Out'
          })
          .eq('id', todayRecord.id);

        if (error) throw error;
        setStatusMsg('Successfully checked out!');
      }
      
      fetchHistory(); // Refresh data
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Determine button states
  const hasCheckedIn = !!todayRecord;
  const hasCheckedOut = !!todayRecord?.check_out_time;
  
  let currentStatus = "Not Checked In";
  if (hasCheckedIn && !hasCheckedOut) currentStatus = "Working (Checked In)";
  if (hasCheckedOut) currentStatus = "Checked Out";

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
      
      {/* Top Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* Clock & Status */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Clock size={48} color="var(--primary)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '3rem', fontWeight: '700', lineHeight: '1', marginBottom: '0.5rem', fontFamily: 'monospace' }}>
            {currentTime.toLocaleTimeString([], { hour12: false })}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.25rem', marginBottom: '1.5rem' }}>
            {currentTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          
          <div style={{ background: 'var(--inner-bg)', padding: '0.75rem 1.5rem', borderRadius: '12px', display: 'inline-block' }}>
            Status: <span style={{ fontWeight: 'bold', color: hasCheckedOut ? 'var(--text-muted)' : hasCheckedIn ? 'var(--success)' : 'var(--warning)' }}>{currentStatus}</span>
          </div>
        </div>

        {/* Actions & Geolocation */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={24} color="var(--secondary)" /> Location Status
          </h3>
          
          <div style={{ marginBottom: '2rem', background: 'var(--inner-bg)', padding: '1rem', borderRadius: '12px' }}>
            {location ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Coordinates:</span>
                  <span style={{ fontSize: '0.875rem' }}>{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Distance to Office:</span>
                  <span style={{ fontWeight: '600', color: distance <= MAX_DISTANCE_KM ? 'var(--success)' : 'var(--danger)' }}>
                    {distance ? `${(distance * 1000).toFixed(0)} meters` : 'Calculating...'}
                  </span>
                </div>
              </>
            ) : (
               <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Detecting location...</p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-primary" 
              style={{ flex: 1, background: 'linear-gradient(135deg, var(--success), #059669)' }}
              disabled={loading || hasCheckedIn || !location || distance > MAX_DISTANCE_KM}
              onClick={() => handleAttendance('check-in')}
            >
              <CheckCircle size={20} /> Check In
            </button>
            <button 
              className="btn btn-primary" 
              style={{ flex: 1, background: 'linear-gradient(135deg, var(--warning), #d97706)' }}
              disabled={loading || !hasCheckedIn || hasCheckedOut || !location || distance > MAX_DISTANCE_KM}
              onClick={() => handleAttendance('check-out')}
            >
              <LogOutIcon size={20} /> Check Out
            </button>
          </div>

          {statusMsg && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', borderRadius: '8px', background: 'var(--inner-bg)', fontSize: '0.875rem', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{statusMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Recent Attendance</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Date</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Check In</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Check Out</th>
                <th style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '500' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.length > 0 ? history.slice(0, 10).map((record) => (
                <tr key={record.id} style={{ borderBottom: '1px solid var(--inner-border)' }}>
                  <td style={{ padding: '1rem' }}>{new Date(record.check_in_time).toLocaleDateString()}</td>
                  <td style={{ padding: '1rem' }}>{formatDate(record.check_in_time)}</td>
                  <td style={{ padding: '1rem' }}>{formatDate(record.check_out_time)}</td>
                  <td style={{ padding: '1rem' }}>
                    <span className={`badge ${record.status === 'Present' ? 'badge-present' : record.status === 'Late' ? 'badge-late' : 'badge-out'}`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No attendance records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
