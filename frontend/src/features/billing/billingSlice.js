import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchBills = createAsyncThunk('billing/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/bills');
    return res?.data ?? res ?? [];
  } catch (e) {
    return rejectWithValue(e.message || 'Could not load bills');
  }
});

export const createBill = createAsyncThunk('billing/create', async (body, { rejectWithValue }) => {
  try {
    const res = await api.post('/bills', body);
    return res?.data ?? res;
  } catch (e) {
    return rejectWithValue(e.message || 'Could not create bill');
  }
});

export const removeBill = createAsyncThunk('billing/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/bills/${id}`);
    return id;
  } catch (e) {
    return rejectWithValue(e.message || 'Could not delete bill');
  }
});

const s = createSlice({
  name: 'billing',
  initialState: { items: [], loading: false, paymentLoading: false, error: null, paymentError: null, payments: [] },
  reducers: {},
  extraReducers: (b) =>
    b
      .addCase(fetchBills.pending, (x) => {
        x.loading = true;
        x.error = null;
      })
      .addCase(fetchBills.fulfilled, (x, a) => {
        x.loading = false;
        x.items = Array.isArray(a.payload) ? a.payload : [];
      })
      .addCase(fetchBills.rejected, (x, a) => {
        x.loading = false;
        x.error = a.payload;
      })
      .addCase(createBill.fulfilled, (x, a) => {
        if (a.payload) x.items.unshift(a.payload);
      })
      .addCase(removeBill.fulfilled, (x, a) => {
        x.items = x.items.filter((v) => v.id !== a.payload);
      }),
});

export default s.reducer;
