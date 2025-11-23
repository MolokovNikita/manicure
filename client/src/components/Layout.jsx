import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUserProfile } from '../features/auth/authSlice';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Container,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  useTheme,
  useMediaQuery,
  Slide,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Favorite,
  History,
  AccountCircle,
  Notifications,
  ExitToApp,
  Dashboard,
} from '@mui/icons-material';
import { logout } from '../features/auth/authSlice';

const Layout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuContainerRef = useRef(null);
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);

  // Загружаем профиль пользователя при инициализации, если есть токен
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token && isAuthenticated && !user?.role) {
      // Если есть токен, но нет роли в user, загружаем полный профиль
      dispatch(fetchUserProfile()).catch((error) => {
        // Игнорируем ошибки 401 - возможно токен истек, пользователь будет перенаправлен
        if (error?.response?.status !== 401) {
          console.error('Failed to fetch user profile:', error);
        }
      });
    }
  }, [dispatch, isAuthenticated, user?.role]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const menuItems = isAuthenticated
    ? [
      { text: 'Каталог', icon: <Dashboard />, path: '/catalog' },
      { text: 'История', icon: <History />, path: '/history' },
      { text: 'Уведомления', icon: <Notifications />, path: '/notifications', badge: unreadCount },
      { text: 'Профиль', icon: <AccountCircle />, path: '/profile' },
      { text: 'Выход', icon: <ExitToApp />, action: handleLogout },
    ]
    : [
      { text: 'Каталог', icon: <Dashboard />, path: '/catalog' },
      { text: 'Вход', icon: <AccountCircle />, path: '/login' },
      { text: 'Регистрация', icon: <AccountCircle />, path: '/register' },
    ];

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ width: '100%' }}>
      <List sx={{ py: 1, px: { xs: 2, sm: 3 } }}>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              component={item.path ? Link : 'button'}
              to={item.path}
              onClick={item.action}
              sx={{
                py: 1.5,
                px: 2,
                borderRadius: '12px',
                mb: 0.5,
                '&:hover': {
                  background: 'rgba(233, 30, 99, 0.08)',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: '#e91e63' }}>
                {item.badge ? (
                  <Badge badgeContent={item.badge} color="error">
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                primaryTypographyProps={{
                  fontWeight: 500,
                  color: '#333',
                  fontSize: '1rem',
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)', md: 'calc(100% - 64px)' },
          maxWidth: '1400px',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: '20px',
          boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.1)',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar
          sx={{
            borderRadius: '20px',
            px: { xs: 2, sm: 3 },
          }}
        >
          {isMobile && (
            <IconButton
              edge="start"
              onClick={handleDrawerToggle}
              sx={{
                mr: 2,
                color: '#333',
                '&:hover': {
                  background: 'rgba(233, 30, 99, 0.08)',
                },
              }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              flexGrow: isMobile ? 0 : 1,
              textDecoration: 'none',
              color: '#e91e63',
              mr: 2,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.15em',
            }}
          >
            Manicure Design
          </Typography>
          {!isMobile && (
            <>
              <Button
                component={Link}
                to="/catalog"
                sx={{
                  mr: 1,
                  color: '#333',
                  '&:hover': {
                    background: 'rgba(233, 30, 99, 0.08)',
                  },
                }}
              >
                Каталог
              </Button>
              {isAuthenticated ? (
                <>
                  <Button
                    component={Link}
                    to="/history"
                    sx={{
                      mr: 1,
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    История
                  </Button>
                  <IconButton
                    component={Link}
                    to="/notifications"
                    sx={{
                      mr: 1,
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    <Badge badgeContent={unreadCount} color="error">
                      <Notifications />
                    </Badge>
                  </IconButton>
                  <IconButton
                    component={Link}
                    to="/profile"
                    sx={{
                      mr: 1,
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    <AccountCircle />
                  </IconButton>
                  <IconButton
                    onClick={handleLogout}
                    sx={{
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    <ExitToApp />
                  </IconButton>
                </>
              ) : (
                <>
                  <Button
                    component={Link}
                    to="/login"
                    sx={{
                      mr: 1,
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    Вход
                  </Button>
                  <Button
                    component={Link}
                    to="/register"
                    sx={{
                      color: '#333',
                      '&:hover': {
                        background: 'rgba(233, 30, 99, 0.08)',
                      },
                    }}
                  >
                    Регистрация
                  </Button>
                </>
              )}
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        ref={menuContainerRef}
        sx={{
          position: 'fixed',
          top: { xs: '76px', sm: '88px' },
          left: '50%',
          transform: 'translateX(-50%)',
          width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)', md: 'calc(100% - 64px)' },
          maxWidth: '1400px',
          zIndex: (theme) => theme.zIndex.drawer,
          display: { xs: 'block', md: 'none' },
          overflow: 'hidden',
        }}
      >
        <Slide
          direction="down"
          in={mobileOpen}
          mountOnEnter
          unmountOnExit
          container={menuContainerRef.current}
        >
          <Box
            sx={{
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              borderTop: 'none',
              boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
              maxHeight: 'calc(100vh - 100px)',
              pt: 2,
            }}
          >
            <Box sx={{ overflow: 'auto', maxHeight: 'calc(100vh - 200px)' }}>
              {drawer}
            </Box>
          </Box>
        </Slide>
      </Box>
      <Box sx={{ pt: { xs: 10, sm: 11 }, minHeight: '100vh' }}>
        <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 }, px: { xs: 1, sm: 2 } }}>
          <Outlet />
        </Container>
      </Box>
      <Box
        component="footer"
        sx={{
          py: 2,
          textAlign: 'center',
          mt: 'auto',
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          borderTop: '1px solid rgba(0, 0, 0, 0.08)',
        }}
      >
        <Typography
          variant="body2"
          sx={{
            color: '#666',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontWeight: 500,
          }}
        >
          © {new Date().getFullYear()} MANICURE DESIGN
        </Typography>
      </Box>
    </Box>
  );
};

export default Layout;

