# Phase 3: Frontend Development (React + Vite + TypeScript)

## Overview
Build a modern, responsive frontend application for URL shortening with user authentication, dashboard, and link management features.

## Deliverables
- Complete React application with TypeScript
- User authentication (login/register)
- URL shortening interface
- Dashboard with link management
- QR code display and download
- Responsive design
- API integration

## Tasks

### 3.1 Project Initialization

#### 3.1.1 Create Vite Project
```bash
cd frontend
npm create vite@latest . -- --template react-ts
npm install
```

#### 3.1.2 Install Dependencies
```bash
# Core
npm install react-router-dom axios zustand @tanstack/react-query

# Forms & Validation
npm install react-hook-form @hookform/resolvers zod

# UI Components & Styling
npm install tailwindcss @tailwindcss/vite
npm install lucide-react clsx tailwind-merge
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install @radix-ui/react-toast @radix-ui/react-tooltip

# Utilities
npm install date-fns qrcode.react
npm install @types/node
```

#### 3.1.3 Project Structure
```
frontend/src/
├── components/
│   ├── ui/              # Reusable UI components
│   ├── auth/
│   ├── url/
│   ├── layout/
│   └── common/
├── pages/
│   ├── Home/
│   ├── Dashboard/
│   ├── Login/
│   └── Register/
├── hooks/
│   ├── useAuth.ts
│   ├── useUrl.ts
│   └── useLocalStorage.ts
├── services/
│   ├── api.ts
│   ├── auth.service.ts
│   └── url.service.ts
├── stores/
│   ├── auth.store.ts
│   └── url.store.ts
├── types/
│   ├── auth.types.ts
│   └── url.types.ts
├── utils/
│   ├── validators.ts
│   └── helpers.ts
├── lib/
│   └── utils.ts
└── App.tsx
```

### 3.2 TypeScript Types

Create `src/types/auth.types.ts`:
```typescript
export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
```

Create `src/types/url.types.ts`:
```typescript
export interface ShortURL {
  id: number;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string;
  clickCount: number;
  qrCodeUrl: string;
  createdAt: string;
}

export interface CreateURLRequest {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string;
}

export interface URLStats {
  clickCount: number;
  lastClickedAt?: string;
}
```

### 3.3 API Service Layer

Create `src/services/api.ts`:
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

Create `src/services/auth.service.ts`:
```typescript
import api from './api';
import { LoginRequest, RegisterRequest, AuthResponse, User } from '../types/auth.types';

export const authService = {
  login: (data: LoginRequest): Promise<AuthResponse> =>
    api.post('/auth/login', data),
  
  register: (data: RegisterRequest): Promise<AuthResponse> =>
    api.post('/auth/register', data),
  
  getMe: (): Promise<User> =>
    api.get('/auth/me'),
  
  logout: (): Promise<void> =>
    api.post('/auth/logout'),
};
```

Create `src/services/url.service.ts`:
```typescript
import api from './api';
import { ShortURL, CreateURLRequest } from '../types/url.types';

interface ListURLsResponse {
  data: ShortURL[];
  total: number;
}

export const urlService = {
  create: (data: CreateURLRequest): Promise<ShortURL> =>
    api.post('/urls', data),
  
  list: (page: number = 1, limit: number = 10): Promise<ListURLsResponse> =>
    api.get('/urls', { params: { page, limit } }),
  
  get: (id: number): Promise<ShortURL> =>
    api.get(`/urls/${id}`),
  
  delete: (id: number): Promise<void> =>
    api.delete(`/urls/${id}`),
  
  getQRCode: (id: number): Promise<Blob> =>
    api.get(`/urls/${id}/qr`, { responseType: 'blob' }),
};
```

### 3.4 State Management

Create `src/stores/auth.store.ts`:
```typescript
import { create } from 'zustand';
import { User } from '../types/auth.types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setIsAuthenticated: (value: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setIsAuthenticated: (value) => set({ isAuthenticated: value }),
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, isAuthenticated: false });
  },
}));
```

### 3.5 React Query Hooks

