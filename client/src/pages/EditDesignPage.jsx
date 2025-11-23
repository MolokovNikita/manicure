import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
    Box,
    Typography,
    Button,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    Alert,
    CircularProgress,
    Card,
    CardMedia,
    IconButton,
    Grid,
    Checkbox,
    FormControlLabel,
} from '@mui/material';
import { ArrowBack, Delete, Add, PhotoCamera } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { useDropzone } from 'react-dropzone';
import { moderationApi } from '../services/moderationApi';
import apiClient from '../services/apiClient';
import { designsApi } from '../services/designsApi';

const EditDesignPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const isAdmin = user?.role === 'admin' || user?.role === 'moderator';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [design, setDesign] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        difficulty: 'medium',
        isFeatured: false,
        previewPhotoUrl: '',
        techniqueIds: [],
        colorIds: [],
        tagIds: [],
        materialIds: [],
        photos: [],
    });
    const [newPhotos, setNewPhotos] = useState([]); // Новые загруженные фотографии
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (!isAdmin) {
            toast.error('У вас нет прав для редактирования дизайнов');
            navigate('/catalog');
            return;
        }

        const loadDesign = async () => {
            try {
                setLoading(true);
                const response = await moderationApi.getDesignForEdit(id);

                if (response.success && response.data) {
                    const designData = response.data;
                    setDesign(designData);
                    setFormData({
                        name: designData.name || '',
                        description: designData.description || '',
                        difficulty: designData.difficulty || 'medium',
                        isFeatured: designData.isFeatured || false,
                        previewPhotoUrl: designData.previewPhotoUrl || '',
                        techniqueIds: designData.techniques?.map(t => t.techniqueId) || [],
                        colorIds: designData.colors?.map(c => c.colorId) || [],
                        tagIds: designData.tags?.map(t => t.tagId) || [],
                        materialIds: designData.materials?.map(m => m.materialId) || [],
                        photos: designData.photos?.map(p => ({
                            photoUrl: p.photoUrl,
                            displayOrder: p.displayOrder,
                            description: p.description,
                        })) || [],
                    });
                    setNewPhotos([]);
                } else {
                    setError('Дизайн не найден');
                }
            } catch (err) {
                console.error('Load design error:', err);
                setError(err.response?.data?.message || 'Ошибка при загрузке дизайна');
            } finally {
                setLoading(false);
            }
        };

        loadDesign();
    }, [id, isAdmin, navigate]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: {
            'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
        },
        multiple: true,
        onDrop: async (acceptedFiles) => {
            if (acceptedFiles.length === 0) return;

            setUploading(true);
            try {
                const uploadedUrls = [];
                for (const file of acceptedFiles) {
                    const formDataUpload = new FormData();
                    formDataUpload.append('photo', file);

                    const uploadResponse = await apiClient.post('/designs/upload-photo', formDataUpload, {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                    });

                    if (uploadResponse.data.success && uploadResponse.data.data?.photoUrl) {
                        uploadedUrls.push(uploadResponse.data.data.photoUrl);
                    }
                }

                if (uploadedUrls.length > 0) {
                    setFormData((prev) => ({
                        ...prev,
                        photos: [...prev.photos, ...uploadedUrls.map(url => ({ photoUrl: url, displayOrder: prev.photos.length, description: null }))],
                        previewPhotoUrl: prev.previewPhotoUrl || uploadedUrls[0],
                    }));
                    toast.success(`Загружено ${uploadedUrls.length} фотографий`);
                }
            } catch (err) {
                console.error('Upload error:', err);
                toast.error('Ошибка при загрузке фотографий');
            } finally {
                setUploading(false);
            }
        },
    });

    const removePhoto = (index) => {
        setFormData((prev) => {
            const newPhotos = prev.photos.filter((_, i) => i !== index);
            return {
                ...prev,
                photos: newPhotos,
                previewPhotoUrl: newPhotos.length > 0 ? (newPhotos[0]?.photoUrl || prev.previewPhotoUrl) : prev.previewPhotoUrl,
            };
        });
        toast.success('Фотография удалена');
    };

    const setAsPreview = (photoUrl) => {
        setFormData((prev) => ({
            ...prev,
            previewPhotoUrl: photoUrl,
        }));
        toast.success('Главное фото обновлено');
    };

    const handleSave = async () => {
        if (!formData.name) {
            setError('Название дизайна обязательно');
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const updateData = {
                name: formData.name,
                description: formData.description,
                difficulty: formData.difficulty,
                isFeatured: formData.isFeatured,
                previewPhotoUrl: formData.previewPhotoUrl,
                techniqueIds: formData.techniqueIds,
                colorIds: formData.colorIds,
                tagIds: formData.tagIds,
                materialIds: formData.materialIds,
                photos: formData.photos.map((photo, index) => ({
                    photoUrl: typeof photo === 'string' ? photo : photo.photoUrl,
                    displayOrder: typeof photo === 'object' ? photo.displayOrder : index,
                    description: typeof photo === 'object' ? photo.description : null,
                })),
            };

            const response = await moderationApi.updateDesign(id, updateData);

            if (response.success) {
                toast.success('Дизайн успешно обновлен');
                navigate(`/designs/${id}`);
            } else {
                setError(response.message || 'Ошибка при обновлении дизайна');
            }
        } catch (err) {
            console.error('Update design error:', err);
            setError(err.response?.data?.message || 'Ошибка при обновлении дизайна');
        } finally {
            setSaving(false);
        }
    };

    const getImageUrl = (url) => {
        if (!url) return '';
        if (url.startsWith('http') || url.startsWith('data:')) return url;
        const baseUrl = apiClient.defaults.baseURL.replace('/api', '');
        return `${baseUrl}${url.startsWith('/') ? url : `/${url}`}`;
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    if (error && !design) {
        return (
            <Box>
                <Button
                    onClick={() => navigate(-1)}
                    startIcon={<ArrowBack />}
                    sx={{ mb: 2 }}
                >
                    Назад
                </Button>
                <Alert severity="error">{error}</Alert>
            </Box>
        );
    }

    return (
        <Box>
            <Button
                onClick={() => navigate(-1)}
                startIcon={<ArrowBack />}
                sx={{ mb: 3 }}
            >
                Назад
            </Button>

            <Typography variant="h4" gutterBottom>
                Редактирование дизайна
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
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
                            rows={4}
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

                        <FormControlLabel
                            control={
                                <Checkbox
                                    name="isFeatured"
                                    checked={formData.isFeatured}
                                    onChange={handleInputChange}
                                />
                            }
                            label="Рекомендуемый дизайн"
                        />

                        <Box>
                            <Typography variant="h6" gutterBottom>
                                Фотографии дизайна
                            </Typography>

                            {/* Область загрузки новых фотографий */}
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
                                    mb: 3,
                                    '&:hover': {
                                        borderColor: 'primary.main',
                                        bgcolor: 'action.hover',
                                    },
                                }}
                            >
                                <input {...getInputProps()} />
                                {uploading ? (
                                    <CircularProgress />
                                ) : (
                                    <>
                                        <PhotoCamera sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                                        <Typography variant="body2" color="text.secondary">
                                            {isDragActive
                                                ? 'Отпустите файлы здесь...'
                                                : 'Перетащите фотографии сюда или нажмите для выбора'}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                            Поддерживаются: JPEG, PNG, WebP
                                        </Typography>
                                    </>
                                )}
                            </Box>

                            {/* Список существующих фотографий */}
                            {formData.photos && formData.photos.length > 0 && (
                                <Grid container spacing={2}>
                                    {formData.photos.map((photo, index) => {
                                        const photoUrl = typeof photo === 'string' ? photo : photo.photoUrl;
                                        const isPreview = formData.previewPhotoUrl === photoUrl;

                                        return (
                                            <Grid item xs={6} sm={4} md={3} key={index}>
                                                <Card
                                                    sx={{
                                                        position: 'relative',
                                                        border: isPreview ? '2px solid' : '1px solid',
                                                        borderColor: isPreview ? 'primary.main' : 'grey.300',
                                                    }}
                                                >
                                                    <CardMedia
                                                        component="img"
                                                        height="150"
                                                        image={getImageUrl(photoUrl)}
                                                        alt={`Photo ${index + 1}`}
                                                        sx={{ objectFit: 'cover' }}
                                                    />
                                                    {isPreview && (
                                                        <Chip
                                                            label="Главное"
                                                            size="small"
                                                            color="primary"
                                                            sx={{ position: 'absolute', top: 8, left: 8 }}
                                                        />
                                                    )}
                                                    <Box sx={{ p: 1, display: 'flex', gap: 1, justifyContent: 'center' }}>
                                                        {!isPreview && (
                                                            <Button
                                                                size="small"
                                                                onClick={() => setAsPreview(photoUrl)}
                                                                sx={{ fontSize: '0.7rem' }}
                                                            >
                                                                Главное
                                                            </Button>
                                                        )}
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => removePhoto(index)}
                                                            sx={{ ml: 'auto' }}
                                                        >
                                                            <Delete fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Card>
                                            </Grid>
                                        );
                                    })}
                                </Grid>
                            )}
                        </Box>
                    </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <Button
                            variant="contained"
                            onClick={handleSave}
                            disabled={saving || !formData.name}
                            fullWidth
                            sx={{ py: 1.5 }}
                        >
                            {saving ? <CircularProgress size={24} /> : 'Сохранить изменения'}
                        </Button>

                        <Button
                            variant="outlined"
                            onClick={() => navigate(`/designs/${id}`)}
                            fullWidth
                        >
                            Отмена
                        </Button>
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
};

export default EditDesignPage;

