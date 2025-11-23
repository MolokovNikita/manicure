import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useDropzone } from 'react-dropzone';
import { designsApi } from '../services/designsApi';
import apiClient from '../services/apiClient';

const AddDesignDialog = ({ open, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    difficulty: 'medium',
    previewPhotoUrl: null,
    photos: [],
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
    },
    multiple: true,
    onDrop: (acceptedFiles) => {
      const newPhotos = acceptedFiles.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      setFormData((prev) => ({
        ...prev,
        photos: [...prev.photos, ...newPhotos],
        previewPhotoUrl: prev.previewPhotoUrl || newPhotos[0]?.preview,
      }));
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const removePhoto = (index) => {
    setFormData((prev) => {
      const newPhotos = prev.photos.filter((_, i) => i !== index);
      return {
        ...prev,
        photos: newPhotos,
        previewPhotoUrl: newPhotos[0]?.preview || null,
      };
    });
  };

  const handleSubmit = async () => {
    if (!formData.name || formData.photos.length === 0) {
      setError('Заполните название и загрузите хотя бы одно фото');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Загружаем фотографии
      const uploadedPhotos = [];
      for (const photo of formData.photos) {
        const formDataUpload = new FormData();
        formDataUpload.append('photo', photo.file);

        const uploadResponse = await apiClient.post('/designs/upload-photo', formDataUpload, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        uploadedPhotos.push(uploadResponse.data.data.photoUrl);
      }

      // Создаем дизайн
      const designData = {
        name: formData.name,
        description: formData.description,
        difficulty: formData.difficulty,
        previewPhotoUrl: uploadedPhotos[0],
        photos: uploadedPhotos,
      };

      const response = await designsApi.createDesign(designData);

      if (response.success) {
        onSuccess?.();
        handleClose();
      } else {
        setError(response.message || 'Ошибка при создании дизайна');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка при загрузке дизайна');
      console.error('Create design error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      difficulty: 'medium',
      previewPhotoUrl: null,
      photos: [],
    });
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>Добавить новый дизайн</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <TextField
            name="name"
            label="Название дизайна"
            value={formData.name}
            onChange={handleInputChange}
            required
            fullWidth
          />

          <TextField
            name="description"
            label="Описание"
            value={formData.description}
            onChange={handleInputChange}
            multiline
            rows={3}
            fullWidth
          />

          <FormControl fullWidth>
            <InputLabel>Сложность</InputLabel>
            <Select
              name="difficulty"
              value={formData.difficulty}
              onChange={handleInputChange}
              label="Сложность"
            >
              <MenuItem value="easy">Легкая</MenuItem>
              <MenuItem value="medium">Средняя</MenuItem>
              <MenuItem value="hard">Сложная</MenuItem>
              <MenuItem value="expert">Эксперт</MenuItem>
            </Select>
          </FormControl>

          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Фотографии дизайна
            </Typography>
            <Box
              {...getRootProps()}
              sx={{
                border: '2px dashed',
                borderColor: isDragActive ? 'primary.main' : 'grey.300',
                borderRadius: 2,
                p: 3,
                textAlign: 'center',
                cursor: 'pointer',
                bgcolor: isDragActive ? 'action.selected' : 'background.paper',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'action.hover',
                },
              }}
            >
              <input {...getInputProps()} />
              <Typography variant="body2" color="text.secondary">
                {isDragActive
                  ? 'Отпустите файлы здесь...'
                  : 'Перетащите фотографии сюда или нажмите для выбора'}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Поддерживаются: JPEG, PNG, WebP
              </Typography>
            </Box>

            {formData.photos.length > 0 && (
              <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                {formData.photos.map((photo, index) => (
                  <Box
                    key={index}
                    sx={{
                      position: 'relative',
                      width: 120,
                      height: 120,
                      borderRadius: 1,
                      overflow: 'hidden',
                      border: formData.previewPhotoUrl === photo.preview ? '2px solid' : '1px solid',
                      borderColor: formData.previewPhotoUrl === photo.preview ? 'primary.main' : 'grey.300',
                    }}
                  >
                    <img
                      src={photo.preview}
                      alt={`Preview ${index + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#f5f5f5' }}
                    />
                    {formData.previewPhotoUrl === photo.preview && (
                      <Chip
                        label="Главное"
                        size="small"
                        color="primary"
                        sx={{ position: 'absolute', top: 4, left: 4 }}
                      />
                    )}
                    <Button
                      size="small"
                      color="error"
                      onClick={() => removePhoto(index)}
                      sx={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        minWidth: 'auto',
                        width: 24,
                        height: 24,
                        p: 0,
                      }}
                    >
                      ×
                    </Button>
                    {formData.previewPhotoUrl !== photo.preview && (
                      <Button
                        size="small"
                        onClick={() => setFormData((prev) => ({ ...prev, previewPhotoUrl: photo.preview }))}
                        sx={{
                          position: 'absolute',
                          bottom: 4,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '0.7rem',
                        }}
                      >
                        Сделать главным
                      </Button>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Отмена
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !formData.name || formData.photos.length === 0}
        >
          {loading ? <CircularProgress size={20} /> : 'Добавить дизайн'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddDesignDialog;

