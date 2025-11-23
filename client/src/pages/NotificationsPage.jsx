import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  IconButton,
  CircularProgress,
  Grid,
  Divider,
  Button,
} from '@mui/material';
import { 
  CheckCircle, 
  Delete, 
  NotificationsOff,
  Comment,
  Star,
  Notifications,
  Schedule,
  AdminPanelSettings,
  AutoAwesome,
  Reply,
} from '@mui/icons-material';
import { fetchNotifications, updateNotification } from '../features/notifications/notificationsSlice';

const NotificationsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notifications, loading } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleMarkAsRead = (e, id) => {
    e.stopPropagation(); // Останавливаем всплытие события
    dispatch(updateNotification({ id, status: 'read' }));
  };

  const getNotificationIcon = (type) => {
    const iconProps = { sx: { fontSize: 20 } };
    switch (type) {
      case 'achievement':
        return <Star {...iconProps} color="warning" />;
      case 'new_design':
        return <AutoAwesome {...iconProps} color="primary" />;
      case 'reminder':
        return <Schedule {...iconProps} color="info" />;
      case 'moderation':
        return <AdminPanelSettings {...iconProps} color="secondary" />;
      case 'comment_reply':
        return <Reply {...iconProps} color="success" />;
      case 'system':
        return <Notifications {...iconProps} />;
      default:
        return <Notifications {...iconProps} />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'achievement':
        return 'warning';
      case 'new_design':
        return 'primary';
      case 'reminder':
        return 'info';
      case 'moderation':
        return 'secondary';
      case 'comment_reply':
        return 'success';
      case 'system':
        return 'default';
      default:
        return 'primary';
    }
  };

  const formatDate = (dateString) => {
    try {
      if (!dateString) return 'Дата не указана';
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Неверная дата';
      
      const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
      const day = date.getDate();
      const month = months[date.getMonth()];
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${day} ${month} ${year}, ${hours}:${minutes}`;
    } catch (error) {
      console.error('Error formatting date:', error, dateString);
      return 'Дата не указана';
    }
  };

  const handleNotificationClick = (notification) => {
    // Если есть actionUrl, используем его
    if (notification.actionUrl) {
      navigate(notification.actionUrl);
      return;
    }
    
    // Если есть relatedDesignId, переходим на дизайн
    if (notification.relatedDesignId) {
      navigate(`/designs/${notification.relatedDesignId}`);
      return;
    }
    
    // Если это уведомление о комментарии, переходим на дизайн
    if (notification.type === 'comment_reply' && notification.relatedDesignId) {
      navigate(`/designs/${notification.relatedDesignId}`);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Уведомления
        </Typography>
        {notifications.length > 0 && (
          <Chip
            label={`${notifications.filter(n => n.status === 'unread').length} непрочитанных`}
            color="primary"
            variant="outlined"
          />
        )}
      </Box>
      {notifications.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <NotificationsOff sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Уведомлений нет
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Здесь будут появляться уведомления о новых дизайнах, достижениях и напоминаниях
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {notifications.map((notification) => (
            <Grid item xs={12} key={notification.notificationId}>
              <Card
                onClick={() => handleNotificationClick(notification)}
                sx={{
                  bgcolor: notification.status === 'unread' 
                    ? 'primary.50' 
                    : 'background.paper',
                  border: notification.status === 'unread' 
                    ? '2px solid' 
                    : '1px solid',
                  borderColor: notification.status === 'unread' 
                    ? 'primary.main' 
                    : 'divider',
                  borderRadius: 2,
                  transition: 'all 0.2s ease-in-out',
                  cursor: (notification.actionUrl || notification.relatedDesignId) ? 'pointer' : 'default',
                  '&:hover': {
                    boxShadow: 4,
                    transform: (notification.actionUrl || notification.relatedDesignId) 
                      ? 'translateY(-2px)' 
                      : 'none',
                    borderColor: notification.status === 'unread' 
                      ? 'primary.dark' 
                      : 'primary.main',
                },
                }}
              >
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                    {/* Иконка */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        bgcolor: notification.status === 'unread' 
                          ? 'primary.100' 
                          : 'grey.100',
                        flexShrink: 0,
                      }}
                    >
                      {getNotificationIcon(notification.type)}
                    </Box>

                    {/* Контент */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                        <Typography 
                          variant="subtitle1" 
                          fontWeight={notification.status === 'unread' ? 600 : 500}
                          sx={{ 
                            color: notification.status === 'unread' ? 'text.primary' : 'text.secondary',
                          }}
                        >
                          {notification.title}
                        </Typography>
                        {notification.status === 'unread' && (
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: 'primary.main',
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </Box>
                      
                      {notification.message && (
                        <Typography 
                          variant="body2" 
                          color="text.secondary" 
                          sx={{ 
                            mb: 1,
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                          }}
                        >
                          {notification.message}
                        </Typography>
                      )}
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography 
                          variant="caption" 
                          color="text.secondary"
                          sx={{ fontSize: '0.75rem' }}
                        >
                          {formatDate(notification.createdAt || notification.created_at)}
                        </Typography>
                        <Chip
                          label={notification.type === 'comment_reply' ? 'Ответ' : notification.type}
                          size="small"
                          variant="outlined"
                          color={getNotificationColor(notification.type)}
                          sx={{ 
                            height: 20,
                            fontSize: '0.7rem',
                            fontWeight: 500,
                          }}
                        />
                      </Box>
                    </Box>

                    {/* Действия */}
                    <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                      {notification.status === 'unread' && (
                        <IconButton
                          size="small"
                          onClick={(e) => handleMarkAsRead(e, notification.notificationId)}
                          title="Отметить как прочитанное"
                          sx={{
                            color: 'primary.main',
                            '&:hover': {
                              bgcolor: 'primary.50',
                            },
                          }}
                        >
                          <CheckCircle fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default NotificationsPage;

