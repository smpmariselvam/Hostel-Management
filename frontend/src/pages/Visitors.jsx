import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';
import {
  UserRoundSearch,
  Clock,
  LogOut,
  Phone,
  IdCard,
  Car,
  CheckCircle,
  Users
} from 'lucide-react';

const EMPTY_FORM = {
  visitorName: '',
  visitorPhone: '',
  visitorIdType: 'Aadhaar',
  visitorIdNumber: '',
  purpose: '',
  vehicleNumber: '',
  notes: '',
  hostResident: ''
};

const Visitors = () => {
  const { user } = useContext(AuthContext);
  const [visitors, setVisitors] = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const isManager = user?.role === 'admin' || user?.role === 'staff';
  const hasAssignedRoom = Boolean(user?.assignedRoom);

  const getConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const fetchVisitors = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const endpoint = isManager
        ? `${API_BASE_URL}/visitors`
        : `${API_BASE_URL}/visitors/my`;
      const { data } = await axios.get(endpoint, getConfig());
      setVisitors(data);
    } catch (error) {
      console.error('Error fetching visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchResidents = async () => {
    if (!isManager) return;
    try {
      const { data } = await axios.get(`${API_BASE_URL}/users/residents`, getConfig());
      setResidents(data);
    } catch (error) {
      console.error('Error fetching residents:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchVisitors();
      fetchResidents();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (user.role === 'resident' && !hasAssignedRoom) {
      alert('You need an assigned room before registering a visitor.');
      return;
    }

    const cleanName = formData.visitorName.trim();
    const cleanPhone = formData.visitorPhone.trim();
    const cleanPurpose = formData.purpose.trim();

    if (cleanName.length < 2) {
      alert('Please enter a visitor name with at least 2 characters.');
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Please enter a valid 10-digit phone number.');
      return;
    }

    if (cleanPurpose.length < 3) {
      alert('Please enter a purpose with at least 3 characters.');
      return;
    }

    if (isManager && !formData.hostResident) {
      alert('Please select the host resident.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        visitorName: cleanName,
        visitorPhone: cleanPhone,
        purpose: cleanPurpose,
        visitorIdNumber: formData.visitorIdNumber.trim(),
        vehicleNumber: formData.vehicleNumber.trim(),
        notes: formData.notes.trim()
      };

      if (!isManager) {
        delete payload.hostResident;
      }

      const { data } = await axios.post(`${API_BASE_URL}/visitors`, payload, getConfig());
      setFormData(EMPTY_FORM);
      setVisitors((current) => [data, ...current]);
      alert('Visitor checked in successfully.');
    } catch (error) {
      alert(error.response?.data?.message || 'Error registering visitor');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckout = async (id) => {
    if (!window.confirm('Mark this visitor as checked out?')) return;
    try {
      const { data } = await axios.put(`${API_BASE_URL}/visitors/${id}/checkout`, {}, getConfig());
      setVisitors((current) => current.map((visitor) => (
        visitor._id === id ? { ...visitor, ...data } : visitor
      )));
    } catch (error) {
      alert(error.response?.data?.message || 'Error checking out visitor');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this visitor record permanently?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/visitors/${id}`, getConfig());
      setVisitors((current) => current.filter((visitor) => visitor._id !== id));
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting visitor record');
    }
  };

  const filteredVisitors = visitors.filter((visitor) => {
    if (statusFilter === 'All') return true;
    return visitor.status === statusFilter;
  });

  const checkedInCount = visitors.filter((v) => v.status === 'Checked In').length;

  const getStatusBadge = (status) => {
    if (status === 'Checked In') {
      return (
        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
          <Clock size={12} /> Checked In
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
        <CheckCircle size={12} /> Checked Out
      </span>
    );
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading visitors...</div>;
  if (!user) return <div className="p-8 text-center text-gray-500">Please log in to view visitors.</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-teal-600 text-white rounded-lg shadow-sm">
            <UserRoundSearch size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Visitor Tracking</h2>
            <p className="text-sm text-gray-500">{checkedInCount} currently checked in</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Register / Check-In Visitor</h3>

        {user.role === 'resident' && !hasAssignedRoom && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
            You cannot register visitors until the admin assigns you a room.
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Visitor Name *</label>
              <input
                type="text"
                required
                minLength="2"
                placeholder="e.g., Rahul Sharma"
                className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                value={formData.visitorName}
                onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                pattern="\d{10}"
                maxLength="10"
                placeholder="10-digit mobile number"
                className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                value={formData.visitorPhone}
                onChange={(e) => setFormData({ ...formData, visitorPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purpose of Visit *</label>
              <input
                type="text"
                required
                minLength="3"
                placeholder="e.g., Family visit, Delivery"
                className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
              />
            </div>
            {isManager && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Host Resident *</label>
                <select
                  required
                  className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                  value={formData.hostResident}
                  onChange={(e) => setFormData({ ...formData, hostResident: e.target.value })}
                >
                  <option value="">Select resident</option>
                  {residents.map((resident) => (
                    <option key={resident._id} value={resident._id}>
                      {resident.name}
                      {resident.assignedRoom?.roomNumber ? ` • Room ${resident.assignedRoom.roomNumber}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID Type</label>
                <select
                  className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                  value={formData.visitorIdType}
                  onChange={(e) => setFormData({ ...formData, visitorIdType: e.target.value })}
                >
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="Driving License">Driving License</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                <input
                  type="text"
                  placeholder="Optional"
                  className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                  value={formData.visitorIdNumber}
                  onChange={(e) => setFormData({ ...formData, visitorIdNumber: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Number</label>
              <input
                type="text"
                placeholder="Optional"
                className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                value={formData.vehicleNumber}
                onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                rows="2"
                placeholder="Optional remarks"
                className="w-full p-2 border border-gray-300 rounded focus:ring-teal-500 focus:border-teal-500"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting || (user.role === 'resident' && !hasAssignedRoom)}
                className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-medium transition shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Checking in...' : 'Check In Visitor'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Users size={18} />
            {user.role === 'resident' ? 'My Visitors' : 'All Visitor Logs'}
          </h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm border-gray-300 rounded-md shadow-sm focus:border-teal-500 focus:ring-teal-500 bg-white w-full sm:w-auto"
          >
            <option value="All">All statuses</option>
            <option value="Checked In">Checked In</option>
            <option value="Checked Out">Checked Out</option>
          </select>
        </div>

        <div className="divide-y divide-gray-200">
          {filteredVisitors.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No visitor records found.</div>
          ) : (
            filteredVisitors.map((visitor) => (
              <div key={visitor._id} className="p-5 flex flex-col md:flex-row gap-6 hover:bg-gray-50 transition">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2 gap-3">
                    <h4 className="text-lg font-bold text-gray-900">{visitor.visitorName}</h4>
                    <div className="md:hidden">{getStatusBadge(visitor.status)}</div>
                  </div>
                  <p className="text-gray-600 text-sm mb-3">{visitor.purpose}</p>

                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="flex items-center gap-1 text-gray-500">
                      <Phone size={14} /> {visitor.visitorPhone}
                    </span>
                    <span className="flex items-center gap-1 text-gray-500">
                      <IdCard size={14} /> {visitor.visitorIdType}
                      {visitor.visitorIdNumber ? `: ${visitor.visitorIdNumber}` : ''}
                    </span>
                    {visitor.vehicleNumber && (
                      <span className="flex items-center gap-1 text-gray-500">
                        <Car size={14} /> {visitor.vehicleNumber}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-gray-500">
                      <Clock size={14} /> In: {new Date(visitor.checkInTime).toLocaleString()}
                    </span>
                    {visitor.checkOutTime && (
                      <span className="flex items-center gap-1 text-gray-500">
                        <LogOut size={14} /> Out: {new Date(visitor.checkOutTime).toLocaleString()}
                      </span>
                    )}
                    {isManager && visitor.hostResident && (
                      <span className="bg-teal-50 text-teal-700 px-2 py-0.5 rounded border border-teal-100 font-medium">
                        Host: {visitor.hostResident.name}
                        {visitor.hostResident.assignedRoom?.roomNumber
                          ? ` • Room ${visitor.hostResident.assignedRoom.roomNumber}`
                          : ''}
                      </span>
                    )}
                  </div>
                  {visitor.notes && (
                    <p className="mt-2 text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded px-2 py-1 inline-block">
                      Note: {visitor.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col items-stretch justify-between md:items-end gap-3 md:w-48 shrink-0 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-4">
                  <div className="hidden md:block w-full text-right mb-auto">
                    <div className="flex justify-end">{getStatusBadge(visitor.status)}</div>
                  </div>

                  {visitor.status === 'Checked In' && (
                    <button
                      onClick={() => handleCheckout(visitor._id)}
                      className="w-full px-3 py-2 text-sm font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-lg hover:bg-amber-100 transition"
                    >
                      Check Out
                    </button>
                  )}

                  {isManager && (
                    <button
                      onClick={() => handleDelete(visitor._id)}
                      className="w-full px-3 py-2 text-sm font-medium bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Visitors;
