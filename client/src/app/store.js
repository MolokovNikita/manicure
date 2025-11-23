import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import designsReducer from '../features/designs/designsSlice';
import historyReducer from '../features/history/historySlice';
import notificationsReducer from '../features/notifications/notificationsSlice';
import achievementsReducer from '../features/achievements/achievementsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    designs: designsReducer,
    history: historyReducer,
    notifications: notificationsReducer,
    achievements: achievementsReducer,
  },
});

