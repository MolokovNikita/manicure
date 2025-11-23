import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { historyApi } from '../../services/historyApi';

const initialState = {
  history: [],
  currentHistory: null,
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  },
  loading: false,
  error: null,
};

export const fetchHistory = createAsyncThunk(
  'history/fetchHistory',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await historyApi.getHistory(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch history');
    }
  }
);

export const fetchHistoryById = createAsyncThunk(
  'history/fetchHistoryById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await historyApi.getHistoryById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch history entry');
    }
  }
);

export const createHistory = createAsyncThunk(
  'history/createHistory',
  async (data, { rejectWithValue }) => {
    try {
      const response = await historyApi.createHistory(data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create history');
    }
  }
);

export const updateHistory = createAsyncThunk(
  'history/updateHistory',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await historyApi.updateHistory(id, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update history');
    }
  }
);

export const deleteHistory = createAsyncThunk(
  'history/deleteHistory',
  async (id, { rejectWithValue }) => {
    try {
      await historyApi.deleteHistory(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete history');
    }
  }
);

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    clearCurrentHistory: (state) => {
      state.currentHistory = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHistory.fulfilled, (state, action) => {
        state.loading = false;
        state.history = action.payload.history;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchHistoryById.fulfilled, (state, action) => {
        state.currentHistory = action.payload;
      })
      .addCase(createHistory.fulfilled, (state, action) => {
        state.history.unshift(action.payload);
      })
      .addCase(updateHistory.fulfilled, (state, action) => {
        const index = state.history.findIndex((h) => h.historyId === action.payload.historyId);
        if (index !== -1) {
          state.history[index] = action.payload;
        }
        if (state.currentHistory?.historyId === action.payload.historyId) {
          state.currentHistory = action.payload;
        }
      })
      .addCase(deleteHistory.fulfilled, (state, action) => {
        state.history = state.history.filter((h) => h.historyId !== action.payload);
      });
  },
});

export const { clearCurrentHistory } = historySlice.actions;
export default historySlice.reducer;

