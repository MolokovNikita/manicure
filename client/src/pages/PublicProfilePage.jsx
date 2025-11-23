import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Typography,
  Avatar,
  Card,
  CardContent,
  CardMedia,
  Grid,
  Chip,
  CircularProgress,
  Tabs,
  Tab,
  Divider,
  Button,
} from '@mui/material';
import {
  Favorite,
  Star,
  History,
  Palette,
  Verified,
  ArrowBack,
} from '@mui/icons-material';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';

const PublicProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get(`/clients/${userId}`);
      setProfile(response.data.data);
    } catch (error) {
      console.error('Error loading profile:', error);
      setError(error.response?.data?.message || 'Не удалось загрузить профиль');
      toast.error('Не удалось загрузить профиль пользователя');
    } finally {
      setLoading(false);
    }
  };

  const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return null;
    if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://') || avatarUrl.startsWith('data:')) {
      return avatarUrl;
    }
    const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
    return `${baseUrl}${avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`}`;
  };

  const getUserName = (client) => {
    if (!client) return 'Пользователь';
    const firstName = client.firstName || '';
    const lastName = client.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Пользователь';
  };

  const createDesignPlaceholder = (name, id) => {
    const colors = [
      { bg: '#F5F5DC', text: '#000000' },
      { bg: '#FFB6C1', text: '#FFFFFF' },
      { bg: '#000000', text: '#FFD700' },
      { bg: '#E0E0E0', text: '#808080' },
      { bg: '#FF7F50', text: '#FFFFFF' },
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
              fill="${color.text}" text-anchor="middle" dominant-baseline="middle">${shortName}</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  };

  const getImageUrl = (previewPhotoUrl, designId, name) => {
    if (!previewPhotoUrl) {
      return createDesignPlaceholder(name, designId);
    }
    if (previewPhotoUrl.startsWith('http://') || previewPhotoUrl.startsWith('https://') || previewPhotoUrl.startsWith('data:')) {
      return previewPhotoUrl;
    }
    const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
    return `${baseUrl}${previewPhotoUrl.startsWith('/') ? previewPhotoUrl : `/${previewPhotoUrl}`}`;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Box>
        <Button
          onClick={() => navigate(-1)}
          startIcon={<ArrowBack />}
          sx={{ mb: 2 }}
        >
          Назад
        </Button>
        <Typography variant="h5" color="error" gutterBottom>
          {error || 'Профиль не найден'}
        </Typography>
      </Box>
    );
  }

  const { client, statistics, favorites, authoredDesigns, achievements } = profile;

  return (
    <Box>
      <Button
        onClick={() => navigate(-1)}
        startIcon={<ArrowBack />}
        sx={{ mb: 3 }}
      >
        Назад
      </Button>

      {/* Профиль пользователя */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={3}>
            <Avatar
              src={getAvatarUrl(client.avatarUrl)}
              sx={{ width: 100, height: 100 }}
            >
              {getUserName(client).charAt(0).toUpperCase()}
            </Avatar>
            <Box flex={1}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Typography variant="h4">
                  {getUserName(client)}
                </Typography>
                {client.isVerified && (
                  <Verified color="primary" />
                )}
              </Box>
              {client.bio && (
                <Typography variant="body2" color="text.secondary" paragraph>
                  {client.bio}
                </Typography>
              )}
              <Box display="flex" gap={2} flexWrap="wrap" mt={2}>
                <Chip
                  icon={<Star />}
                  label={`Репутация: ${client.reputationScore || 0}`}
                  color="primary"
                  variant="outlined"
                />
                <Chip
                  icon={<Favorite />}
                  label={`${statistics.favoritesCount} избранных`}
                  variant="outlined"
                />
                <Chip
                  icon={<Palette />}
                  label={`${statistics.authoredDesignsCount} дизайнов`}
                  variant="outlined"
                />
                <Chip
                  icon={<History />}
                  label={`${statistics.historyCount} в истории`}
                  variant="outlined"
                />
                {statistics.achievementsCount > 0 && (
                  <Chip
                    label={`${statistics.achievementsCount} достижений`}
                    variant="outlined"
                    color="secondary"
                  />
                )}
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Достижения */}
      {achievements && achievements.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Достижения
            </Typography>
            <Box display="flex" gap={1} flexWrap="wrap">
              {achievements.map((achievement) => (
                <Chip
                  key={achievement.achievementId}
                  label={achievement.name}
                  title={achievement.description}
                  sx={{ mb: 1 }}
                />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Табы */}
      <Card>
        <CardContent>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} sx={{ mb: 3 }}>
            <Tab label={`Избранное (${favorites.length})`} />
            <Tab label={`Созданные дизайны (${authoredDesigns.length})`} />
          </Tabs>

          <Divider sx={{ mb: 3 }} />

          {/* Избранное */}
          {tabValue === 0 && (
            <Box>
              {favorites.length === 0 ? (
                <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
                  У пользователя пока нет избранных дизайнов
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {favorites.map((favorite) => (
                    <Grid item xs={6} sm={4} md={3} key={favorite.favoriteId}>
                      <Card
                        sx={{ cursor: 'pointer', height: '100%' }}
                        onClick={() => navigate(`/designs/${favorite.designId}`)}
                      >
                        <CardMedia
                          component="img"
                          height="200"
                          image={getImageUrl(favorite.previewPhotoUrl, favorite.designId, favorite.name)}
                          alt={favorite.name}
                          onError={(e) => {
                            if (!e.target.src.includes('data:image/svg+xml')) {
                              e.target.src = createDesignPlaceholder(favorite.name, favorite.designId);
                            }
                          }}
                        />
                        <CardContent>
                          <Typography variant="body2" noWrap>
                            {favorite.name}
                          </Typography>
                          <Chip
                            label={favorite.category}
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}

          {/* Созданные дизайны */}
          {tabValue === 1 && (
            <Box>
              {authoredDesigns.length === 0 ? (
                <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
                  Пользователь еще не создал дизайнов
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {authoredDesigns.map((design) => (
                    <Grid item xs={6} sm={4} md={3} key={design.designId}>
                      <Card
                        sx={{ cursor: 'pointer', height: '100%' }}
                        onClick={() => navigate(`/designs/${design.designId}`)}
                      >
                        <CardMedia
                          component="img"
                          height="200"
                          image={getImageUrl(design.previewPhotoUrl, design.designId, design.name)}
                          alt={design.name}
                          onError={(e) => {
                            if (!e.target.src.includes('data:image/svg+xml')) {
                              e.target.src = createDesignPlaceholder(design.name, design.designId);
                            }
                          }}
                        />
                        <CardContent>
                          <Typography variant="body2" noWrap>
                            {design.name}
                          </Typography>
                          <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                            <Chip label={design.difficulty} size="small" />
                            <Chip label={`${design.viewCount || 0} просмотров`} size="small" variant="outlined" />
                            <Chip label={`${design.likeCount || 0} лайков`} size="small" variant="outlined" />
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default PublicProfilePage;

