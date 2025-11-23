import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Avatar,
  Card,
  CardContent,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Send,
  MoreVert,
  Edit,
  Delete,
  Reply,
} from '@mui/icons-material';
import { designCommentsApi } from '../services/designCommentsApi';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';
import { useDispatch } from 'react-redux';
import { fetchNotifications } from '../features/notifications/notificationsSlice';

const DesignComments = ({ designId, currentUserId }) => {
  const dispatch = useDispatch();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyingToReply, setReplyingToReply] = useState(null); // Для ответа на ответ
  const [replyText, setReplyText] = useState('');
  const [replyToReplyText, setReplyToReplyText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedCommentId, setSelectedCommentId] = useState(null);

  useEffect(() => {
    loadComments();
  }, [designId]);

  const loadComments = async () => {
    try {
      setLoading(true);
      const response = await designCommentsApi.getComments(designId, { parentId: null });
      const comments = response.data.comments || [];
      // Логируем для отладки
      if (comments.length > 0) {
        console.log('Loaded comments:', comments[0]);
      }
      setComments(comments);
    } catch (error) {
      console.error('Error loading comments:', error);
      toast.error('Не удалось загрузить комментарии');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      setSubmitting(true);
      await designCommentsApi.createComment(designId, {
        content: newComment.trim(),
      });
      setNewComment('');
      toast.success('Комментарий добавлен');
      loadComments();
    } catch (error) {
      console.error('Error creating comment:', error);
      toast.error(error.response?.data?.message || 'Не удалось добавить комментарий');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentCommentId) => {
    if (!replyText.trim()) return;

    try {
      setSubmitting(true);
      const response = await designCommentsApi.createComment(designId, {
        content: replyText.trim(),
        parentCommentId,
      });
      
      // Обновляем комментарии, добавляя новый ответ к родительскому комментарию
      setComments(prevComments => 
        prevComments.map(comment => {
          if (comment.commentId === parentCommentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), response.data],
            };
          }
          return comment;
        })
      );
      
      setReplyText('');
      setReplyingTo(null);
      toast.success('Ответ добавлен');
      loadComments(); // Перезагружаем для получения всех данных
      // Обновляем уведомления, если пользователь авторизован
      if (currentUserId) {
        dispatch(fetchNotifications());
      }
    } catch (error) {
      console.error('Error creating reply:', error);
      toast.error(error.response?.data?.message || 'Не удалось добавить ответ');
    } finally {
      setSubmitting(false);
    }
  };

  // Ответ на ответ (на том же уровне)
  const handleSubmitReplyToReply = async (rootCommentId, replyToUserId, replyToUserName) => {
    if (!replyToReplyText.trim()) return;

    try {
      setSubmitting(true);
      // Формируем текст с упоминанием пользователя
      const mentionText = replyToUserName ? `@${replyToUserName} ` : '';
      const content = `${mentionText}${replyToReplyText.trim()}`;
      
      const response = await designCommentsApi.createComment(designId, {
        content,
        parentCommentId: rootCommentId, // Используем корневой комментарий
      });
      
      // Обновляем комментарии
      setComments(prevComments => 
        prevComments.map(comment => {
          if (comment.commentId === rootCommentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), response.data],
            };
          }
          return comment;
        })
      );
      
      setReplyToReplyText('');
      setReplyingToReply(null);
      toast.success('Ответ добавлен');
      loadComments(); // Перезагружаем для получения всех данных
      // Обновляем уведомления, если пользователь авторизован
      if (currentUserId) {
        dispatch(fetchNotifications());
      }
    } catch (error) {
      console.error('Error creating reply to reply:', error);
      toast.error(error.response?.data?.message || 'Не удалось добавить ответ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditComment = async (commentId) => {
    if (!editText.trim()) return;

    try {
      setSubmitting(true);
      await designCommentsApi.updateComment(commentId, {
        content: editText.trim(),
      });
      setEditingCommentId(null);
      setEditText('');
      setAnchorEl(null);
      toast.success('Комментарий обновлен');
      loadComments();
    } catch (error) {
      console.error('Error updating comment:', error);
      toast.error(error.response?.data?.message || 'Не удалось обновить комментарий');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот комментарий?')) return;

    try {
      setSubmitting(true);
      await designCommentsApi.deleteComment(commentId);
      setAnchorEl(null);
      toast.success('Комментарий удален');
      loadComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast.error(error.response?.data?.message || 'Не удалось удалить комментарий');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMenuOpen = (event, commentId) => {
    setAnchorEl(event.currentTarget);
    setSelectedCommentId(commentId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedCommentId(null);
  };

  const startEdit = (comment) => {
    setEditingCommentId(comment.commentId);
    setEditText(comment.content);
    handleMenuClose();
  };

  const cancelEdit = () => {
    setEditingCommentId(null);
    setEditText('');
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

  const getUserName = (client) => {
    if (!client) return 'Анонимный пользователь';
    
    // Проверяем разные варианты структуры данных
    const firstName = client.firstName || client.first_name || '';
    const lastName = client.lastName || client.last_name || '';
    const email = client.email || '';
    
    const fullName = `${firstName} ${lastName}`.trim();
    if (fullName) return fullName;
    if (email) return email;
    return 'Пользователь';
  };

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

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" p={3}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
        Комментарии ({comments.length})
      </Typography>

      {!currentUserId && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Войдите, чтобы оставить комментарий
        </Alert>
      )}

      {currentUserId && (
        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="Напишите комментарий..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            sx={{ mb: 1 }}
          />
          <Box display="flex" justifyContent="flex-end">
            <Button
              variant="contained"
              startIcon={<Send />}
              onClick={handleSubmitComment}
              disabled={submitting || !newComment.trim()}
            >
              Отправить
            </Button>
          </Box>
        </Box>
      )}

      <Divider sx={{ my: 2 }} />

      {comments.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          Пока нет комментариев. Будьте первым!
        </Typography>
      ) : (
        comments.map((comment) => (
          <Card key={comment.commentId} sx={{ mb: 2 }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar
                    src={getAvatarUrl(comment.client?.avatarUrl)}
                    sx={{ width: 32, height: 32 }}
                  >
                    {getUserName(comment.client).charAt(0).toUpperCase()}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" fontWeight="bold">
                      {getUserName(comment.client)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(comment.createdAt || comment.created_at)}
                    </Typography>
                  </Box>
                </Box>
                {(currentUserId === comment.clientId || currentUserId === comment.client_id) && (
                  <IconButton
                    size="small"
                    onClick={(e) => handleMenuOpen(e, comment.commentId)}
                  >
                    <MoreVert />
                  </IconButton>
                )}
              </Box>

              {editingCommentId === comment.commentId ? (
                <Box>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    sx={{ mb: 1 }}
                  />
                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => handleEditComment(comment.commentId)}
                      disabled={submitting || !editText.trim()}
                    >
                      Сохранить
                    </Button>
                    <Button
                      size="small"
                      onClick={cancelEdit}
                      disabled={submitting}
                    >
                      Отмена
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mb: 1 }}>
                  {comment.content}
                </Typography>
              )}

              {currentUserId && editingCommentId !== comment.commentId && (
                <Button
                  size="small"
                  startIcon={<Reply />}
                  onClick={() => setReplyingTo(replyingTo === comment.commentId ? null : comment.commentId)}
                  sx={{ mt: 1 }}
                >
                  Ответить
                </Button>
              )}

              {replyingTo === comment.commentId && (
                <Box sx={{ mt: 2, pl: 2, borderLeft: '2px solid', borderColor: 'divider' }}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    placeholder="Напишите ответ..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    sx={{ mb: 1 }}
                  />
                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => handleSubmitReply(comment.commentId)}
                      disabled={submitting || !replyText.trim()}
                    >
                      Отправить
                    </Button>
                    <Button
                      size="small"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyText('');
                      }}
                      disabled={submitting}
                    >
                      Отмена
                    </Button>
                  </Box>
                </Box>
              )}

              {/* Отображение ответов */}
              {comment.replies && comment.replies.length > 0 && (
                <Box sx={{ mt: 2, pl: 2, borderLeft: '2px solid', borderColor: 'divider' }}>
                  {comment.replies.map((reply) => (
                    <Box key={reply.commentId} sx={{ mb: 2 }}>
                      <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                        <Avatar
                          src={getAvatarUrl(reply.client?.avatarUrl)}
                          sx={{ width: 24, height: 24 }}
                        >
                          {getUserName(reply.client).charAt(0).toUpperCase()}
                        </Avatar>
                        <Typography variant="caption" fontWeight="bold">
                          {getUserName(reply.client)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(reply.createdAt || reply.created_at)}
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', pl: 4, mb: 1 }}>
                        {reply.content}
                      </Typography>
                      
                      {/* Кнопка ответа на ответ */}
                      {currentUserId && (
                        <Button
                          size="small"
                          startIcon={<Reply />}
                          onClick={() => {
                            const replyUserName = getUserName(reply.client).split(' ')[0]; // Берем первое имя
                            setReplyingToReply(replyingToReply === reply.commentId ? null : {
                              commentId: reply.commentId,
                              rootCommentId: comment.commentId,
                              userId: reply.clientId || reply.client_id,
                              userName: replyUserName,
                            });
                          }}
                          sx={{ ml: 4, mt: 0.5 }}
                        >
                          Ответить
                        </Button>
                      )}

                      {/* Форма ответа на ответ */}
                      {replyingToReply && replyingToReply.commentId === reply.commentId && (
                        <Box sx={{ mt: 1, ml: 4 }}>
                          <TextField
                            fullWidth
                            multiline
                            rows={2}
                            placeholder={`Ответить ${replyingToReply.userName ? `@${replyingToReply.userName}` : ''}...`}
                            value={replyToReplyText}
                            onChange={(e) => setReplyToReplyText(e.target.value)}
                            sx={{ mb: 1 }}
                          />
                          <Box display="flex" gap={1}>
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => handleSubmitReplyToReply(
                                replyingToReply.rootCommentId,
                                replyingToReply.userId,
                                replyingToReply.userName
                              )}
                              disabled={submitting || !replyToReplyText.trim()}
                            >
                              Отправить
                            </Button>
                            <Button
                              size="small"
                              onClick={() => {
                                setReplyingToReply(null);
                                setReplyToReplyText('');
                              }}
                              disabled={submitting}
                            >
                              Отмена
                            </Button>
                          </Box>
                        </Box>
                      )}
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        ))
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            const comment = comments.find(c => c.commentId === selectedCommentId);
            if (comment) startEdit(comment);
          }}
        >
          <Edit sx={{ mr: 1 }} fontSize="small" />
          Редактировать
        </MenuItem>
        <MenuItem
          onClick={() => {
            if (selectedCommentId) handleDeleteComment(selectedCommentId);
          }}
          sx={{ color: 'error.main' }}
        >
          <Delete sx={{ mr: 1 }} fontSize="small" />
          Удалить
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default DesignComments;

