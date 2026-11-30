import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const storedUser = localStorage.getItem('pms_user');
let initialUser = null;
try {
  if (storedUser) initialUser = JSON.parse(storedUser);
} catch (e) {}

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials);
    return res?.data || res;
  } catch (e) {
    return rejectWithValue(e.message || 'Login failed');
  }
});

export const register = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/register', data);
    return res?.data || res;
  } catch (e) {
    return rejectWithValue(e.message || 'Registration failed');
  }
});

export const forgotPassword = createAsyncThunk('auth/forgotPassword', async (data, { rejectWithValue }) => {
  try {
    return (await api.post('/auth/forgot-password', data)).data;
  } catch (e) {
    return rejectWithValue(e.message || 'Failed to process forgot password');
  }
});

export const resetPassword = createAsyncThunk('auth/resetPassword', async (data, { rejectWithValue }) => {
  try {
    return (await api.post('/auth/reset-password', data)).data;
  } catch (e) {
    return rejectWithValue(e.message || 'Failed to reset password');
  }
});

const slice = createSlice({
  name: 'auth',
  initialState: {
    user: initialUser,
    token: localStorage.getItem('pms_token'),
    loading: false,
    error: null,
    message: null,
  },
  reducers: {
    logout: (s) => {
      s.user = null;
      s.token = null;
      s.error = null;
      s.message = null;
      localStorage.removeItem('pms_token');
      localStorage.removeItem('pms_user');
    },
    clearError: (s) => {
      s.error = null;
      s.message = null;
    },
    setMessage: (s, a) => {
      s.message = a.payload;
    },
  },
  extraReducers: (b) =>
    b
      .addCase(login.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(login.fulfilled, (s, a) => {
        s.loading = false;
        s.user = a.payload.user;
        s.token = a.payload.token;
        localStorage.setItem('pms_token', a.payload.token);
        localStorage.setItem('pms_user', JSON.stringify(a.payload.user));
      })
      .addCase(login.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      })
      .addCase(register.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(register.fulfilled, (s, a) => {
        s.loading = false;
        s.error = null;
        if (a.payload?.token) {
          s.user = a.payload.user;
          s.token = a.payload.token;
          localStorage.setItem('pms_token', a.payload.token);
          localStorage.setItem('pms_user', JSON.stringify(a.payload.user));
        }
      })
      .addCase(register.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      }),
});

export const { logout, clearError, setMessage } = slice.actions;
export default slice.reducer;