Create `src/hooks/useAuth.ts`:
```typescript
import { useMutation, useQuery } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../stores/auth.store';
import { LoginRequest, RegisterRequest } from '../types/auth.types';

export const useLogin = () => {
  const setUser = useAuthStore((state) => state.setUser);
  
  return useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      setUser(data.user);
    },
  });
};

export const useRegister = () => {
  const setUser = useAuthStore((state) => state.setUser);
  
  return useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      setUser(data.user);
    },
  });
};

export const useGetMe = () => {
  return useQuery({
    queryKey: ['me'],
    queryFn: authService.getMe,
    retry: false,
    enabled: !!localStorage.getItem('token'),
  });
};
```

Create `src/hooks/useUrl.ts`:
```typescript
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { urlService } from '../services/url.service';
import { CreateURLRequest } from '../types/url.types';

export const useCreateUrl = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: urlService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['urls'] });
    },
  });
};

export const useListUrls = (page: number = 1, limit: number = 10) => {
  return useQuery({
    queryKey: ['urls', page, limit],
    queryFn: () => urlService.list(page, limit),
  });
};

export const useDeleteUrl = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: urlService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['urls'] });
    },
  });
};
```

### 3.6 Page Components

#### 3.6.1 Home Page
Create `src/pages/Home/Home.tsx`:
- Hero section with branding
- URL shortening form (works for guests and authenticated users)
- Features section
- Recent links (local storage for guests)

#### 3.6.2 Login Page
Create `src/pages/Login/Login.tsx`:
```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLogin } from '../../hooks/useAuth';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;
```

#### 3.6.3 Register Page
Similar structure to Login with registration schema.

#### 3.6.4 Dashboard Page
Create `src/pages/Dashboard/Dashboard.tsx`:
- URL creation form with advanced options
- List of user's shortened URLs
- QR code display and download
- Click statistics
- Delete functionality
- Pagination

### 3.7 Form Components

Create `src/components/url/UrlShortenerForm.tsx`:
```typescript
interface UrlFormData {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string;
}

export const UrlShortenerForm: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<UrlFormData>({
    resolver: zodResolver(urlSchema),
  });
  
  const createUrl = useCreateUrl();
  
  const onSubmit = (data: UrlFormData) => {
    createUrl.mutate(data);
  };
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
};
```

### 3.8 UI Components

Create reusable components:
- `Button.tsx` - Primary, secondary, danger variants
- `Input.tsx` - Text input with validation states
- `Card.tsx` - Container component
- `Modal.tsx` - Dialog/overlay component
- `Toast.tsx` - Notification system
- `QRCode.tsx` - QR code display component
- `CopyButton.tsx` - Copy to clipboard button
- `LinkCard.tsx` - Individual link display

### 3.9 Styling Setup

Configure Tailwind CSS in `tailwind.config.js`:
```javascript
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
    },
  },
  plugins: [],
}
```

### 3.10 Routing

Create `src/App.tsx`:
```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './stores/auth.store';
import { useGetMe } from './hooks/useAuth';

const queryClient = new QueryClient();

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

function App() {
  const { data: user, isLoading } = useGetMe();
  const setUser = useAuthStore((state) => state.setUser);
  
  useEffect(() => {
    if (user) {
      setUser(user);
    }
  }, [user, setUser]);
  
  if (isLoading) return <LoadingSpinner />;
  
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route 
            path="/dashboard" 
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

### 3.11 Environment Configuration

Create `.env.development`:
```
VITE_API_URL=http://localhost:8080/api/v1
VITE_APP_NAME=URL Shortener
```

## Success Criteria
- [ ] Vite project initialized with all dependencies
- [ ] TypeScript types defined
- [ ] API service layer working
- [ ] Authentication flow complete (login/register/logout)
- [ ] URL shortening form functional
- [ ] Dashboard with link list and management
- [ ] QR code display and download
- [ ] Responsive design on mobile and desktop
- [ ] Error handling and loading states
- [ ] Form validation with Zod
- [ ] Toast notifications for user feedback

## Next Phase
→ Phase 4: Integration & Testing