import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Chip,
  Rating,
  Button,
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { fetchHistory } from '../features/history/historySlice';
import apiClient from '../services/apiClient';

// Функция для создания красивого placeholder на основе названия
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
  const color = colors[(id || 0) % colors.length];
  const safeName = name || 'Без названия';
  const shortName = safeName.length > 20 ? safeName.substring(0, 17) + '...' : safeName;

  const svg = `
    <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad${id || 0}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color.bg};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${color.bg}dd;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="400" height="600" fill="url(#grad${id || 0})"/>
      <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="24" font-weight="bold" 
            fill="${color.text}" text-anchor="middle" dy=".3em">
        ${shortName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
      </text>
    </svg>
  `.trim();

  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
};

// Функция для получения URL изображения с обработкой via.placeholder.com
const getImageUrl = (photoUrl, designName, designId) => {
  if (!photoUrl) {
    return createDesignPlaceholder(designName || 'Без названия', designId || 0);
  }

  // Проверяем, не является ли это via.placeholder.com (который не работает)
  if (typeof photoUrl === 'string' && photoUrl.includes('via.placeholder.com')) {
    return createDesignPlaceholder(designName || 'Без названия', designId || 0);
  }

  // Если это уже data URI или полный URL, возвращаем как есть
  if (photoUrl.startsWith('data:') || photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    return photoUrl;
  }

  // Если это относительный путь, добавляем базовый URL API
  const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
  return `${baseUrl}${photoUrl.startsWith('/') ? photoUrl : '/' + photoUrl}`;
};

const HistoryPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { history, loading } = useSelector((state) => state.history);

  useEffect(() => {
    dispatch(fetchHistory());
  }, [dispatch]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography
        variant="h4"
        gutterBottom
        sx={{
          fontWeight: 700,
          color: '#333',
          mb: 4,
        }}
      >
        История маникюра
      </Typography>
      {history.length === 0 ? (
        <Box sx={{ textAlign: 'center', mt: 8 }}>
          <Typography variant="h6" gutterBottom>
            История пуста
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Добавьте первую запись из каталога дизайнов!
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Add />}
            onClick={() => navigate('/catalog')}
          >
            Перейти в каталог
          </Button>
        </Box>
      ) : (
        <Grid container spacing={{ xs: 2, sm: 3 }}>
          {history.map((entry) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={entry.historyId}>
              <Card
                sx={{
                  cursor: 'pointer',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  borderRadius: '24px',
                  boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  overflow: 'hidden',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 8px 30px 0 rgba(0, 0, 0, 0.12)',
                  },
                }}
                onClick={() => navigate(`/history/${entry.historyId}`)}
              >
                <Box
                  sx={{
                    position: 'relative',
                    width: '100%',
                    height: 200,
                      background: 'rgba(245, 247, 250, 0.8)',
                    borderRadius: '20px 20px 0 0',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CardMedia
                    component="img"
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      p: 1,
                    }}
                    image={
                      entry.mainPhotoUrl
                        ? getImageUrl(entry.mainPhotoUrl, entry.design?.name || 'История маникюра', entry.historyId)
                        : entry.design?.previewPhotoUrl
                        ? getImageUrl(entry.design.previewPhotoUrl, entry.design?.name || 'История маникюра', entry.design?.designId || entry.historyId)
                        : createDesignPlaceholder(entry.design?.name || 'История маникюра', entry.historyId)
                    }
                    alt="Manicure"
                    onError={(e) => {
                      if (!e.target.src.includes('data:image/svg+xml')) {
                        e.target.src = createDesignPlaceholder(entry.design?.name || 'История маникюра', entry.historyId);
                      }
                    }}
                  />
                </Box>
                <CardContent
                  sx={{
                    p: 2.5,
                    background: 'rgba(255, 255, 255, 0.5)',
                  }}
                >
                  <Typography
                    variant="h6"
                    component="h2"
                    sx={{
                      fontWeight: 600,
                      color: '#333',
                      mb: 1,
                    }}
                  >
                    {entry.design?.name || 'Без названия'}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#666',
                      mb: 1.5,
                    }}
                  >
                    {new Date(entry.dateDone).toLocaleDateString()}
                  </Typography>
                  {entry.rating && (
                    <Rating
                      value={entry.rating}
                      readOnly
                      size="small"
                      sx={{ mb: 1 }}
                    />
                  )}
                  {entry.shape && (
                    <Chip
                      label={entry.shape.name}
                      size="small"
                      sx={{
                        background: 'rgba(233, 30, 99, 0.1)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(233, 30, 99, 0.2)',
                        color: '#e91e63',
                        fontWeight: 500,
                        borderRadius: '12px',
                      }}
                    />
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default HistoryPage;

