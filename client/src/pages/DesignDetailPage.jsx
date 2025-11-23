import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CardMedia,
  Grid,
  Chip,
  IconButton,
  CircularProgress,
  Avatar,
} from '@mui/material';
import { Favorite, FavoriteBorder, ThumbUp, ThumbUpOutlined, History, ArrowBack, Edit } from '@mui/icons-material';
import { toast } from 'react-toastify';
import ImageGallery from 'react-image-gallery';
import 'react-image-gallery/styles/css/image-gallery.css';
import { fetchDesignById, fetchRelatedDesigns, toggleFavorite, toggleLike } from '../features/designs/designsSlice';
import AddToHistoryDialog from '../components/AddToHistoryDialog';
import DesignComments from '../components/DesignComments';
import apiClient from '../services/apiClient';

const DesignDetailPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentDesign, relatedDesigns, loading } = useSelector((state) => state.designs);
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const isAdmin = user?.role === 'admin' || user?.role === 'moderator';
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);

  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      setError(null);
      dispatch(fetchDesignById(id))
        .then((result) => {
          if (fetchDesignById.rejected.match(result)) {
            setError(result.payload || 'Не удалось загрузить дизайн');
          }
        });
      dispatch(fetchRelatedDesigns(id));
    }
  }, [dispatch, id]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !currentDesign) {
    return (
      <Box>
        <Button
          onClick={() => navigate(-1)}
          startIcon={<ArrowBack />}
          sx={{
            mb: 2,
            borderRadius: '12px',
            textTransform: 'none',
            fontWeight: 500,
          }}
        >
          Назад
        </Button>
        <Typography variant="h5" color="error" gutterBottom>
          {error || 'Дизайн не найден'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Попробуйте вернуться в каталог и выбрать другой дизайн.
        </Typography>
      </Box>
    );
  }

  // Функция для формирования полного URL аватара
  const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return null;
    
    // Если это уже полный URL
    if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://') || avatarUrl.startsWith('data:')) {
      return avatarUrl;
    }
    
    // Формируем полный URL
    const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
    return `${baseUrl}${avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`}`;
  };

  // Функция для создания placeholder изображения (такая же как в CatalogPage)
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
    const shortName = (name || 'No Image').length > 20 ? (name || 'No Image').substring(0, 17) + '...' : (name || 'No Image');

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

  const getImageUrl = (url) => {
    if (!url) return createDesignPlaceholder('No Image', 0);
    // Проверяем, не является ли это via.placeholder.com (который не работает)
    if (url.includes('via.placeholder.com')) {
      return createDesignPlaceholder(currentDesign?.name || 'No Image', currentDesign?.designId || 0);
    }
    if (url.startsWith('data:')) return url;
    if (url.startsWith('http')) return url;
    const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
    return `${baseUrl}${url.startsWith('/') ? url : `/${url}`}`;
  };

  const images = currentDesign.photos?.length > 0
    ? currentDesign.photos.map((photo) => ({
      original: getImageUrl(photo.photoUrl),
      thumbnail: getImageUrl(photo.photoUrl),
    }))
    : [{
      original: getImageUrl(currentDesign.previewPhotoUrl),
      thumbnail: getImageUrl(currentDesign.previewPhotoUrl)
    }];

  return (
    <Box>
      <Button
        onClick={() => navigate(-1)}
        startIcon={<ArrowBack />}
        sx={{
          mb: 3,
          borderRadius: '12px',
          textTransform: 'none',
          fontWeight: 500,
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          color: '#333',
          boxShadow: '0 2px 8px 0 rgba(0, 0, 0, 0.05)',
          '&:hover': {
            background: 'rgba(255, 255, 255, 1)',
            boxShadow: '0 4px 12px 0 rgba(0, 0, 0, 0.1)',
            transform: 'translateY(-1px)',
          },
        }}
      >
        Назад
      </Button>
      <Grid container spacing={{ xs: 2, md: 3 }}>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          <Box
            sx={{
              width: '100%',
              maxWidth: '100%',
              overflow: 'hidden',
              '& .image-gallery': {
                width: '100%',
                maxWidth: '100%',
              },
              '& .image-gallery-content': {
                width: '100%',
                maxWidth: '100%',
              },
              '& .image-gallery-slide-wrapper': {
                width: '100%',
                maxWidth: '100%',
                overflow: 'hidden',
              },
              '& .image-gallery-slides': {
                width: '100%',
                maxWidth: '100%',
                overflow: 'hidden',
              },
              '& .image-gallery-slide': {
                width: '100% !important',
                maxWidth: '100% !important',
                overflow: 'hidden',
                '& img': {
                  width: '100% !important',
                  maxWidth: '100% !important',
                  height: 'auto !important',
                  maxHeight: '600px !important',
                  objectFit: 'contain !important',
                  display: 'block !important',
                },
              },
              '& .image-gallery-image': {
                width: '100% !important',
                maxWidth: '100% !important',
                height: 'auto !important',
                maxHeight: '600px !important',
                objectFit: 'contain !important',
                display: 'block !important',
              },
            }}
          >
            <ImageGallery items={images} />
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <Typography variant="h4" gutterBottom>
            {currentDesign.name}
          </Typography>
          
          {/* Информация об авторе */}
          {currentDesign.author && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Avatar
                src={getAvatarUrl(currentDesign.author.avatarUrl)}
                sx={{ width: 32, height: 32 }}
              >
                {((currentDesign.author.firstName || currentDesign.author.email || 'A').charAt(0)).toUpperCase()}
              </Avatar>
              <Typography variant="body2" color="text.secondary">
                Автор:{' '}
                <strong>
                  {currentDesign.author.firstName && currentDesign.author.lastName
                    ? `${currentDesign.author.firstName} ${currentDesign.author.lastName}`
                    : currentDesign.author.email || 'Пользователь'}
                </strong>
              </Typography>
            </Box>
          )}
          
          <Typography variant="body1" paragraph>
            {currentDesign.description}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
            <Chip label={currentDesign.difficulty} />
            <Chip label={`${currentDesign.viewCount || 0} просмотров`} />
            <Chip label={`${currentDesign.likeCount || 0} лайков`} />
            {currentDesign.commentCount !== undefined && (
              <Chip label={`${currentDesign.commentCount} комментариев`} />
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <IconButton
              onClick={() => {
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
                  id: currentDesign.designId,
                  isFavorite: currentDesign.isFavorite,
                  category: 'liked',
                })).then((result) => {
                  if (toggleFavorite.fulfilled.match(result)) {
                    toast.success(
                      currentDesign.isFavorite ? 'Удалено из избранного' : 'Добавлено в избранное',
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
                  }
                });
              }}
              sx={{
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                borderRadius: '12px',
                color: currentDesign.isFavorite ? '#e91e63' : '#333',
                '&:hover': {
                  background: 'rgba(233, 30, 99, 0.1)',
                  transform: 'scale(1.1)',
                },
              }}
            >
              {currentDesign.isFavorite ? <Favorite /> : <FavoriteBorder />}
            </IconButton>
            <IconButton
              onClick={() => dispatch(toggleLike({
                id: currentDesign.designId,
                isLiked: currentDesign.isLiked,
              }))}
              color={currentDesign.isLiked ? 'primary' : 'default'}
            >
              {currentDesign.isLiked ? <ThumbUp /> : <ThumbUpOutlined />}
            </IconButton>
            {isAuthenticated && (
              <Button
                variant="outlined"
                startIcon={<History />}
                onClick={() => setHistoryDialogOpen(true)}
              >
                В историю
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="contained"
                color="secondary"
                startIcon={<Edit />}
                onClick={() => navigate(`/designs/${id}/edit`)}
                sx={{
                  background: 'linear-gradient(45deg, #e91e63 30%, #f50057 90%)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #c2185b 30%, #e91e63 90%)',
                  },
                }}
              >
                Редактировать
              </Button>
            )}
          </Box>
          {currentDesign.techniques && currentDesign.techniques.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="h6" gutterBottom>
                Техники:
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {currentDesign.techniques.map((tech) => (
                  <Chip key={tech.techniqueId} label={tech.name} />
                ))}
              </Box>
            </Box>
          )}
          {currentDesign.colors && currentDesign.colors.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="h6" gutterBottom>
                Цвета:
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {currentDesign.colors.map((color) => (
                  <Chip
                    key={color.colorId}
                    label={color.name}
                    sx={{ bgcolor: color.hexCode, color: 'white' }}
                  />
                ))}
              </Box>
            </Box>
          )}
        </Grid>
      </Grid>
      {relatedDesigns && relatedDesigns.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h5" gutterBottom>
            Похожие дизайны
          </Typography>
          <Grid container spacing={2}>
            {relatedDesigns.slice(0, 4).map((design) => {
              // Получаем изображение: сначала из photos, потом из previewPhotoUrl
              let imageUrl = null;
              if (design.photos && Array.isArray(design.photos) && design.photos.length > 0) {
                const photoUrl = design.photos[0].photoUrl || design.photos[0].photo_url;
                if (photoUrl && typeof photoUrl === 'string') {
                  if (photoUrl.includes('via.placeholder.com') || photoUrl.includes('data:image/svg+xml')) {
                    imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
                  } else if (photoUrl.startsWith('http') || photoUrl.startsWith('data:')) {
                    imageUrl = photoUrl;
                  } else {
                    const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
                    imageUrl = `${baseUrl}${photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`}`;
                  }
                }
              }

              if (!imageUrl && design.previewPhotoUrl) {
                const previewUrl = design.previewPhotoUrl;
                if (typeof previewUrl === 'string' && previewUrl.includes('via.placeholder.com')) {
                  imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
                } else if (previewUrl.startsWith('http') || previewUrl.startsWith('data:')) {
                  imageUrl = previewUrl;
                } else {
                  const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
                  imageUrl = `${baseUrl}${previewUrl.startsWith('/') ? previewUrl : `/${previewUrl}`}`;
                }
              }

              // Fallback на placeholder
              if (!imageUrl || imageUrl === '' || imageUrl === 'null' || imageUrl === 'undefined' || imageUrl === null) {
                imageUrl = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
              }

              return (
                <Grid size={{ xs: 6, sm: 4, md: 3 }} key={design.designId}>
                  <Card
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/designs/${design.designId}`)}
                  >
                    <CardMedia
                      component="img"
                      height="150"
                      image={imageUrl}
                      alt={design.name}
                      onError={(e) => {
                        if (!e.target.src.includes('data:image/svg+xml')) {
                          e.target.src = createDesignPlaceholder(design.name || 'Без названия', design.designId || 0);
                        }
                      }}
                    />
                    <CardContent>
                      <Typography variant="body2" noWrap>
                        {design.name}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}
      <AddToHistoryDialog
        open={historyDialogOpen}
        onClose={() => setHistoryDialogOpen(false)}
        designId={currentDesign.designId}
      />
      
      {/* Комментарии */}
      <Box sx={{ mt: 4 }}>
        <DesignComments designId={currentDesign.designId} currentUserId={user?.clientId || user?.userId} />
      </Box>
    </Box>
  );
};

export default DesignDetailPage;

