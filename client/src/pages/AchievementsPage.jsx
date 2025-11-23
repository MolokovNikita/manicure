import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  CircularProgress,
} from '@mui/material';
import { fetchAllAchievements, fetchMyAchievements } from '../features/achievements/achievementsSlice';

const AchievementsPage = () => {
  const dispatch = useDispatch();
  const { allAchievements, myAchievements, loading } = useSelector((state) => state.achievements);

  useEffect(() => {
    dispatch(fetchAllAchievements());
    dispatch(fetchMyAchievements());
  }, [dispatch]);

  const earnedAchievementIds = new Set(
    myAchievements.map((a) => a.achievement?.achievementId || a.achievementId)
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Достижения
      </Typography>
      <Grid container spacing={{ xs: 2, sm: 3 }}>
        {allAchievements.map((achievement) => {
          const isEarned = earnedAchievementIds.has(achievement.achievementId || achievement.achievement?.achievementId);
          return (
            <Grid item xs={12} sm={6} md={4} key={achievement.achievementId}>
              <Card sx={{ opacity: isEarned ? 1 : 0.6 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    {achievement.iconUrl && (
                      <img
                        src={achievement.iconUrl}
                        alt={achievement.name}
                        style={{ width: 50, height: 50, marginRight: 16 }}
                      />
                    )}
                    <Box>
                      <Typography variant="h6">{achievement.name}</Typography>
                      <Chip
                        label={achievement.rarity}
                        size="small"
                        color={isEarned ? 'primary' : 'default'}
                      />
                    </Box>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {achievement.description}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Очки: {achievement.points}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default AchievementsPage;

