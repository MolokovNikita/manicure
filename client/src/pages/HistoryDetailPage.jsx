import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Button,
  Card,
  CardMedia,
  Grid,
  Rating,
  Chip,
  CircularProgress,
} from '@mui/material';
import ImageGallery from 'react-image-gallery';
import 'react-image-gallery/styles/css/image-gallery.css';
import { fetchHistoryById } from '../features/history/historySlice';

const HistoryDetailPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentHistory, loading } = useSelector((state) => state.history);

  useEffect(() => {
    if (id) {
      dispatch(fetchHistoryById(id));
    }
  }, [dispatch, id]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (!currentHistory) {
    return <Typography>Запись не найдена</Typography>;
  }

  const images = currentHistory.galleryPhotos?.map((photo) => ({
    original: photo.photoUrl,
    thumbnail: photo.photoUrl,
  })) || (currentHistory.mainPhotoUrl ? [{
    original: currentHistory.mainPhotoUrl,
    thumbnail: currentHistory.mainPhotoUrl,
  }] : []);

  return (
    <Box>
      <Button onClick={() => navigate(-1)} sx={{ mb: 2 }}>
        ← Назад
      </Button>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          {images.length > 0 && <ImageGallery items={images} />}
        </Grid>
        <Grid item xs={12} md={6}>
          <Typography variant="h4" gutterBottom>
            {currentHistory.design?.name || 'Без названия'}
          </Typography>
          <Typography variant="body1" paragraph>
            Дата: {new Date(currentHistory.dateDone).toLocaleDateString()}
          </Typography>
          {currentHistory.rating && (
            <Box sx={{ mb: 2 }}>
              <Typography component="legend">Оценка</Typography>
              <Rating value={currentHistory.rating} readOnly />
            </Box>
          )}
          {currentHistory.shape && (
            <Chip label={currentHistory.shape.name} sx={{ mr: 1, mb: 1 }} />
          )}
          {currentHistory.techniques && currentHistory.techniques.map((tech) => (
            <Chip key={tech.techniqueId} label={tech.name} sx={{ mr: 1, mb: 1 }} />
          ))}
          {currentHistory.notes && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6">Заметки:</Typography>
              <Typography variant="body1">{currentHistory.notes}</Typography>
            </Box>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default HistoryDetailPage;

