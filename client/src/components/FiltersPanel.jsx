import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  FormControl,
  Select,
  MenuItem,
  InputLabel,
  Button,
  Chip,
  Autocomplete,
  TextField,
  CircularProgress,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { setFilters, clearFilters, fetchDesigns } from '../features/designs/designsSlice';
import { filtersApi } from '../services/filtersApi';

const FiltersPanel = () => {
  const dispatch = useDispatch();
  const { filters } = useSelector((state) => state.designs);
  const [localFilters, setLocalFilters] = useState(filters);
  
  const [tags, setTags] = useState([]);
  const [colors, setColors] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [nailShapes, setNailShapes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  useEffect(() => {
    const loadFilterData = async () => {
      setLoading(true);
      try {
        const [tagsData, colorsData, techniquesData, shapesData] = await Promise.all([
          filtersApi.getTags(),
          filtersApi.getColors(),
          filtersApi.getTechniques(),
          filtersApi.getNailShapes(),
        ]);
        
        setTags(tagsData.data || []);
        setColors(colorsData.data || []);
        setTechniques(techniquesData.data || []);
        setNailShapes(shapesData.data || []);
      } catch (error) {
        console.error('Error loading filter data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadFilterData();
  }, []);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value || null };
    setLocalFilters(newFilters);
  };

  const handleMultiSelectChange = (key, selectedItems) => {
    const ids = selectedItems.length > 0 ? selectedItems.map(item => item[key.replace('Id', 'Id')] || item.id) : null;
    const newFilters = { ...localFilters, [key]: ids };
    setLocalFilters(newFilters);
  };

  const handleApplyFilters = () => {
    dispatch(setFilters(localFilters));
    dispatch(fetchDesigns(localFilters));
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      shapeId: null,
      techniqueId: null,
      colorId: null,
      tagId: null,
      difficulty: null,
      search: filters.search, // Сохраняем поиск
    };
    setLocalFilters(clearedFilters);
    dispatch(clearFilters());
    dispatch(fetchDesigns(clearedFilters));
  };

  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== null && value !== '' && (Array.isArray(value) ? value.length > 0 : true)
  );

  // Получаем выбранные элементы для Autocomplete
  const getSelectedTags = () => {
    if (!localFilters.tagId || !Array.isArray(localFilters.tagId)) return [];
    return tags.filter(tag => localFilters.tagId.includes(tag.tagId));
  };

  const getSelectedColors = () => {
    if (!localFilters.colorId || !Array.isArray(localFilters.colorId)) return [];
    return colors.filter(color => localFilters.colorId.includes(color.colorId));
  };

  const getSelectedTechniques = () => {
    if (!localFilters.techniqueId || !Array.isArray(localFilters.techniqueId)) return [];
    return techniques.filter(tech => localFilters.techniqueId.includes(tech.techniqueId));
  };

  const getSelectedShapes = () => {
    if (!localFilters.shapeId || !Array.isArray(localFilters.shapeId)) return [];
    return nailShapes.filter(shape => localFilters.shapeId.includes(shape.shapeId));
  };

  return (
    <Accordion
      sx={{
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(0, 0, 0, 0.08)',
        borderRadius: '20px',
        boxShadow: '0 2px 10px 0 rgba(0, 0, 0, 0.05)',
        '&:before': {
          display: 'none',
        },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        sx={{
          borderRadius: '20px',
          '&:hover': {
            background: 'rgba(233, 30, 99, 0.05)',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', fontWeight: 500 }}>
          <Typography component="span" sx={{ fontWeight: 500 }}>
            Фильтры
          </Typography>
          {hasActiveFilters && (
            <Chip
              label="активны"
              size="small"
              sx={{
                ml: 1,
                background: 'rgba(233, 30, 99, 0.1)',
                color: '#e91e63',
                fontWeight: 500,
              }}
            />
          )}
        </Box>
      </AccordionSummary>
      <AccordionDetails>
        {loading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <FormControl fullWidth>
              <InputLabel>Сложность</InputLabel>
              <Select
                value={localFilters.difficulty || ''}
                onChange={(e) => handleFilterChange('difficulty', e.target.value || null)}
                label="Сложность"
                sx={{
                  borderRadius: '12px',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              >
                <MenuItem value="">Все</MenuItem>
                <MenuItem value="easy">Легкая</MenuItem>
                <MenuItem value="medium">Средняя</MenuItem>
                <MenuItem value="hard">Сложная</MenuItem>
                <MenuItem value="expert">Эксперт</MenuItem>
              </Select>
            </FormControl>

            <Autocomplete
              multiple
              options={nailShapes}
              getOptionLabel={(option) => option.name}
              value={getSelectedShapes()}
              onChange={(event, newValue) => {
                handleMultiSelectChange('shapeId', newValue);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Форма ногтей"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.shapeId}
                    label={option.name}
                    size="small"
                    sx={{
                      background: 'rgba(233, 30, 99, 0.1)',
                      color: '#e91e63',
                      borderRadius: '8px',
                    }}
                  />
                ))
              }
            />

            <Autocomplete
              multiple
              options={techniques}
              getOptionLabel={(option) => option.name}
              value={getSelectedTechniques()}
              onChange={(event, newValue) => {
                handleMultiSelectChange('techniqueId', newValue);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Техники"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.techniqueId}
                    label={option.name}
                    size="small"
                    sx={{
                      background: 'rgba(233, 30, 99, 0.1)',
                      color: '#e91e63',
                      borderRadius: '8px',
                    }}
                  />
                ))
              }
            />

            <Autocomplete
              multiple
              options={colors}
              getOptionLabel={(option) => option.name}
              value={getSelectedColors()}
              onChange={(event, newValue) => {
                handleMultiSelectChange('colorId', newValue);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Цвета"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              )}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <Box component="li" key={key} {...otherProps} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box
                      sx={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        backgroundColor: option.hexCode,
                        border: '1px solid rgba(0,0,0,0.1)',
                      }}
                    />
                    <Typography>{option.name}</Typography>
                  </Box>
                );
              }}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.colorId}
                    label={option.name}
                    size="small"
                    sx={{
                      background: option.hexCode,
                      color: option.hexCode === '#FFFFFF' || option.hexCode === '#FFD700' ? '#333' : '#fff',
                      borderRadius: '8px',
                      border: '1px solid rgba(0,0,0,0.1)',
                    }}
                  />
                ))
              }
            />

            <Autocomplete
              multiple
              options={tags}
              getOptionLabel={(option) => option.name}
              value={getSelectedTags()}
              onChange={(event, newValue) => {
                handleMultiSelectChange('tagId', newValue);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Теги"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                    },
                  }}
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.tagId}
                    label={option.name}
                    size="small"
                    sx={{
                      background: 'rgba(233, 30, 99, 0.1)',
                      color: '#e91e63',
                      borderRadius: '8px',
                    }}
                  />
                ))
              }
            />

            <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
              <Button
                variant="contained"
                onClick={handleApplyFilters}
                fullWidth
                sx={{
                  borderRadius: '12px',
                  textTransform: 'none',
                  fontWeight: 600,
                }}
              >
                Применить
              </Button>
              <Button
                variant="outlined"
                onClick={handleClearFilters}
                fullWidth
                sx={{
                  borderRadius: '12px',
                  textTransform: 'none',
                  fontWeight: 600,
                }}
              >
                Сбросить
              </Button>
            </Box>
          </Box>
        )}
      </AccordionDetails>
    </Accordion>
  );
};

export default FiltersPanel;

