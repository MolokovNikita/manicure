import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  IconButton,
  Box,
  TextField,
  CircularProgress,
  Chip,
  CardActionArea,
  Button,
} from '@mui/material';
import { Favorite, FavoriteBorder, Add } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { fetchDesigns, toggleFavorite, setFilters } from '../features/designs/designsSlice';
import FiltersPanel from '../components/FiltersPanel';
import AddDesignDialog from '../components/AddDesignDialog';
import apiClient from '../services/apiClient';

// Функция для создания красивого placeholder на основе названия дизайна
const createDesignPlaceholder = (name, id) => {
  // Генерируем цвет на основе ID для разнообразия
  const colors = [
    { bg: '#F5F5DC', text: '#000000' }, // Бежевый
    { bg: '#FFB6C1', text: '#FFFFFF' }, // Розовый
    { bg: '#000000', text: '#FFD700' }, // Черный с золотым
    { bg: '#E0E0E0', text: '#808080' }, // Серый
    { bg: '#FF7F50', text: '#FFFFFF' }, // Коралловый
    { bg: '#FFF8DC', text: '#000000' }, // Кремовый
    { bg: '#00008B', text: '#FFD700' }, // Темно-синий
    { bg: '#FFFFFF', text: '#FF69B4' }, // Белый
    { bg: '#DC143C', text: '#FFFFFF' }, // Красный
    { bg: '#FFE4E1', text: '#FFB6C1' }, // Пастельный
  ];
  const color = colors[(id || 0) % colors.length];
  const safeName = name || 'Без названия';
  const shortName = safeName.length > 20 ? safeName.substring(0, 17) + '...' : safeName;
  
  // Создаем SVG с градиентом и текстом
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

const CatalogPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { designs, loading, filters, pagination } = useSelector((state) => state.designs);
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [imageColors, setImageColors] = useState({});
  const [gradientsLoading, setGradientsLoading] = useState(true);
  const [loadedImagesCount, setLoadedImagesCount] = useState(0);
  const totalImagesToProcess = useRef(0);
  const prevDesignIdsRef = useRef('');

  useEffect(() => {
    const fetchData = async () => {
      await dispatch(fetchDesigns(filters));
    };
    fetchData();
  }, [dispatch, JSON.stringify(filters)]);

  // Сброс состояния загрузки градиентов при изменении списка дизайнов
  useEffect(() => {
    if (designs && designs.length > 0) {
      // Подсчитываем количество изображений, которые нужно обработать (не SVG)
      const imagesToProcess = designs.filter(design => {
        if (!design) return false;
        let imageUrl = null;
        if (design.photos && Array.isArray(design.photos) && design.photos.length > 0) {
          const photoUrl = design.photos[0].photoUrl || design.photos[0].photo_url;
          if (photoUrl && typeof photoUrl === 'string') {
            if (photoUrl.includes('via.placeholder.com') || photoUrl.includes('data:image/svg+xml')) {
              return false; // SVG placeholder не нужно обрабатывать
            }
            imageUrl = photoUrl.startsWith('http') || photoUrl.startsWith('data:')
              ? photoUrl 
              : `${apiClient.defaults.baseURL.replace('/api', '')}${photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`}`;
          }
        }
        if (!imageUrl && design.previewPhotoUrl && typeof design.previewPhotoUrl === 'string') {
          const previewUrl = design.previewPhotoUrl;
          if (previewUrl.includes('via.placeholder.com') || previewUrl.includes('data:image/svg+xml')) {
            return false; // SVG placeholder не нужно обрабатывать
          }
          imageUrl = previewUrl.startsWith('http') || previewUrl.startsWith('data:') 
            ? previewUrl 
            : `${apiClient.defaults.baseURL.replace('/api', '')}${previewUrl.startsWith('/') ? previewUrl : `/${previewUrl}`}`;
        }
        return imageUrl && !imageUrl.includes('data:image/svg+xml') && !imageUrl.includes('via.placeholder.com');
      }).length;
      
      // Проверяем, изменилось ли количество дизайнов или их ID
      const currentDesignIds = designs.map(d => d.designId).sort().join(',');
      
      // Если это тот же список дизайнов (только обновлен isFavorite), не сбрасываем состояние
      if (currentDesignIds === prevDesignIdsRef.current && imageColors && Object.keys(imageColors).length > 0) {
        // Не сбрасываем, только обновляем счетчик если нужно
        totalImagesToProcess.current = imagesToProcess;
        // Проверяем, все ли изображения уже обработаны
        setImageColors(prev => {
          const processedCount = Object.keys(prev).filter(key => {
            const designId = parseInt(key);
            return designs.some(d => d.designId === designId);
          }).length;
          if (processedCount >= imagesToProcess && imagesToProcess > 0) {
            setGradientsLoading(false);
          }
          return prev;
        });
        return;
      }
      
      prevDesignIdsRef.current = currentDesignIds;
      totalImagesToProcess.current = imagesToProcess;
      setLoadedImagesCount(0);
      // Сохраняем существующие цвета для дизайнов, которые остались
      setImageColors(prev => {
        const newColors = {};
        designs.forEach(design => {
          if (prev[design.designId]) {
            newColors[design.designId] = prev[design.designId];
          }
        });
        return newColors;
      });
      // Если нет изображений для обработки, сразу выключаем лоадер
      if (imagesToProcess === 0) {
        setGradientsLoading(false);
      } else {
        // Проверяем, все ли изображения уже обработаны
        const processedCount = Object.keys(imageColors).filter(key => {
          const designId = parseInt(key);
          return designs.some(d => d.designId === designId);
        }).length;
        if (processedCount >= imagesToProcess) {
          setGradientsLoading(false);
        } else {
          setGradientsLoading(true);
        }
      }
    } else {
      setGradientsLoading(false);
      totalImagesToProcess.current = 0;
    }
  }, [designs]);

  const handleDesignClick = useCallback((id) => {
    navigate(`/designs/${id}`);
  }, [navigate]);

  const handleFavoriteToggle = useCallback((e, design) => {
    e.stopPropagation();
    
    if (!isAuthenticated) {
      toast.info('Для использования избранного необходимо авторизоваться', {
        position: 'top-right',
        autoClose: 3000,
        style: {
          borderRadius: '16px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
        },
      });
      return;
    }

    dispatch(toggleFavorite({
      id: design.designId,
      isFavorite: design.isFavorite,
      category: 'liked',
    })).then((result) => {
      if (toggleFavorite.fulfilled.match(result)) {
        toast.success(
          design.isFavorite ? 'Удалено из избранного' : 'Добавлено в избранное',
          {
            position: 'top-right',
            autoClose: 2000,
            style: {
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
            },
          }
        );
      } else {
        const errorMessage = result.payload || 'Не удалось обновить избранное';
        toast.error(errorMessage, {
          position: 'top-right',
          autoClose: 3000,
          style: {
            borderRadius: '16px',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
          },
        });
      }
    }).catch((error) => {
      console.error('Favorite toggle error:', error);
      toast.error('Ошибка при обновлении избранного', {
        position: 'top-right',
        autoClose: 3000,
        style: {
          borderRadius: '16px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
        },
      });
    });
  }, [dispatch, isAuthenticated]);

  const handleSearchChange = useCallback((e) => {
    const newFilters = { ...filters, search: e.target.value };
    dispatch(setFilters(newFilters));
    dispatch(fetchDesigns(newFilters));
  }, [dispatch, filters]);

  const handleDesignAdded = useCallback(() => {
    dispatch(fetchDesigns(filters));
    setAddDialogOpen(false);
  }, [dispatch, filters]);

  if (loading && designs.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: '#333',
          }}
        >
          Каталог дизайнов
        </Typography>
        {isAuthenticated && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setAddDialogOpen(true)}
            sx={{
              ml: 2,
              borderRadius: '12px',
            }}
          >
            Добавить дизайн
          </Button>
        )}
      </Box>
      <Box
        sx={{
          mb: 4,
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: '20px',
          p: 2.5,
          boxShadow: '0 2px 10px 0 rgba(0, 0, 0, 0.05)',
        }}
      >
        <TextField
          fullWidth
          placeholder="Поиск дизайнов..."
          value={filters.search}
          onChange={handleSearchChange}
          sx={{
            mb: 2,
            '& .MuiOutlinedInput-root': {
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              '& fieldset': {
                borderColor: 'rgba(0, 0, 0, 0.1)',
              },
              '&:hover fieldset': {
                borderColor: 'rgba(233, 30, 99, 0.3)',
              },
              '&.Mui-focused fieldset': {
                borderColor: '#e91e63',
              },
            },
          }}
        />
        <FiltersPanel />
      </Box>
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
          spacing={{ xs: 2, sm: 3 }} 
          sx={{ 
            mt: 1, 
            opacity: gradientsLoading ? 0 : 1,
            transition: 'opacity 0.3s ease-in-out',
            width: '100%',
          }}
        >
        {designs && Array.isArray(designs) && designs.length > 0 ? (
          designs.map((design) => {
            if (!design) return null;
          // Получаем URL изображения - сначала из photos, потом из previewPhotoUrl
          let imageUrl = null;
          
          // Проверяем photos массив
          if (design.photos && Array.isArray(design.photos) && design.photos.length > 0) {
            const photoUrl = design.photos[0].photoUrl || design.photos[0].photo_url;
            if (photoUrl) {
              // Проверяем, не является ли это via.placeholder.com (который не работает)
              if (typeof photoUrl === 'string' && photoUrl.includes('via.placeholder.com')) {
                // Создаем красивый placeholder на основе названия дизайна
                imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
              } else if (typeof photoUrl === 'string' && (photoUrl.startsWith('http') || photoUrl.startsWith('data:'))) {
                imageUrl = photoUrl;
              } else {
                // Локальные файлы - добавляем базовый URL
                imageUrl = `${apiClient.defaults.baseURL.replace('/api', '')}${photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`}`;
              }
            }
          }
          
          // Если нет в photos, используем previewPhotoUrl
          if (!imageUrl && design.previewPhotoUrl) {
            const previewUrl = design.previewPhotoUrl;
            // Проверяем, не является ли это via.placeholder.com (который не работает)
            if (typeof previewUrl === 'string' && previewUrl.includes('via.placeholder.com')) {
              // Создаем красивый placeholder на основе названия дизайна
              imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
            } else if (previewUrl.startsWith('http') || previewUrl.startsWith('data:')) {
              imageUrl = previewUrl;
            } else {
              // Локальные файлы - добавляем базовый URL
              const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
              imageUrl = `${baseUrl}${previewUrl.startsWith('/') ? previewUrl : `/${previewUrl}`}`;
            }
          }
          
          // Логируем для отладки первые несколько (закомментировано для продакшена)
          // if (designs.indexOf(design) < 3) {
          //   console.log(`Design ${design.designId} image URL:`, {
          //     previewPhotoUrl: design.previewPhotoUrl,
          //     photosCount: design.photos?.length,
          //     finalImageUrl: imageUrl,
          //   });
          // }
          
          // Fallback на красивый placeholder на основе названия
          if (!imageUrl || imageUrl === '' || imageUrl === 'null' || imageUrl === 'undefined' || imageUrl === null) {
            imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
          }
          
          return (
            <Grid 
              size={{ xs: 6, sm: 6, md: 4, lg: 3 }}
              key={design.designId}
              sx={{ display: 'flex', justifyContent: 'center', p: { xs: 1, sm: 1.5 } }}
            >
              <Card
                sx={{
                  width: { xs: '200px', sm: '250px', md: '300px', lg: '320px' },
                  height: { xs: '300px', sm: '450px' },
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  borderRadius: { xs: '16px', sm: '24px' },
                  boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.08)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  overflow: 'hidden',
                  position: 'relative',
                  willChange: 'transform',
                  boxSizing: 'border-box',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 8px 30px 0 rgba(0, 0, 0, 0.12)',
                  },
                }}
              >
                <CardActionArea
                  onClick={() => handleDesignClick(design.designId)}
                  sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    width: '100%',
                    '&:hover': {
                      backgroundColor: 'transparent',
                    },
                  }}
                >
                  <Box
                    sx={{
                      position: 'relative',
                      width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 24px)' },
                      maxWidth: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 24px)' },
                      height: { xs: '180px', sm: '280px' },
                      minHeight: { xs: '180px', sm: '280px' },
                      maxHeight: { xs: '180px', sm: '280px' },
                      borderRadius: { xs: '12px', sm: '20px' },
                      overflow: 'visible', // Должно быть visible, чтобы градиент &::before был виден
                      margin: { xs: '8px auto', sm: '12px auto' },
                      mb: 0,
                      boxSizing: 'border-box',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: { xs: '-10px', sm: '-15px' },
                        left: { xs: '-10px', sm: '-15px' },
                        right: { xs: '-10px', sm: '-15px' },
                        bottom: { xs: '-10px', sm: '-15px' },
                        borderRadius: { xs: '12px', sm: '20px' },
                        background: imageColors[design.designId] || 'rgba(233, 30, 99, 0.2)',
                        filter: 'blur(25px)',
                        zIndex: 1,
                        opacity: imageColors[design.designId] ? 0.5 : 0.3,
                      },
                    }}
                  >
                    {/* Размытый фон - только для реальных изображений, не для placeholder */}
                    {imageUrl && !imageUrl.includes('data:image/svg+xml') && (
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
                          borderRadius: { xs: '12px', sm: '20px' },
                        }}
                      />
                    )}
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
                        borderRadius: { xs: '12px', sm: '20px' },
                      }}
                    />
                    {/* Основное изображение */}
                    <Box
                      sx={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        maxWidth: '100%',
                        maxHeight: '100%',
                        borderRadius: { xs: '12px', sm: '20px' },
                        overflow: 'hidden',
                        zIndex: 2,
                        boxShadow: imageColors[design.designId] 
                          ? `0 0 20px ${imageColors[design.designId]}, 0 0 40px ${imageColors[design.designId]?.replace('0.3', '0.2')}, 0 0 60px ${imageColors[design.designId]?.replace('0.3', '0.1')}`
                          : '0 0 20px rgba(233, 30, 99, 0.3), 0 0 40px rgba(233, 30, 99, 0.2), 0 0 60px rgba(233, 30, 99, 0.1)',
                        boxSizing: 'border-box',
                      }}
                    >
                      {imageUrl ? (
                        <CardMedia
                          component="img"
                          sx={{
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                            maxWidth: '100%',
                            maxHeight: '100%',
                            minWidth: 0,
                            minHeight: 0,
                            objectFit: 'cover',
                            objectPosition: 'center',
                            borderRadius: { xs: '12px', sm: '20px' },
                            backgroundColor: '#f5f5f5',
                            display: 'block',
                            flexShrink: 0,
                          }}
                          image={imageUrl}
                          alt={design.name || 'Дизайн'}
                        onLoad={(e) => {
                          // Обрабатываем только реальные изображения, не SVG placeholder
                          if (!imageColors[design.designId] && imageUrl && !imageUrl.includes('data:image/svg+xml') && !imageUrl.includes('via.placeholder.com')) {
                            // Задержка для предотвращения скачков
                            setTimeout(() => {
                              getDominantColor(imageUrl, (color) => {
                                setImageColors(prev => {
                                  const newColors = { ...prev, [design.designId]: color };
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
                              if (!prev[design.designId]) {
                                const newColors = { ...prev, [design.designId]: 'rgba(233, 30, 99, 0.2)' };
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
                              e.target.src = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
                            }
                          }}
                          loading="lazy"
                        />
                      ) : (
                        <Box
                          sx={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#f5f5f5',
                            borderRadius: { xs: '12px', sm: '20px' },
                            color: '#999',
                          }}
                        >
                          <Typography variant="body2" sx={{ textAlign: 'center', p: 2 }}>
                            Нет фотографии
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>
                  <CardContent
                    sx={{
                      flexGrow: 1,
                      p: { xs: 1, sm: 1.5 },
                      background: 'rgba(255, 255, 255, 0.5)',
                      display: 'flex',
                      flexDirection: 'column',
                      minHeight: { xs: '100px', sm: '120px' },
                      width: '100%',
                      maxWidth: '100%',
                      boxSizing: 'border-box',
                      overflow: 'hidden',
                    }}
                  >
                    <Typography
                      variant="h6"
                      component="h2"
                      gutterBottom
                      noWrap
                      sx={{
                        fontWeight: 600,
                        color: '#333',
                        fontSize: { xs: '0.95rem', sm: '1.25rem' },
                        width: '100%',
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {design.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: { xs: 1, sm: 2 },
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        mb: { xs: 1, sm: 1.5 },
                        color: '#666',
                        fontSize: { xs: '0.75rem', sm: '0.875rem' },
                        flexGrow: 1,
                        width: '100%',
                        maxWidth: '100%',
                      }}
                    >
                      {design.description}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 }, flexWrap: 'wrap', mt: 'auto' }}>
                      <Chip
                        label={design.difficulty}
                        size="small"
                        sx={{
                          background: 'rgba(233, 30, 99, 0.1)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(233, 30, 99, 0.2)',
                          color: '#e91e63',
                          fontWeight: 500,
                          borderRadius: { xs: '8px', sm: '12px' },
                          fontSize: { xs: '0.65rem', sm: '0.75rem' },
                          height: { xs: 20, sm: 24 },
                        }}
                      />
                      {design.likeCount > 0 && (
                        <Chip
                          label={`❤️ ${design.likeCount}`}
                          size="small"
                          sx={{
                            background: 'rgba(0, 0, 0, 0.05)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(0, 0, 0, 0.1)',
                            color: '#666',
                            borderRadius: { xs: '8px', sm: '12px' },
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                            height: { xs: 20, sm: 24 },
                          }}
                        />
                      )}
                    </Box>
                  </CardContent>
                </CardActionArea>
                <IconButton
                  onClick={(e) => handleFavoriteToggle(e, design)}
                  sx={{
                    position: 'absolute',
                    top: { xs: 8, sm: 12 },
                    right: { xs: 8, sm: 12 },
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    borderRadius: { xs: '8px', sm: '12px' },
                    width: { xs: 32, sm: 40 },
                    height: { xs: 32, sm: 40 },
                    zIndex: 10,
                    boxShadow: '0 2px 8px 0 rgba(0, 0, 0, 0.15)',
                    '&:hover': {
                      background: 'rgba(255, 255, 255, 1)',
                      transform: 'scale(1.1)',
                      boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.2)',
                    },
                    '& svg': {
                      fontSize: { xs: '1.2rem', sm: '1.5rem' },
                    },
                  }}
                >
                  {design.isFavorite ? (
                    <Favorite sx={{ color: '#e91e63' }} />
                  ) : (
                    <FavoriteBorder sx={{ color: '#666' }} />
                  )}
                </IconButton>
              </Card>
            </Grid>
          );
          }).filter(Boolean)
        ) : (
          <Grid size={{ xs: 12 }}>
            <Box sx={{ width: '100%', textAlign: 'center', p: 4 }}>
              <Typography variant="body1" color="text.secondary">
                Дизайны не найдены
              </Typography>
            </Box>
          </Grid>
        )}
        </Grid>
      </Box>
      {designs.length === 0 && !loading && (
        <Typography variant="body1" align="center" sx={{ mt: 4 }}>
          Дизайны не найдены
        </Typography>
      )}
      <AddDesignDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onSuccess={handleDesignAdded}
      />
    </Box>
  );
};

export default CatalogPage;

