import { useEffect, useState, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardMedia,
  CardActionArea,
  Grid,
  Avatar,
  CircularProgress,
  Chip,
  Divider,
  Paper,
  IconButton,
  Button,
  TextField,
  Alert,
  InputAdornment,
  Tabs,
  Tab,
} from '@mui/material';
import { Favorite, Edit, PhotoCamera, Visibility, VisibilityOff, Save, Cancel, Check, Close } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { clientsApi } from '../services/clientsApi';
import { fetchHistory } from '../features/history/historySlice';
import { fetchMyAchievements } from '../features/achievements/achievementsSlice';
import { setUser } from '../features/auth/authSlice';
import { toggleFavorite } from '../features/designs/designsSlice';
import apiClient from '../services/apiClient';

// Функция для создания placeholder изображения
const createDesignPlaceholder = (name, id) => {
  const colors = [
    { bg: '#F5F5DC', text: '#000000' },
    { bg: '#FFB6C1', text: '#FFFFFF' },
    { bg: '#000000', text: '#FFD700' },
    { bg: '#E0E0E0', text: '#808080' },
    { bg: '#FF7F50', text: '#FFFFFF' },
    { bg: '#FFF8DC', text: '#000000' },
    { bg: '#00008B', text: '#FFD700' },
    { bg: '#FFFFFF', text: '#FF69B4' },
    { bg: '#DC143C', text: '#FFFFFF' },
    { bg: '#FFE4E1', text: '#FFB6C1' },
  ];
  const color = colors[id % colors.length];
  const shortName = name.length > 20 ? name.substring(0, 17) + '...' : name;

  const svg = `
    <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color.bg};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${color.bg}dd;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill="url(#grad${id})"/>
      <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="24" font-weight="bold" 
            fill="${color.text}" text-anchor="middle" dy=".3em">
        ${shortName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
      </text>
    </svg>
  `.trim();

  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
};

// Функция для получения URL изображения
const getImageUrl = (photoUrl, designName, designId) => {
  if (!photoUrl) {
    return createDesignPlaceholder(designName || 'No Image', designId || 0);
  }

  // Проверяем, не является ли это via.placeholder.com (который не работает)
  if (typeof photoUrl === 'string' && photoUrl.includes('via.placeholder.com')) {
    return createDesignPlaceholder(designName || 'No Image', designId || 0);
  }

  // Если это уже data URI или полный URL, возвращаем как есть
  if (photoUrl.startsWith('data:') || photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    return photoUrl;
  }

  // Если это относительный путь, добавляем базовый URL API
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  return `${apiBaseUrl}${photoUrl.startsWith('/') ? photoUrl : '/' + photoUrl}`;
};

// Функция для извлечения доминирующего цвета из изображения (оптимизированная)
const getDominantColor = (imageUrl, callback) => {
  // Используем requestIdleCallback для выполнения в свободное время
  if (window.requestIdleCallback) {
    window.requestIdleCallback(() => {
      extractColor(imageUrl, callback);
    }, { timeout: 2000 });
  } else {
    setTimeout(() => extractColor(imageUrl, callback), 100);
  }
};

const extractColor = (imageUrl, callback) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      // Уменьшаем размер для быстрой обработки
      const scale = Math.min(100 / img.width, 100 / img.height, 1);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // Обрабатываем только каждый 10-й пиксель для скорости
      let r = 0, g = 0, b = 0, count = 0;
      const step = 40;

      for (let i = 0; i < data.length; i += step) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }

      r = Math.floor(r / count);
      g = Math.floor(g / count);
      b = Math.floor(b / count);

      callback(`rgba(${r}, ${g}, ${b}, 0.3)`);
    } catch (e) {
      callback('rgba(233, 30, 99, 0.3)');
    }
  };
  img.onerror = () => {
    callback('rgba(233, 30, 99, 0.3)');
  };
  img.src = imageUrl;
};

const ProfilePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { history } = useSelector((state) => state.history);
  const { myAchievements } = useSelector((state) => state.achievements);
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [imageColors, setImageColors] = useState({});
  const [gradientsLoading, setGradientsLoading] = useState(true);
  const [avatarGradientColor, setAvatarGradientColor] = useState(null);
  const totalImagesToProcess = useRef(0);

  // Состояния редактирования для каждого поля
  const [editingField, setEditingField] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  // Временные значения для редактирования
  const [tempFirstName, setTempFirstName] = useState('');
  const [tempLastName, setTempLastName] = useState('');
  const [tempPhone, setTempPhone] = useState('');
  const [tempBio, setTempBio] = useState('');
  const [tempEmail, setTempEmail] = useState('');
  const [tempNewPassword, setTempNewPassword] = useState('');
  const [tempConfirmPassword, setTempConfirmPassword] = useState('');
  const [tempCurrentPassword, setTempCurrentPassword] = useState('');
  const [tempEmailPassword, setTempEmailPassword] = useState('');

  const [avatarPreview, setAvatarPreview] = useState(null);

  // Видимость паролей
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);

        // Загружаем профиль
        try {
          const profileResponse = await clientsApi.getProfile();
          console.log('Profile response:', profileResponse);

          // API возвращает response.data, который содержит { success: true, data: {...} }
          if (profileResponse && profileResponse.success && profileResponse.data) {
            setProfileData(profileResponse.data);
            dispatch(setUser(profileResponse.data));
          } else if (profileResponse && profileResponse.data) {
            // Если формат немного другой
            setProfileData(profileResponse.data);
            dispatch(setUser(profileResponse.data));
          } else if (profileResponse) {
            // Если данные напрямую в response
            setProfileData(profileResponse);
            dispatch(setUser(profileResponse));
          }
        } catch (profileError) {
          console.error('Profile API error:', profileError);
          // Если ошибка загрузки профиля, используем данные из store
          if (user) {
            setProfileData(user);
          }
        }

        // Загружаем историю, достижения и избранные параллельно
        try {
          await Promise.all([
            dispatch(fetchHistory()),
            dispatch(fetchMyAchievements()),
            loadFavorites(),
          ]);
        } catch (error) {
          console.error('Error loading history/achievements/favorites:', error);
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        // Если ошибка, используем данные из user
        if (user) {
          setProfileData(user);
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [dispatch]);

  const loadFavorites = async () => {
    try {
      setFavoritesLoading(true);
      const response = await clientsApi.getFavorites();
      if (response && response.success && response.data) {
        setFavorites(response.data);
      } else if (response && response.data) {
        setFavorites(response.data);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setFavoritesLoading(false);
    }
  };

  // Сброс состояния загрузки градиентов при изменении списка избранных
  useEffect(() => {
    if (favorites.length > 0) {
      // Подсчитываем количество изображений, которые нужно обработать (не SVG, не via.placeholder.com)
      const imagesToProcess = favorites.filter(favorite => {
        // Проверяем, есть ли реальное изображение (не placeholder)
        let imageUrl = null;
        if (favorite.photos && Array.isArray(favorite.photos) && favorite.photos.length > 0) {
          const photoUrl = favorite.photos[0].photoUrl || favorite.photos[0].photo_url;
          if (photoUrl && typeof photoUrl === 'string' && !photoUrl.includes('via.placeholder.com') && !photoUrl.includes('data:image/svg+xml')) {
            imageUrl = photoUrl;
          }
        }
        if (!imageUrl && favorite.previewPhotoUrl && typeof favorite.previewPhotoUrl === 'string' && !favorite.previewPhotoUrl.includes('via.placeholder.com') && !favorite.previewPhotoUrl.includes('data:image/svg+xml')) {
          imageUrl = favorite.previewPhotoUrl;
        }
        return imageUrl && typeof imageUrl === 'string';
      }).length;

      totalImagesToProcess.current = imagesToProcess;

      // Проверяем, сколько изображений уже обработано для текущего списка
      setImageColors(prev => {
        const processedCount = favorites.filter(f => {
          // Проверяем, есть ли реальное изображение (не placeholder)
          let imageUrl = null;
          if (f.photos && Array.isArray(f.photos) && f.photos.length > 0) {
            const photoUrl = f.photos[0].photoUrl || f.photos[0].photo_url;
            if (photoUrl && typeof photoUrl === 'string' && !photoUrl.includes('via.placeholder.com') && !photoUrl.includes('data:image/svg+xml')) {
              imageUrl = photoUrl;
            }
          }
          if (!imageUrl && f.previewPhotoUrl && typeof f.previewPhotoUrl === 'string' && !f.previewPhotoUrl.includes('via.placeholder.com') && !f.previewPhotoUrl.includes('data:image/svg+xml')) {
            imageUrl = f.previewPhotoUrl;
          }
          return prev[f.designId] && imageUrl && typeof imageUrl === 'string';
        }).length;

        // Если все изображения уже обработаны, выключаем лоадер
        if (processedCount >= imagesToProcess && imagesToProcess > 0) {
          setGradientsLoading(false);
        } else if (imagesToProcess > 0) {
          setGradientsLoading(true);
        } else {
          setGradientsLoading(false);
        }

        // Сохраняем только цвета для текущих избранных
        const newColors = {};
        favorites.forEach(favorite => {
          if (prev[favorite.designId]) {
            newColors[favorite.designId] = prev[favorite.designId];
          }
        });
        return newColors;
      });
    } else {
      setGradientsLoading(false);
      setImageColors({});
    }
  }, [favorites]);

  const handleDesignClick = useCallback((designId) => {
    navigate(`/designs/${designId}`);
  }, [navigate]);

  const handleFavoriteToggle = useCallback((e, design) => {
    e.stopPropagation();
    dispatch(toggleFavorite({
      id: design.designId,
      isFavorite: true, // В избранном все дизайны уже в избранном, поэтому всегда true (удаляем)
      category: design.category || 'liked',
    })).then((result) => {
      // Обновляем список избранных только при успешном выполнении
      if (toggleFavorite.fulfilled.match(result)) {
        // Оптимизация: обновляем локальное состояние вместо полной перезагрузки
        setFavorites(prev => prev.filter(f => f.designId !== design.designId));
        // Удаляем цвет градиента для удаленного дизайна
        setImageColors(prev => {
          const newColors = { ...prev };
          delete newColors[design.designId];
          return newColors;
        });
      } else {
        toast.error('Не удалось обновить избранное', {
          position: 'top-right',
          autoClose: 3000,
        });
      }
    }).catch((error) => {
      console.error('Favorite toggle error:', error);
      toast.error('Ошибка при обновлении избранного', {
        position: 'top-right',
        autoClose: 3000,
      });
    });
  }, [dispatch]);

  useEffect(() => {
    if (profileData || user) {
      const displayUser = profileData || user;
      setTempFirstName(displayUser.firstName || '');
      setTempLastName(displayUser.lastName || '');
      setTempPhone(displayUser.phone || '');
      setTempBio(displayUser.bio || '');
      setTempEmail(displayUser.email || '');
      const avatarUrl = displayUser.avatarUrl
        ? displayUser.avatarUrl.startsWith('http') || displayUser.avatarUrl.startsWith('data:')
          ? displayUser.avatarUrl
          : `${apiClient.defaults.baseURL.replace('/api', '')}${displayUser.avatarUrl.startsWith('/') ? displayUser.avatarUrl : `/${displayUser.avatarUrl}`}`
        : null;
      setAvatarPreview(avatarUrl);

      // Вычисляем градиент от аватара, если он есть
      if (avatarUrl && !avatarUrl.includes('data:image/svg+xml')) {
        getDominantColor(avatarUrl, (color) => {
          setAvatarGradientColor(color);
        });
      } else {
        setAvatarGradientColor(null);
      }
    }
  }, [profileData, user]);


  const startEditing = (field) => {
    const displayUser = profileData || user;
    setEditingField(field);
    if (field === 'firstName') setTempFirstName(displayUser.firstName || '');
    if (field === 'lastName') setTempLastName(displayUser.lastName || '');
    if (field === 'phone') setTempPhone(displayUser.phone || '');
    if (field === 'bio') setTempBio(displayUser.bio || '');
    if (field === 'email') setTempEmail(displayUser.email || '');
  };

  const cancelEditing = (field) => {
    setEditingField(null);
    const displayUser = profileData || user;
    if (field === 'firstName') setTempFirstName(displayUser.firstName || '');
    if (field === 'lastName') setTempLastName(displayUser.lastName || '');
    if (field === 'phone') setTempPhone(displayUser.phone || '');
    if (field === 'bio') setTempBio(displayUser.bio || '');
    if (field === 'email') setTempEmail(displayUser.email || '');
    if (field === 'password') {
      setTempCurrentPassword('');
      setTempNewPassword('');
      setTempConfirmPassword('');
    }
    if (field === 'email') {
      setTempEmailPassword('');
    }
  };

  const saveField = async (field) => {
    try {
      setEditLoading(true);
      const displayUser = profileData || user;

      if (field === 'firstName' || field === 'lastName' || field === 'phone' || field === 'bio') {
        await clientsApi.updateProfile({
          firstName: field === 'firstName' ? tempFirstName : displayUser.firstName,
          lastName: field === 'lastName' ? tempLastName : displayUser.lastName,
          phone: field === 'phone' ? tempPhone : displayUser.phone,
          bio: field === 'bio' ? tempBio : displayUser.bio,
        });
        toast.success('Данные успешно обновлены');
      } else if (field === 'email') {
        if (!tempEmail || !tempEmail.includes('@')) {
          toast.error('Введите корректный email');
          return;
        }
        await clientsApi.changeEmail(tempEmail, tempEmailPassword);
        toast.success('Email успешно изменен');
        setTempEmailPassword('');
      } else if (field === 'password') {
        if (tempNewPassword !== tempConfirmPassword) {
          toast.error('Пароли не совпадают');
          return;
        }
        if (tempNewPassword.length < 6) {
          toast.error('Пароль должен содержать минимум 6 символов');
          return;
        }
        await clientsApi.changePassword(tempCurrentPassword, tempNewPassword);
        toast.success('Пароль успешно изменен');
        setTempCurrentPassword('');
        setTempNewPassword('');
        setTempConfirmPassword('');
      }

      // Перезагружаем профиль
      const profileResponse = await clientsApi.getProfile();
      if (profileResponse && profileResponse.success && profileResponse.data) {
        setProfileData(profileResponse.data);
        dispatch(setUser(profileResponse.data));
      }

      setEditingField(null);
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Ошибка при обновлении';
      toast.error(errorMessage);
    } finally {
      setEditLoading(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Размер файла не должен превышать 5MB');
        return;
      }
      try {
        setEditLoading(true);
        await clientsApi.uploadAvatar(file);
        toast.success('Аватар успешно обновлен');
        const profileResponse = await clientsApi.getProfile();
        if (profileResponse && profileResponse.success && profileResponse.data) {
          setProfileData(profileResponse.data);
          dispatch(setUser(profileResponse.data));
        }
      } catch (error) {
        toast.error('Ошибка при загрузке аватара');
      } finally {
        setEditLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const displayUser = profileData || user;

  if (!displayUser) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Мой профиль
        </Typography>
        <Typography variant="body1" color="error">
          Не удалось загрузить данные профиля. Пожалуйста, войдите в систему.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#333' }}>
          Мой профиль
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Grid container spacing={3} sx={{ maxWidth: 1200, width: '100%' }}>
          <Grid size={{ xs: 12 }} sx={{ width: '100%' }}>
            <Card
              sx={{
                mb: 3,
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '24px',
                boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.08)',
              }}
            >
              <CardContent sx={{ pt: 4, px: 4 }}>
                {/* Аватар и имя вверху по центру */}
                <Box sx={{ textAlign: 'center', mb: 4 }}>
                  <Box
                    sx={{
                      position: 'relative',
                      display: 'inline-block',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: '-20px',
                        left: '-20px',
                        right: '-20px',
                        bottom: '-20px',
                        borderRadius: '50%',
                        background: avatarGradientColor || 'rgba(233, 30, 99, 0.2)',
                        filter: 'blur(30px)',
                        zIndex: 0,
                        opacity: avatarGradientColor ? 0.6 : 0.3,
                        transition: 'opacity 0.3s ease',
                      },
                    }}
                  >
                    <Avatar
                      src={avatarPreview || (displayUser.avatarUrl
                        ? displayUser.avatarUrl.startsWith('http') || displayUser.avatarUrl.startsWith('data:')
                          ? displayUser.avatarUrl
                          : `${apiClient.defaults.baseURL.replace('/api', '')}${displayUser.avatarUrl.startsWith('/') ? displayUser.avatarUrl : `/${displayUser.avatarUrl}`}`
                        : null)}
                      sx={{
                        width: 160,
                        height: 160,
                        mx: 'auto',
                        fontSize: '4rem',
                        border: `4px solid ${avatarGradientColor || 'rgba(233, 30, 99, 0.2)'}`,
                        mb: 2,
                        position: 'relative',
                        zIndex: 1,
                        boxShadow: avatarGradientColor
                          ? `0 0 30px ${avatarGradientColor}, 0 0 60px ${avatarGradientColor?.replace('0.3', '0.2')}, 0 0 90px ${avatarGradientColor?.replace('0.3', '0.1')}`
                          : '0 0 30px rgba(233, 30, 99, 0.3), 0 0 60px rgba(233, 30, 99, 0.2), 0 0 90px rgba(233, 30, 99, 0.1)',
                        transition: 'all 0.3s ease',
                      }}
                      onLoad={(e) => {
                        if (avatarPreview && !avatarPreview.includes('data:image/svg+xml') && !avatarGradientColor) {
                          setTimeout(() => {
                            getDominantColor(avatarPreview, (color) => {
                              setAvatarGradientColor(color);
                            });
                          }, 300);
                        }
                      }}
                    >
                      {displayUser.firstName?.[0]?.toUpperCase() || 'U'}
                    </Avatar>
                    <IconButton
                      component="label"
                      sx={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        bgcolor: 'primary.main',
                        color: 'white',
                        zIndex: 20,
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                        width: 40,
                        height: 40,
                        '&:hover': {
                          bgcolor: 'primary.dark',
                          transform: 'scale(1.1)',
                        },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <PhotoCamera />
                      <input
                        type="file"
                        hidden
                        accept="image/*"
                        onChange={handleAvatarChange}
                      />
                    </IconButton>
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                    {displayUser.firstName} {displayUser.lastName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {displayUser.email}
                  </Typography>
                </Box>

                {/* Статистика по центру */}
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 4, flexWrap: 'wrap' }}>
                  <Paper sx={{ p: 2.5, textAlign: 'center', background: 'rgba(233, 30, 99, 0.05)', borderRadius: '12px', minWidth: 120 }}>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {history.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Записей в истории
                    </Typography>
                  </Paper>
                  <Paper sx={{ p: 2.5, textAlign: 'center', background: 'rgba(233, 30, 99, 0.05)', borderRadius: '12px', minWidth: 120 }}>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {myAchievements.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Достижений
                    </Typography>
                  </Paper>
                  <Paper sx={{ p: 2.5, textAlign: 'center', background: 'rgba(233, 30, 99, 0.05)', borderRadius: '12px', minWidth: 120 }}>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {favorites.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Избранных
                    </Typography>
                  </Paper>
                  <Paper sx={{ p: 2.5, textAlign: 'center', background: 'rgba(233, 30, 99, 0.05)', borderRadius: '12px', minWidth: 120 }}>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {displayUser.reputationScore || 0}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Репутация
                    </Typography>
                  </Paper>
                </Box>

                <Divider sx={{ mb: 4 }} />

                {/* Редактируемые поля в компактном виде */}
                <Box sx={{ maxWidth: 800, mx: 'auto', width: '100%' }}>
                  <Grid container spacing={2} sx={{ width: '100%' }}>
                    {/* Имя */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        {editingField === 'firstName' ? (
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <TextField
                              fullWidth
                              label="Имя"
                              value={tempFirstName}
                              onChange={(e) => setTempFirstName(e.target.value)}
                              size="small"
                            />
                            <IconButton
                              onClick={() => saveField('firstName')}
                              disabled={editLoading}
                              color="primary"
                              sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                            >
                              <Check />
                            </IconButton>
                            <IconButton
                              onClick={() => cancelEditing('firstName')}
                              disabled={editLoading}
                              color="error"
                              sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                            >
                              <Close />
                            </IconButton>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                Имя
                              </Typography>
                              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                {displayUser.firstName || 'Не указано'}
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => startEditing('firstName')}
                              sx={{ color: 'text.secondary' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Фамилия */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        {editingField === 'lastName' ? (
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <TextField
                              fullWidth
                              label="Фамилия"
                              value={tempLastName}
                              onChange={(e) => setTempLastName(e.target.value)}
                              size="small"
                            />
                            <IconButton
                              onClick={() => saveField('lastName')}
                              disabled={editLoading}
                              color="primary"
                              sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                            >
                              <Check />
                            </IconButton>
                            <IconButton
                              onClick={() => cancelEditing('lastName')}
                              disabled={editLoading}
                              color="error"
                              sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                            >
                              <Close />
                            </IconButton>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                Фамилия
                              </Typography>
                              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                {displayUser.lastName || 'Не указано'}
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => startEditing('lastName')}
                              sx={{ color: 'text.secondary' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Email */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        {editingField === 'email' ? (
                          <Box>
                            <TextField
                              fullWidth
                              type="email"
                              label="Email"
                              value={tempEmail}
                              onChange={(e) => setTempEmail(e.target.value)}
                              size="small"
                              sx={{ mb: 2 }}
                            />
                            <TextField
                              fullWidth
                              type={showEmailPassword ? 'text' : 'password'}
                              label="Подтвердите паролем"
                              value={tempEmailPassword}
                              onChange={(e) => setTempEmailPassword(e.target.value)}
                              size="small"
                              sx={{ mb: 2 }}
                              InputProps={{
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton
                                      onClick={() => setShowEmailPassword(!showEmailPassword)}
                                      edge="end"
                                      size="small"
                                    >
                                      {showEmailPassword ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                  </InputAdornment>
                                ),
                              }}
                            />
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <IconButton
                                onClick={() => saveField('email')}
                                disabled={editLoading || !tempEmail || !tempEmailPassword}
                                color="primary"
                                sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                              >
                                <Check />
                              </IconButton>
                              <IconButton
                                onClick={() => cancelEditing('email')}
                                disabled={editLoading}
                                color="error"
                                sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                              >
                                <Close />
                              </IconButton>
                            </Box>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                Email
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {displayUser.email}
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => startEditing('email')}
                              sx={{ color: 'text.secondary' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Телефон */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        {editingField === 'phone' ? (
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <TextField
                              fullWidth
                              label="Телефон"
                              value={tempPhone}
                              onChange={(e) => setTempPhone(e.target.value)}
                              size="small"
                            />
                            <IconButton
                              onClick={() => saveField('phone')}
                              disabled={editLoading}
                              color="primary"
                              sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                            >
                              <Check />
                            </IconButton>
                            <IconButton
                              onClick={() => cancelEditing('phone')}
                              disabled={editLoading}
                              color="error"
                              sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                            >
                              <Close />
                            </IconButton>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                Телефон
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {displayUser.phone || 'Не указано'}
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => startEditing('phone')}
                              sx={{ color: 'text.secondary' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Биография */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        {editingField === 'bio' ? (
                          <Box>
                            <TextField
                              fullWidth
                              label="О себе"
                              value={tempBio}
                              onChange={(e) => setTempBio(e.target.value)}
                              multiline
                              rows={3}
                              size="small"
                              sx={{ mb: 1 }}
                            />
                            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                              <IconButton
                                onClick={() => saveField('bio')}
                                disabled={editLoading}
                                color="primary"
                                sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                              >
                                <Check />
                              </IconButton>
                              <IconButton
                                onClick={() => cancelEditing('bio')}
                                disabled={editLoading}
                                color="error"
                                sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                              >
                                <Close />
                              </IconButton>
                            </Box>
                          </Box>
                        ) : (
                          <Box sx={{ p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                  О себе
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {displayUser.bio || 'Не указано'}
                                </Typography>
                              </Box>
                              <IconButton
                                size="small"
                                onClick={() => startEditing('bio')}
                                sx={{ color: 'text.secondary', ml: 1 }}
                              >
                                <Edit fontSize="small" />
                              </IconButton>
                            </Box>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Смена пароля */}
                    <Grid size={{ xs: 12 }} sx={{ width: '100%', minWidth: 0, flex: '1 1 100%' }}>
                      <Box sx={{ width: '100%' }}>
                        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                          Безопасность
                        </Typography>
                        {editingField === 'password' ? (
                          <Box>
                            <TextField
                              fullWidth
                              type={showCurrentPassword ? 'text' : 'password'}
                              label="Текущий пароль"
                              value={tempCurrentPassword}
                              onChange={(e) => setTempCurrentPassword(e.target.value)}
                              size="small"
                              sx={{ mb: 2 }}
                              InputProps={{
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton
                                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                      edge="end"
                                      size="small"
                                    >
                                      {showCurrentPassword ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                  </InputAdornment>
                                ),
                              }}
                            />
                            <TextField
                              fullWidth
                              type={showNewPassword ? 'text' : 'password'}
                              label="Новый пароль"
                              value={tempNewPassword}
                              onChange={(e) => setTempNewPassword(e.target.value)}
                              size="small"
                              sx={{ mb: 2 }}
                              InputProps={{
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton
                                      onClick={() => setShowNewPassword(!showNewPassword)}
                                      edge="end"
                                      size="small"
                                    >
                                      {showNewPassword ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                  </InputAdornment>
                                ),
                              }}
                            />
                            <TextField
                              fullWidth
                              type={showConfirmPassword ? 'text' : 'password'}
                              label="Подтвердите пароль"
                              value={tempConfirmPassword}
                              onChange={(e) => setTempConfirmPassword(e.target.value)}
                              size="small"
                              sx={{ mb: 2 }}
                              InputProps={{
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton
                                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                      edge="end"
                                      size="small"
                                    >
                                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                  </InputAdornment>
                                ),
                              }}
                            />
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <IconButton
                                onClick={() => saveField('password')}
                                disabled={editLoading || !tempCurrentPassword || !tempNewPassword || !tempConfirmPassword}
                                color="primary"
                                sx={{ bgcolor: 'primary.light', '&:hover': { bgcolor: 'primary.main' } }}
                              >
                                <Check />
                              </IconButton>
                              <IconButton
                                onClick={() => cancelEditing('password')}
                                disabled={editLoading}
                                color="error"
                                sx={{ bgcolor: 'error.light', '&:hover': { bgcolor: 'error.main' } }}
                              >
                                <Close />
                              </IconButton>
                            </Box>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, borderRadius: '8px', '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.02)' } }}>
                            <Box>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                Пароль
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                ••••••••
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => startEditing('password')}
                              sx={{ color: 'text.secondary' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </Box>

                {/* Избранные дизайны */}
                <Divider sx={{ my: 4 }} />
                <Box>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                    Избранные дизайны
                  </Typography>
                  <Divider sx={{ mb: 3 }} />
                  {favoritesLoading ? (
                    <Box display="flex" justifyContent="center" p={3}>
                      <CircularProgress />
                    </Box>
                  ) : favorites.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
                      У вас пока нет избранных дизайнов
                    </Typography>
                  ) : (
                    <Box sx={{ position: 'relative' }}>
                      {gradientsLoading && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            background: 'rgba(255, 255, 255, 0.9)',
                            backdropFilter: 'blur(10px)',
                            zIndex: 1000,
                            borderRadius: '20px',
                            minHeight: '400px',
                          }}
                        >
                          <CircularProgress size={60} sx={{ color: '#e91e63' }} />
                        </Box>
                      )}
                      <Grid
                        container
                        spacing={2}
                        sx={{
                          justifyContent: 'center',
                          opacity: gradientsLoading ? 0 : 1,
                          transition: 'opacity 0.3s ease-in-out',
                        }}
                      >
                        {favorites.map((favorite) => {
                          // Получаем изображение: сначала из photos, потом из previewPhotoUrl
                          let imageUrl = null;
                          if (favorite.photos && Array.isArray(favorite.photos) && favorite.photos.length > 0) {
                            const photoUrl = favorite.photos[0].photoUrl || favorite.photos[0].photo_url;
                            if (photoUrl && typeof photoUrl === 'string') {
                              if (photoUrl.includes('via.placeholder.com') || photoUrl.includes('data:image/svg+xml')) {
                                imageUrl = createDesignPlaceholder(favorite.name || 'Без названия', favorite.designId || 0);
                              } else if (photoUrl.startsWith('http') || photoUrl.startsWith('data:')) {
                                imageUrl = photoUrl;
                              } else {
                                const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
                                imageUrl = `${baseUrl}${photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`}`;
                              }
                            }
                          }

                          if (!imageUrl && favorite.previewPhotoUrl) {
                            imageUrl = getImageUrl(favorite.previewPhotoUrl, favorite.name, favorite.designId);
                          }

                          // Fallback на placeholder
                          if (!imageUrl || imageUrl === '' || imageUrl === 'null' || imageUrl === 'undefined' || imageUrl === null) {
                            imageUrl = createDesignPlaceholder(favorite.name || 'Без названия', favorite.designId || 0);
                          }

                          return (
                            <Grid size={{ xs: 6, sm: 4, md: 3, lg: 2.4 }} key={favorite.favoriteId} sx={{ display: 'flex', justifyContent: 'center', p: 1, boxSizing: 'border-box' }}>
                              <Card
                                sx={{
                                  position: 'relative',
                                  background: 'rgba(255, 255, 255, 0.95)',
                                  backdropFilter: 'blur(10px)',
                                  WebkitBackdropFilter: 'blur(10px)',
                                  border: '1px solid rgba(0, 0, 0, 0.08)',
                                  borderRadius: '24px',
                                  boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.08)',
                                  transition: 'all 0.3s ease',
                                  overflow: 'hidden',
                                  width: '100%',
                                  maxWidth: '100%',
                                  height: '100%',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: '0 8px 30px 0 rgba(0, 0, 0, 0.12)',
                                  },
                                }}
                              >
                                <CardActionArea
                                  onClick={() => handleDesignClick(favorite.designId)}
                                  sx={{
                                    flexGrow: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    '&:hover': {
                                      backgroundColor: 'transparent',
                                    },
                                  }}
                                >
                                  <Box
                                    sx={{
                                      position: 'relative',
                                      width: 'calc(100% - 24px)',
                                      height: 250,
                                      borderRadius: '20px',
                                      overflow: 'visible',
                                      margin: '12px auto',
                                      mb: 0,
                                      '&::before': {
                                        content: '""',
                                        position: 'absolute',
                                        top: '-15px',
                                        left: '-15px',
                                        right: '-15px',
                                        bottom: '-15px',
                                        borderRadius: '20px',
                                        background: imageColors[favorite.designId] || 'rgba(233, 30, 99, 0.2)',
                                        filter: 'blur(25px)',
                                        zIndex: 1,
                                        opacity: imageColors[favorite.designId] ? 0.5 : 0.3,
                                      },
                                    }}
                                  >
                                    {/* Размытый фон */}
                                    <Box
                                      sx={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        backgroundImage: `url(${imageUrl})`,
                                        backgroundSize: 'cover',
                                        backgroundPosition: 'center',
                                        backgroundRepeat: 'no-repeat',
                                        filter: 'blur(20px)',
                                        transform: 'scale(1.2)',
                                        opacity: 0.4,
                                        zIndex: 0,
                                        borderRadius: '20px',
                                      }}
                                    />
                                    {/* Затемнение для лучшей видимости */}
                                    <Box
                                      sx={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        background: 'rgba(255, 255, 255, 0.3)',
                                        zIndex: 1,
                                        borderRadius: '20px',
                                      }}
                                    />
                                    {/* Основное изображение */}
                                    <Box
                                      sx={{
                                        position: 'relative',
                                        width: '100%',
                                        height: '100%',
                                        borderRadius: '20px',
                                        overflow: 'hidden',
                                        zIndex: 2,
                                        boxShadow: imageColors[favorite.designId]
                                          ? `0 0 20px ${imageColors[favorite.designId]}, 0 0 40px ${imageColors[favorite.designId]?.replace('0.3', '0.2')}, 0 0 60px ${imageColors[favorite.designId]?.replace('0.3', '0.1')}`
                                          : '0 0 20px rgba(233, 30, 99, 0.3), 0 0 40px rgba(233, 30, 99, 0.2), 0 0 60px rgba(233, 30, 99, 0.1)',
                                      }}
                                    >
                                      <CardMedia
                                        component="img"
                                        sx={{
                                          position: 'relative',
                                          width: '100%',
                                          height: '100%',
                                          objectFit: 'cover',
                                          borderRadius: '20px',
                                        }}
                                        image={imageUrl}
                                        alt={favorite.name}
                                        onLoad={(e) => {
                                          // Обрабатываем только реальные изображения, не SVG placeholder и не via.placeholder.com
                                          if (!imageColors[favorite.designId] && !imageUrl.includes('data:image/svg+xml') && !imageUrl.includes('via.placeholder.com')) {
                                            // Задержка для предотвращения скачков
                                            setTimeout(() => {
                                              getDominantColor(imageUrl, (color) => {
                                                setImageColors(prev => {
                                                  const newColors = { ...prev, [favorite.designId]: color };
                                                  const newCount = Object.keys(newColors).length;

                                                  // Если все изображения обработаны, скрываем лоадер
                                                  if (newCount >= totalImagesToProcess.current && totalImagesToProcess.current > 0) {
                                                    setGradientsLoading(false);
                                                  }

                                                  return newColors;
                                                });
                                              });
                                            }, 300);
                                          } else if (imageUrl && (imageUrl.includes('data:image/svg+xml') || imageUrl.includes('via.placeholder.com'))) {
                                            // Для placeholder сразу уменьшаем счетчик обработанных
                                            setImageColors(prev => {
                                              if (!prev[favorite.designId]) {
                                                const newColors = { ...prev, [favorite.designId]: 'rgba(233, 30, 99, 0.2)' };
                                                const newCount = Object.keys(newColors).length;
                                                if (newCount >= totalImagesToProcess.current && totalImagesToProcess.current > 0) {
                                                  setGradientsLoading(false);
                                                }
                                                return newColors;
                                              }
                                              return prev;
                                            });
                                          }
                                        }}
                                        onError={(e) => {
                                          if (!e.target.src.includes('data:image/svg+xml')) {
                                            e.target.src = createDesignPlaceholder(favorite.name, favorite.designId);
                                          }
                                        }}
                                        loading="lazy"
                                      />
                                    </Box>
                                  </Box>
                                  <CardContent
                                    sx={{
                                      flexGrow: 1,
                                      p: 2.5,
                                      background: 'rgba(255, 255, 255, 0.5)',
                                    }}
                                  >
                                    <Typography
                                      variant="body2"
                                      noWrap
                                      title={favorite.name}
                                      sx={{
                                        color: '#333',
                                        fontWeight: 500,
                                        mb: 1,
                                      }}
                                    >
                                      {favorite.name}
                                    </Typography>
                                    {favorite.category && favorite.category !== 'liked' && (
                                      <Chip
                                        label={favorite.category}
                                        size="small"
                                        sx={{
                                          height: 20,
                                          fontSize: '0.7rem',
                                          background: 'rgba(233, 30, 99, 0.1)',
                                          backdropFilter: 'blur(10px)',
                                          border: '1px solid rgba(233, 30, 99, 0.2)',
                                          color: '#e91e63',
                                          borderRadius: '12px',
                                        }}
                                      />
                                    )}
                                  </CardContent>
                                </CardActionArea>
                                <IconButton
                                  onClick={(e) => handleFavoriteToggle(e, favorite)}
                                  sx={{
                                    position: 'absolute',
                                    top: 12,
                                    right: 12,
                                    background: 'rgba(255, 255, 255, 0.95)',
                                    backdropFilter: 'blur(10px)',
                                    border: '1px solid rgba(0, 0, 0, 0.1)',
                                    borderRadius: '12px',
                                    width: 40,
                                    height: 40,
                                    zIndex: 10,
                                    boxShadow: '0 2px 8px 0 rgba(0, 0, 0, 0.15)',
                                    '&:hover': {
                                      background: 'rgba(255, 255, 255, 1)',
                                      transform: 'scale(1.1)',
                                      boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.2)',
                                    },
                                  }}
                                >
                                  <Favorite sx={{ color: '#e91e63' }} />
                                </IconButton>
                              </Card>
                            </Grid>
                          );
                        })}
                      </Grid>
                    </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default ProfilePage;

