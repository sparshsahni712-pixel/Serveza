
import {
  createBrowserRouter,
  type RouteObject,
} from 'react-router-dom'

import { AppShell } from '../layouts/AppShell'
import { CustomerLayout } from '../layouts/CustomerLayout'

import { SectionPage } from '../features/dashboard/SectionPage'
import { BranchesPage } from '../features/dashboard/BranchesPage'
import { CustomerMenuPage } from '../features/customer/CustomerMenuPage'
import { CustomerProfilePage } from '../features/customer/CustomerProfilePage'

import { apps } from '../config/apps'

const appRoute = (c: (typeof apps)[number]): RouteObject => {
  const children: RouteObject[] = [
    {
      index: true,
      element: <SectionPage />,
    },
    {
      path: ':section',
      element: <SectionPage />,
    },
  ]

  if (c.key === 'admin') {
    children.push({
      path: 'branches',
      element: <BranchesPage />,
    })
  }

  return {
    path: c.base,
    element: <AppShell config={c} />,
    children,
  }
}

export const router = createBrowserRouter([
  ...apps.map(appRoute),

  {
    path: '/demo/customer',
    element: <CustomerLayout />,
    children: [
      {
        index: true,
        element: <CustomerMenuPage />,
      },
      {
        path: 'profile',
        element: <CustomerProfilePage />,
      },
    ],
  },
])
