import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { designsApi } from '../../services/designsApi';

const initialState = {
  designs: [],
  currentDesign: null,
  relatedDesigns: [],
  favorites: [],
  filters: {
    shapeId: null,
    techniqueId: null,
    colorId: null,
    tagId: null,
    difficulty: null,
    search: '',
  },
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  },
  loading: false,
  error: null,
};

export const fetchDesigns = createAsyncThunk(
  'designs/fetchDesigns',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await designsApi.getDesigns(params);
      // API возвращает { success: true, data: { designs: [...], pagination: {...} } }
      if (response.success && response.data) {
        return response.data;
      }
      // Fallback на случай другого формата
      if (response.designs) {
        return response;
      }
      // Если данные напрямую в response
      return response.data || response;
    } catch (error) {
      console.error('Fetch designs error:', error);
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch designs');
    }
  }
);

export const fetchDesignById = createAsyncThunk(
  'designs/fetchDesignById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await designsApi.getDesignById(id);
      // API возвращает { success: true, data: {...} }
      if (response.success && response.data) {
        return response.data;
      } else if (response.data) {
        // Если формат немного другой
        return response.data;
      }
      return rejectWithValue('Design data not found in response');
    } catch (error) {
      console.error('Fetch design by id error:', error);
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch design');
    }
  }
);

export const fetchRelatedDesigns = createAsyncThunk(
  'designs/fetchRelatedDesigns',
  async (id, { rejectWithValue }) => {
    try {
      const response = await designsApi.getRelatedDesigns(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch related designs');
    }
  }
);

export const toggleFavorite = createAsyncThunk(
  'designs/toggleFavorite',
  async ({ id, isFavorite, category = 'liked' }, { rejectWithValue }) => {
    try {
      if (isFavorite) {
        await designsApi.removeFromFavorites(id);
      } else {
        await designsApi.addToFavorites(id, category);
      }
      return { id, isFavorite: !isFavorite };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to toggle favorite');
    }
  }
);

export const toggleLike = createAsyncThunk(
  'designs/toggleLike',
  async ({ id, isLiked }, { rejectWithValue }) => {
    try {
      if (isLiked) {
        await designsApi.unlikeDesign(id);
      } else {
        await designsApi.likeDesign(id);
      }
      return { id, isLiked: !isLiked };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to toggle like');
    }
  }
);

const designsSlice = createSlice({
  name: 'designs',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    clearCurrentDesign: (state) => {
      state.currentDesign = null;
      state.relatedDesigns = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDesigns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDesigns.fulfilled, (state, action) => {
        state.loading = false;
        // Обрабатываем разные форматы ответа
        if (action.payload) {
          if (Array.isArray(action.payload)) {
            // Если payload - массив дизайнов
            state.designs = action.payload;
            state.pagination = { total: action.payload.length, page: 1, limit: action.payload.length, pages: 1 };
          } else if (action.payload.designs) {
            // Если payload содержит designs
            state.designs = action.payload.designs || [];
            state.pagination = action.payload.pagination || { total: 0, page: 1, limit: 20, pages: 0 };
          } else {
            // Fallback
            state.designs = [];
            state.pagination = { total: 0, page: 1, limit: 20, pages: 0 };
          }
        } else {
          state.designs = [];
          state.pagination = { total: 0, page: 1, limit: 20, pages: 0 };
        }
      })
      .addCase(fetchDesigns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDesignById.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.currentDesign = null;
      })
      .addCase(fetchDesignById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentDesign = action.payload;
        state.error = null;
      })
      .addCase(fetchDesignById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.currentDesign = null;
      })
      .addCase(fetchRelatedDesigns.fulfilled, (state, action) => {
        state.relatedDesigns = action.payload;
      })
      .addCase(toggleFavorite.pending, (state) => {
        // Не устанавливаем loading в true, чтобы не блокировать UI
      })
      .addCase(toggleFavorite.fulfilled, (state, action) => {
        const design = state.designs.find((d) => d.designId === action.payload.id);
        if (design) {
          design.isFavorite = action.payload.isFavorite;
        }
        if (state.currentDesign?.designId === action.payload.id) {
          state.currentDesign.isFavorite = action.payload.isFavorite;
        }
      })
      .addCase(toggleFavorite.rejected, (state, action) => {
        // Ошибка обрабатывается в компоненте через toast
        console.error('Toggle favorite error:', action.payload);
      })
      .addCase(toggleLike.fulfilled, (state, action) => {
        const design = state.designs.find((d) => d.designId === action.payload.id);
        if (design) {
          design.isLiked = action.payload.isLiked;
          design.likeCount += action.payload.isLiked ? 1 : -1;
        }
        if (state.currentDesign?.designId === action.payload.id) {
          state.currentDesign.isLiked = action.payload.isLiked;
          state.currentDesign.likeCount += action.payload.isLiked ? 1 : -1;
        }
      });
  },
});

export const { setFilters, clearFilters, clearCurrentDesign } = designsSlice.actions;
export default designsSlice.reducer;

