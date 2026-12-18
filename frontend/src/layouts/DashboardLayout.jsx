import { useEffect, useState } from 'react';
import {
  Avatar,
  Badge,
  Box,
  Divider,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  Flex,
  HStack,
  IconButton,
  Image,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Text,
  VStack,
  useColorMode,
  useColorModeValue,
  useDisclosure
} from '@chakra-ui/react';
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  FileCheck,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import { formatDate } from '../utils/formatters';
import rebuildIndiaBanner from '../assets/Rebuild_India.png';

const INTERN_NAV = [
  { label: 'Overview', path: '/', icon: Home },
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Daily Work Log', path: '/work-log', icon: ClipboardList },
  { label: 'Add Activity', path: '/activities/new', icon: PlusCircle },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Deliverables', path: '/deliverables', icon: FileCheck },
  { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'My Profile', path: '/profile', icon: User }
];

const DIRECTOR_NAV = [
  { label: 'Dashboard', path: '/director', icon: LayoutDashboard },
  { label: 'Interns', path: '/director/interns', icon: Users },
  { label: 'Activity Monitoring', path: '/director/activities', icon: Activity },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Deliverables & Reviews', path: '/director/deliverables', icon: FileCheck },
  { label: 'Reports & Analytics', path: '/reports', icon: BarChart3 },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Administration', path: '/director/admin', icon: ShieldCheck },
  { label: 'Settings', path: '/director/settings', icon: Settings }
];

