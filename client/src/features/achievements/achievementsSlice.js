import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../../services/apiClient';

const initialState = {
  allAchievements: [],
  myAchievements: [],
  loading: false,
  error: null,
};

export const fetchAllAchievements = createAsyncThunk(
  'achievements/fetchAllAchievements',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/achievements');
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch achievements');
    }
  }
);

export const fetchMyAchievements = createAsyncThunk(
  'achievements/fetchMyAchievements',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/achievements/me');
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch my achievements');
    }
  }
);

const achievementsSlice = createSlice({
  name: 'achievements',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllAchievements.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllAchievements.fulfilled, (state, action) => {
        state.loading = false;
        state.allAchievements = action.payload;
      })
      .addCase(fetchAllAchievements.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchMyAchievements.fulfilled, (state, action) => {
        state.myAchievements = action.payload;
      });
  },
});

export default achievementsSlice.reducer;

