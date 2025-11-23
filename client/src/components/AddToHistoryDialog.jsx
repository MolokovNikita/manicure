import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Rating,
  Box,
  Typography,
  Chip,
  CircularProgress,
} from '@mui/material';
import { useDropzone } from 'react-dropzone';
import { createHistory } from '../features/history/historySlice';
import { designsApi } from '../services/designsApi';
import apiClient from '../services/apiClient';

const AddToHistoryDialog = ({ open, onClose, designId }) => {
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    dateDone: new Date().toISOString().split('T')[0],
    rating: 5,
    notes: '',
    shapeId: '',
    durationDays: '',
  });
  const [shapes, setShapes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [design, setDesign] = useState(null);
  const [designLoading, setDesignLoading] = useState(false);
  const [designPhotoUrl, setDesignPhotoUrl] = useState(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setPhotoFile(file);
        const reader = new FileReader();
        reader.onload = (e) => setPhotoPreview(e.target.result);
        reader.readAsDataURL(file);
      }
    },
  });

  // Загружаем данные дизайна и формы ногтей при открытии
  useEffect(() => {
    if (open && designId) {
      setDesignLoading(true);
      
      // Загружаем данные дизайна
      designsApi.getDesignById(designId)
        .then((response) => {
          if (response.success && response.data) {
            const designData = response.data;
            setDesign(designData);
            
            // Автоматически устанавливаем главную фотку дизайна
            let photoUrl = null;
            if (designData.photos && designData.photos.length > 0) {
              const firstPhoto = designData.photos[0];
              photoUrl = firstPhoto.photoUrl || firstPhoto.photo_url;
            } else if (designData.previewPhotoUrl) {
              photoUrl = designData.previewPhotoUrl;
            }
            
            if (photoUrl) {
              // Обрабатываем URL
              if (photoUrl.includes('via.placeholder.com')) {
                // Пропускаем placeholder URLs
                setDesignPhotoUrl(null);
              } else if (photoUrl.startsWith('http') || photoUrl.startsWith('data:')) {
                setDesignPhotoUrl(photoUrl);
              } else {
                const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
                setDesignPhotoUrl(`${baseUrl}${photoUrl.startsWith('/') ? photoUrl : '/' + photoUrl}`);
              }
            }
          }
        })
        .catch((error) => {
          console.error('Error loading design:', error);
        })
        .finally(() => {
          setDesignLoading(false);
        });
      
      // Загружаем формы ногтей
      apiClient.get('/nail-shapes').then((response) => {
        if (response.data.success) {
          setShapes(response.data.data || []);
        }
      }).catch(() => {
        // Если эндпоинта нет, используем пустой массив
        setShapes([]);
      });
    } else if (!open) {
      // Сбрасываем состояние при закрытии
      setDesign(null);
      setDesignPhotoUrl(null);
      setPhotoFile(null);
      setPhotoPreview(null);
      setFormData({
        dateDone: new Date().toISOString().split('T')[0],
        rating: 5,
        notes: '',
        shapeId: '',
        durationDays: '',
      });
    }
  }, [open, designId]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRatingChange = (event, newValue) => {
    setFormData({
      ...formData,
      rating: newValue,
    });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      let mainPhotoUrl = null;
      
      // Приоритет: загруженная пользователем фотка > главная фотка дизайна
      if (photoFile) {
        // Загружаем фото пользователя
        const formDataToSend = new FormData();
        formDataToSend.append('photo', photoFile);
        
        try {
          const uploadResponse = await apiClient.post('/history/upload-photo', formDataToSend, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          if (uploadResponse.data.success) {
            mainPhotoUrl = uploadResponse.data.data.photoUrl;
          }
        } catch (uploadError) {
          console.error('Photo upload error:', uploadError);
        }
      } else if (designPhotoUrl && !designPhotoUrl.includes('via.placeholder.com')) {
        // Используем главную фотку дизайна, если пользователь не загрузил свою
        mainPhotoUrl = designPhotoUrl;
      }

      // Автоматически подтягиваем теги дизайна
      const techniqueIds = design?.techniques?.map(t => t.techniqueId || t.technique_id).filter(Boolean) || [];
      const colorIds = design?.colors?.map(c => c.colorId || c.color_id).filter(Boolean) || [];

      const historyData = {
        designId,
        ...formData,
        shapeId: formData.shapeId || null,
        durationDays: formData.durationDays ? parseInt(formData.durationDays) : null,
        mainPhotoUrl,
      };

      // Добавляем теги только если они есть
      if (techniqueIds.length > 0) {
        historyData.techniqueIds = techniqueIds;
      }
      if (colorIds.length > 0) {
        historyData.colorIds = colorIds;
      }

      await dispatch(createHistory(historyData));
      onClose();
      setFormData({
        dateDone: new Date().toISOString().split('T')[0],
        rating: 5,
        notes: '',
        shapeId: '',
        durationDays: '',
      });
      setPhotoFile(null);
      setPhotoPreview(null);
      setDesign(null);
      setDesignPhotoUrl(null);
    } catch (error) {
      console.error('Error adding to history:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Добавить в историю маникюра</DialogTitle>
      <DialogContent>
        {designLoading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField
            label="Дата выполнения"
            name="dateDone"
            type="date"
            value={formData.dateDone}
            onChange={handleChange}
            fullWidth
            InputLabelProps={{ shrink: true }}
          />
          <FormControl fullWidth>
            <InputLabel>Форма ногтей</InputLabel>
            <Select
              name="shapeId"
              value={formData.shapeId}
              onChange={handleChange}
              label="Форма ногтей"
            >
              <MenuItem value="">Не указано</MenuItem>
              {shapes.map((shape) => (
                <MenuItem key={shape.shapeId} value={shape.shapeId}>
                  {shape.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Длительность (дней)"
            name="durationDays"
            type="number"
            value={formData.durationDays}
            onChange={handleChange}
            fullWidth
            inputProps={{ min: 1 }}
          />
          <Box>
            <Typography component="legend">Оценка</Typography>
            <Rating
              name="rating"
              value={formData.rating}
              onChange={handleRatingChange}
              size="large"
            />
          </Box>
          <TextField
            label="Заметки"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            fullWidth
            multiline
            rows={4}
          />
            {/* Показываем главную фотку дизайна, если есть */}
            {designPhotoUrl && !photoPreview && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Главная фотка дизайна
                </Typography>
                <Box
                  sx={{
                    position: 'relative',
                    width: '100%',
                    height: 200,
                    borderRadius: 2,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'grey.300',
                  }}
                >
                  <img
                    src={designPhotoUrl}
                    alt="Design preview"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </Box>
              </Box>
            )}

            {/* Показываем теги дизайна, если есть */}
            {design && (design.techniques?.length > 0 || design.colors?.length > 0) && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Теги дизайна (будут автоматически добавлены)
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {design.techniques?.map((technique) => (
                    <Chip
                      key={technique.techniqueId || technique.technique_id}
                      label={technique.name}
                      size="small"
                      sx={{
                        background: 'rgba(233, 30, 99, 0.1)',
                        color: '#e91e63',
                        fontWeight: 500,
                      }}
                    />
                  ))}
                  {design.colors?.map((color) => (
                    <Chip
                      key={color.colorId || color.color_id}
                      label={color.name}
                      size="small"
                      sx={{
                        background: color.hexCode || 'rgba(0, 0, 0, 0.1)',
                        color: color.hexCode ? '#fff' : '#000',
                        fontWeight: 500,
                      }}
                    />
                  ))}
                </Box>
              </Box>
            )}

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Дополнительная фотка (как получилось) - опционально
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Если загрузите свою фотку, она будет использована вместо главной фотки дизайна
              </Typography>
              <Box
                {...getRootProps()}
                sx={{
                  border: '2px dashed',
                  borderColor: isDragActive ? 'primary.main' : 'grey.300',
                  borderRadius: 2,
                  p: 2,
                  textAlign: 'center',
                  cursor: 'pointer',
                  bgcolor: photoPreview ? 'transparent' : 'grey.50',
                }}
              >
                <input {...getInputProps()} />
                {photoPreview ? (
                  <Box>
                    <img
                      src={photoPreview}
                      alt="Preview"
                      style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }}
                    />
                    <Button
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                      sx={{ mt: 1 }}
                    >
                      Удалить
                    </Button>
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    {isDragActive
                      ? 'Отпустите файл здесь'
                      : 'Перетащите фото или нажмите для выбора'}
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? 'Добавление...' : 'Добавить'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddToHistoryDialog;

