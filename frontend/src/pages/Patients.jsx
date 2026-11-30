import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchPatients, savePatient, deletePatient } from '../features/patients/patientSlice';
import { Plus, Search, Pencil, Trash2, Eye, X, User } from 'lucide-react';

const blank = { name: '', age: '', gender: '', phone: '', email: '', address: '' };

export default function Patients() {
  const dispatch = useDispatch();
  const { items, loading, error, saving } = useSelector((s) => s.patients);
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);

  useEffect(() => {
    dispatch(fetchPatients({ search, gender }));
  }, [dispatch, search, gender]);

  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const r = await dispatch(savePatient(form));
    if (savePatient.fulfilled.match(r)) setForm(null);
  };

  const del = async (id) => {
    if (confirm('Delete this patient record? This cannot be undone.')) {
      dispatch(deletePatient(id));
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">PATIENT CENSUS</span>
          <h1>Clinical Patient Records</h1>
          <p>Manage OPD admission profiles, contact details, and medical history.</p>
        </div>
        <button className="primary" onClick={() => setForm({ ...blank })}>
          <Plus size={16} /> Register Patient
        </button>
      </div>

      <div className="toolbar">
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search patient name, phone, or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="panel">
        {loading ? (
          <div className="empty">Loading patient records…</div>
        ) : items.length === 0 ? (
          <div className="empty">
            <User size={30} style={{ color: 'var(--green)' }} />
            <b>No matching patient records</b>
            <span>Try adjusting your search criteria or register a new patient.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>Age / Gender</th>
                  <th>Contact Phone</th>
                  <th>Email</th>
                  <th>Admission Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'var(--mint)',
                            color: 'var(--green)',
                            display: 'grid',
                            placeItems: 'center',
                            fontWeight: '800',
                            fontSize: '12px',
                          }}
                        >
                          {(p.name || 'P')[0].toUpperCase()}
                        </div>
                        <div>
                          <b>{p.name}</b>
                          <small className="sub-id">ID: {p.id.slice(0, 8).toUpperCase()}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {p.age} yrs • {p.gender}
                    </td>
                    <td>{p.phone}</td>
                    <td>{p.email || '—'}</td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" title="View Details" onClick={() => setView(p)}>
                          <Eye size={16} />
                        </button>
                        <button className="icon-btn" title="Edit Patient" onClick={() => setForm({ ...p })}>
                          <Pencil size={16} />
                        </button>
                        <button className="icon-btn danger" title="Delete" onClick={() => del(p.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Patient Modal */}
      {form && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submit}>
            <div className="modal-head">
              <div>
                <h2>{form.id ? 'Edit Patient Record' : 'Register New Patient'}</h2>
                <p>Enter the patient demographics and contact details below.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setForm(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="form-grid">
              {[
                ['name', 'Patient Full Name', 'text'],
                ['age', 'Age', 'number'],
                ['phone', 'Phone Number', 'tel'],
                ['email', 'Email Address (Optional)', 'email'],
              ].map(([k, l, t]) => (
                <label key={k}>
                  {l}
                  <input
                    required={k !== 'email'}
                    type={t}
                    min={t === 'number' ? 0 : undefined}
                    max={t === 'number' ? 130 : undefined}
                    value={form[k] || ''}
                    onChange={(e) => change(k, e.target.value)}
                    placeholder={k === 'phone' ? '+91 98765 43210' : ''}
                  />
                </label>
              ))}
              <label>
                Gender
                <select required value={form.gender || ''} onChange={(e) => change('gender', e.target.value)}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="span-2">
                Home Address
                <textarea
                  rows="2"
                  value={form.address || ''}
                  onChange={(e) => change('address', e.target.value)}
                  placeholder="Street, Area, City"
                />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button className="primary" disabled={saving}>
                {saving ? 'Saving…' : form.id ? 'Update Record' : 'Save Patient'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Details Modal */}
      {view && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>Clinical Patient Profile</h2>
                <p>Complete registered patient details</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setView(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="detail-grid">
              {Object.entries({
                'Patient Name': view.name,
                'Patient ID': view.id.toUpperCase(),
                'Age / Gender': `${view.age} years • ${view.gender}`,
                'Phone Number': view.phone,
                'Email Address': view.email || 'Not specified',
                Address: view.address || 'Not specified',
                'Admission Date': new Date(view.created_at).toLocaleString(),
              }).map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="primary" onClick={() => setView(null)}>
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
