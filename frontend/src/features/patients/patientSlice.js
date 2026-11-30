import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchPatients = createAsyncThunk('patients/fetch', async (filters = {}, { rejectWithValue }) => {
  try {
    const res = await api.get('/patients', { params: filters });
    return res?.data ?? res ?? [];
  } catch (e) {
    return rejectWithValue(e.message || 'Could not load patients');
  }
});

export const savePatient = createAsyncThunk('patients/save', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const res = await (id ? api.put(`/patients/${id}`, body) : api.post('/patients', body));
    return res?.data ?? res;
  } catch (e) {
    return rejectWithValue(e.message || 'Could not save patient');
  }
});

export const deletePatient = createAsyncThunk('patients/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/patients/${id}`);
    return id;
  } catch (e) {
    return rejectWithValue(e.message || 'Could not delete patient');
  }
});

const s = createSlice({
  name: 'patients',
  initialState: { items: [], loading: false, error: null, saving: false },
  reducers: {
    clearPatientError: (x) => {
      x.error = null;
    },
  },
  extraReducers: (b) =>
    b
      .addCase(fetchPatients.pending, (x) => {
        x.loading = true;
        x.error = null;
      })
      .addCase(fetchPatients.fulfilled, (x, a) => {
        x.loading = false;
        x.items = Array.isArray(a.payload) ? a.payload : [];
      })
      .addCase(fetchPatients.rejected, (x, a) => {
        x.loading = false;
        x.error = a.payload;
      })
      .addCase(savePatient.pending, (x) => {
        x.saving = true;
        x.error = null;
      })
      .addCase(savePatient.fulfilled, (x, a) => {
        x.saving = false;
        if (a.payload && a.payload.id) {
          const i = x.items.findIndex((p) => p.id === a.payload.id);
          if (i >= 0) x.items[i] = a.payload;
          else x.items.unshift(a.payload);
        }
      })
      .addCase(savePatient.rejected, (x, a) => {
        x.saving = false;
        x.error = a.payload;
      })
      .addCase(deletePatient.fulfilled, (x, a) => {
        x.items = x.items.filter((p) => p.id !== a.payload);
      })
      .addCase(deletePatient.rejected, (x, a) => {
        x.error = a.payload;
      }),
});

export const { clearPatientError } = s.actions;
export default s.reducer;
