
import { createBrowserRouter, type RouteObject } from 'react-router-dom'

import { MarketingLayout } from '../layouts/MarketingLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { AppShell } from '../layouts/AppShell'
import { KitchenLayout } from '../layouts/KitchenLayout'
import { WaiterLayout } from '../layouts/WaiterLayout'
import { CustomerLayout } from '../layouts/CustomerLayout'

import {
  adminApp,
  superApp,
  supplierApp,
  type AppConfig,
} from '../config/apps'

import { HomePage } from '../features/marketing/HomePage'
import { FeaturesPage } from '../features/marketing/FeaturesPage'
import { PricingPage } from '../features/marketing/PricingPage'
import { AboutPage } from '../features/marketing/AboutPage'
import { ContactPage } from '../features/marketing/ContactPage'
import { DemoIndexPage } from '../features/marketing/DemoIndexPage'
import { NotFoundPage } from '../features/marketing/NotFoundPage'

import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage'
import { AccountPage } from '../features/auth/AccountPage'
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage'

import { SectionPage } from '../features/dashboard/SectionPage'
import { BranchAuthorizationTestPage } from '../features/dashboard/BranchAuthorizationTestPage'
import { BranchesPage } from '../features/dashboard/BranchesPage'

import { KitchenBoard } from '../features/kitchen/KitchenBoard'
import { WaiterHome } from '../features/waiter/WaiterHome'

import { CustomerProfilePage } from '../features/orders/CustomerProfilePage'
import { CustomerMenuPage } from '../features/orders/CustomerMenuPage'

const appRoute = (c: AppConfig): RouteObject => ({
  path: c.base,
  element: <AppShell config={c} />,
  children: [
    { index: true, element: <SectionPage /> },
    { path: ':section', element: <SectionPage /> },
    ...(c.key === 'admin'
      ? [{ path: 'branches', element: <BranchesPage /> }]
      : []),
  ],
})

export const router = createBrowserRouter([
  {
    element: <MarketingLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/features', element: <FeaturesPage /> },
      { path: '/pricing', element: <PricingPage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/demo', element: <DemoIndexPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  { path: '/account', element: <AccountPage /> },

  appRoute(adminApp),
  appRoute(superApp),
  appRoute(supplierApp),

  {
    path: '/demo/kitchen',
    element: <KitchenLayout />,
    children: [{ index: true, element: <KitchenBoard /> }],
  },
  {
    path: '/demo/waiter',
    element: <WaiterLayout />,
    children: [{ index: true, element: <WaiterHome /> }],
  },
  {
    path: '/demo/customer',
    element: <CustomerLayout />,
    children: [
      { index: true, element: <CustomerMenuPage /> },
      { path: 'profile', element: <CustomerProfilePage /> },
    ],
  },
  {
    path: '/branch-authorization-test',
    element: <BranchAuthorizationTestPage />,
  },
])