function SidebarContent({ navItems, onClose }) {
  const sidebarBg = useColorModeValue('#0D3B66', '#09192B');
  return (
    <Flex direction="column" h="full" bg={sidebarBg} color="white" w="260px" borderRight="1px solid" borderColor="whiteAlpha.100">
      {/* Official Foundation Branding aligned with Top Bar height */}
      <Flex
        bg="white"
        h="72px"
        px={3}
        align="center"
        justify="center"
        borderBottom="1px solid"
        borderRight="1px solid"
        borderColor="gray.200"
        flexShrink={0}
      >
        <Image
          src={rebuildIndiaBanner}
          alt="Rebuild India Foundation"
          maxH="54px"
          w="auto"
          objectFit="contain"
          display="block"
        />
      </Flex>

      {/* Portal Title */}
      <Box px={5} py={3} borderBottom="1px solid" borderColor="whiteAlpha.200">
        <Text fontSize="xs" fontWeight="700" letterSpacing="wider" textTransform="uppercase" color="#F59E0B">
          Internship Portal
        </Text>
      </Box>

      {/* Navigation Links */}
      <VStack align="stretch" spacing={1} p={3} flex="1" overflowY="auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/dashboard' || item.path === '/director'}
              onClick={onClose}
              style={{ textDecoration: 'none' }}
            >
              {({ isActive }) => (
                <Flex
                  align="center"
                  gap={3}
                  px={3.5}
                  py={2.5}
                  borderRadius="lg"
                  fontSize="sm"
                  fontWeight={isActive ? '600' : '500'}
                  bg={isActive ? 'whiteAlpha.200' : 'transparent'}
                  color={isActive ? 'white' : 'whiteAlpha.800'}
                  borderLeft={isActive ? '3px solid #FF9933' : '3px solid transparent'}
                  _hover={{ bg: 'whiteAlpha.150', color: 'white' }}
                  transition="all 0.15s"
                >
                  <Icon size={18} />
                  <Text>{item.label}</Text>
                </Flex>
              )}
            </NavLink>
          );
        })}
      </VStack>

      <Box px={5} py={3} borderTop="1px solid" borderColor="whiteAlpha.200">
        <Text fontSize="xs" color="whiteAlpha.600">
          Internship & Contribution Tracker
        </Text>
      </Box>
    </Flex>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { colorMode, toggleColorMode } = useColorMode();
  const mainBg = useColorModeValue('#F7F8FA', '#071422');
  const headerBg = useColorModeValue('#FFFFFF', '#0D2137');
  const borderCol = useColorModeValue('#E2E8F0', 'whiteAlpha.200');
  const headingCol = useColorModeValue('#0D3B66', '#F7FAFC');
  const subTextCol = useColorModeValue('gray.600', 'gray.400');
  const unreadNotifBg = useColorModeValue('#EEF4FA', 'whiteAlpha.100');
  const readNotifBg = useColorModeValue('#FFFFFF', '#0D2137');
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = user?.role === 'DIRECTOR' ? DIRECTOR_NAV : INTERN_NAV;

  const loadNotifications = async () => {
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleMarkRead = async (id, link) => {
    try {
      await api.patch(`/notifications/${id}/read`, {});
      loadNotifications();
      if (link) navigate(link);
    } catch {
      // silent
    }
  };

  return (
    <Flex minH="100vh" bg={mainBg}>
      {/* Desktop Fixed Collapsible Sidebar */}
      {sidebarVisible && (
        <Box display={{ base: 'none', lg: 'block' }} w="260px" flexShrink={0}>
          <Box position="fixed" top={0} left={0} h="100vh" w="260px" zIndex={20}>
            <SidebarContent navItems={navItems} />
          </Box>
        </Box>
      )}

      {/* Mobile Drawer Sidebar */}
      <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent maxW="260px" p={0}>
          <SidebarContent navItems={navItems} onClose={onClose} />
        </DrawerContent>
      </Drawer>

      {/* Main Area */}
      <Flex direction="column" flex="1" minW={0}>
        {/* Top Bar (exact 72px height to align with sidebar logo header) */}
        <Flex
          as="header"
          bg={headerBg}
          borderBottom="1px solid"
          borderColor={borderCol}
          px={{ base: 4, md: 6 }}
          h="72px"
          align="center"
          justify="space-between"
          position="sticky"
          top={0}
          zIndex={10}
        >
          <HStack spacing={3}>
            <IconButton
              display={{ base: 'flex', lg: 'none' }}
              icon={<MenuIcon size={20} />}
              variant="ghost"
              aria-label="Open navigation"
              onClick={onOpen}
            />
            <IconButton
              display={{ base: 'none', lg: 'flex' }}
              icon={sidebarVisible ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
              variant="ghost"
              aria-label={sidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
              title={sidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
              color={headingCol}
              onClick={() => setSidebarVisible((v) => !v)}
            />
            <Box>
              <Text fontSize="sm" fontWeight="600" color={headingCol} display={{ base: 'block', lg: 'none' }}>
                {user?.role === 'DIRECTOR' ? 'Director Portal' : 'Intern Workspace'}
              </Text>
              <Text fontSize="xs" color={subTextCol} fontWeight="500" display={{ base: 'none', lg: 'block' }}>
                {user?.role === 'DIRECTOR' ? 'Director Portal' : 'Intern Workspace'}
              </Text>
            </Box>
          </HStack>

          <HStack spacing={2}>
            <IconButton
              icon={colorMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
              variant="ghost"
              aria-label="Toggle color mode"
              title={colorMode === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
              color={subTextCol}
              onClick={toggleColorMode}
            />
            {/* Notification Dropdown */}
            <Popover placement="bottom-end">
              <PopoverTrigger>
                <Box position="relative">
                  <IconButton
                    icon={<Bell size={19} />}
                    variant="ghost"
                    aria-label="Notifications"
                    color="gray.600"
                  />
                  {unreadCount > 0 && (
                    <Badge
                      colorScheme="red"
                      borderRadius="full"
                      position="absolute"
                      top="1"
                      right="1"
                      fontSize="0.65rem"
                      px={1.5}
                    >
                      {unreadCount}
                    </Badge>
                  )}
                </Box>
              </PopoverTrigger>
              <PopoverContent w="320px" shadow="lg">
                <PopoverHeader fontWeight="600" fontSize="sm" display="flex" justifyContent="space-between" alignItems="center">
                  <Text>Notifications</Text>
                  <Text
                    fontSize="xs"
                    color="navy.500"
                    cursor="pointer"
                    onClick={() => navigate('/notifications')}
                  >
                    View all
                  </Text>
                </PopoverHeader>
                <PopoverBody p={0} maxH="300px" overflowY="auto">
                  {notifications.length === 0 ? (
                    <Text fontSize="xs" color="gray.500" p={4} textAlign="center">
                      No notifications yet.
                    </Text>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <Box
                        key={n.id}
                        p={3}
                        borderBottom="1px solid"
                        borderColor={borderCol}
                        bg={n.isRead ? readNotifBg : unreadNotifBg}
                        cursor="pointer"
                        _hover={{ opacity: 0.9 }}
                        onClick={() => handleMarkRead(n.id, n.link)}
                      >
                        <Text fontSize="xs" fontWeight="600" color={headingCol}>
                          {n.title}
                        </Text>
                        <Text fontSize="xs" color={subTextCol} noOfLines={2}>
                          {n.message}
                        </Text>
                        <Text fontSize="10px" color="gray.400" mt={1}>
                          {formatDate(n.createdAt)}
                        </Text>
                      </Box>
                    ))
                  )}
                </PopoverBody>
              </PopoverContent>
            </Popover>

            {/* User Menu */}
            <Menu>
              <MenuButton>
                <HStack spacing={2.5} cursor="pointer">
                  <Avatar size="sm" name={user?.name} bg="#1D4E89" color="white" />
                  <Box textAlign="left" display={{ base: 'none', md: 'block' }}>
                    <Text fontSize="sm" fontWeight="600" color={headingCol} lineHeight="1.2">
                      {user?.name}
                    </Text>
                    <Text fontSize="xs" color={subTextCol} lineHeight="1.2">
                      {user?.designation}
                    </Text>
                  </Box>
                </HStack>
              </MenuButton>
              <MenuList>
                <MenuItem
                  icon={<User size={15} />}
                  onClick={() =>
                    navigate(user?.role === 'DIRECTOR' ? '/director/settings' : '/profile')
                  }
                >
                  My Profile
                </MenuItem>
                <Divider />
                <MenuItem
                  icon={<LogOut size={15} />}
                  color="red.600"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                >
                  Sign Out
                </MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        </Flex>

        {/* Page Body */}
        <Box as="main" p={{ base: 4, md: 6 }} flex="1" maxW="1400px" w="full" mx="auto">
          <Outlet />
        </Box>
      </Flex>
    </Flex>
  );
}
